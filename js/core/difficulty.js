// Course difficulty, 0.0 to 10.0: how hard the road itself makes it to drive smoothly. Shown
// next to the score; it never changes the score. Only the road's shape counts, never speed,
// so driving faster or slower can't change it.
//
// The road is cut into 100 m pieces; each piece's turn is added up with its direction, so GPS
// wobble cancels out. Neighbouring pieces turning the same way make one bend. Four parts, each
// ignoring a baseline every road has (floor) and levelling off so the total stays under 10:
//   twisty (up to 4)   bends that come straight after another bend (within 200 m), per km:
//                      what makes a mountain road hard. A city grid's junction turns are
//                      far apart and barely count.
//   curvy (up to 2.5)  the share of the road that is curved (15° or more per 100 m)
//   turns (up to 1.5)  sharp turns of 45° or more per km, wherever they are: junctions,
//                      roundabouts, hairpins
//   hills (up to 2)    metres up plus metres down per km (only drives recorded with altitude,
//                      1.1+, or GPX files with elevation)
// Calibrated on Madeira (town, expressway, VR1 about 5 to 6 before hills), Copenhagen city
// (about 2) and simulated Danish roads (motorway 0, country road under 1).
// Pure: works on unpacked fixes { t, lat, lon, speed, accuracy, altitude }.
import { distance, bearing, wrapAngle } from "./geo.js";

export const DIFFICULTY = {
  minDistance: 1000, // m; shorter drives get no difficulty
  maxAccuracy: 30, // m; worse fixes are left out
  maxGap: 10, // s; a longer gap (tunnel) breaks the track
  step: 25, // m between resampled points; headings come from these chords
  stepsPerWindow: 4, // so a piece of road is 100 m
  minTurnSpeed: 2, // m/s; standing still, the heading is noise (not used for difficulty)
  turnNoise: 8, // degrees per 100 m ignored (radius over about 700 m: a motorway curve)
  minBend: 20, // degrees; a bend counts once it has turned this far
  linkGap: 2, // pieces (200 m); a bend starting this soon after the last one is linked
  curved: 15, // degrees per 100 m (radius under about 380 m) makes a piece curved
  sharpTurn: 45, // degrees; a bend turning this much is a sharp turn
  altitudeSmoothing: 150, // m of road; GPS altitude is noisy (per metre, so speed can't matter)
  hillDeadBand: 5, // m; altitude must move this far up or down to count
  twisty: { max: 4, floor: 0.2, scale: 1 }, // linked bends per km
  curvy: { max: 2.5, floor: 0.25, scale: 0.2 }, // share of the road curved, 0-1
  turns: { max: 1.5, floor: 0, scale: 1.5 }, // sharp turns per km
  hills: { max: 2, floor: 2, scale: 30 }, // m up + down per km
};

/** Each part saturates: max · (1 − e^(−(value − floor)/scale)). */
export const part = (value, { max, floor, scale }) =>
  max * (1 - Math.exp(-Math.max(0, value - floor) / scale));

const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Bends from the 100 m pieces' turns (degrees, signed; null marks a gap in the track).
 * Returns [{ degrees, start, end }] with start/end as piece indices.
 */
export function findBends(pieces, options = DIFFICULTY) {
  const bends = [];
  let current = null;
  pieces.forEach((turn, index) => {
    if (turn == null || Math.abs(turn) <= options.turnNoise) {
      if (current) bends.push(current);
      current = null;
      return;
    }
    const direction = Math.sign(turn);
    if (current && current.direction === direction) {
      current.degrees += Math.abs(turn);
      current.end = index;
    } else {
      if (current) bends.push(current);
      current = { direction, degrees: Math.abs(turn), start: index, end: index };
    }
  });
  if (current) bends.push(current);
  return bends.filter((bend) => bend.degrees >= options.minBend);
}

/**
 * Returns { difficulty, twisty, curvy, turns, hills, linkedPerKm, curvedShare, turnsPerKm,
 * hillsPerKm } or null for drives under 1 km. hills and hillsPerKm are null without altitude.
 */
export function courseDifficulty(allFixes, options = DIFFICULTY) {
  const fixes = allFixes.filter((f) => f.accuracy == null || f.accuracy <= options.maxAccuracy);
  let metres = 0;
  let upAndDown = 0; // m
  let hasAltitude = false;

  let previous = null;
  let points = []; // resampled points of the current unbroken stretch
  let sinceLast = 0;
  let altitudeAverage = null;
  let altitudeAnchor = null; // smoothed altitude at the last counted rise or fall

  const pieces = []; // signed degrees per 100 m piece; null marks a gap
  let pieceTurn = 0;
  let pieceSteps = 0;

  const closePiece = () => {
    if (pieceSteps > 0) pieces.push(pieceTurn);
    pieceTurn = 0;
    pieceSteps = 0;
  };

  const addTurn = () => {
    const [a, m, c] = points.slice(-3);
    pieceSteps++;
    if ((m.speed ?? options.minTurnSpeed) >= options.minTurnSpeed) {
      const change = wrapAngle(
        bearing(m.lat, m.lon, c.lat, c.lon) - bearing(a.lat, a.lon, m.lat, m.lon),
      );
      pieceTurn += (change * 180) / Math.PI;
    }
    if (pieceSteps >= options.stepsPerWindow) closePiece();
  };

  for (const fix of fixes) {
    const interval = previous ? (fix.t - previous.t) / 1000 : 0;
    let stepMetres = 0;
    if (previous && interval > options.maxGap) {
      // A gap: start a fresh stretch, don't join across it.
      closePiece();
      pieces.push(null);
      points = [];
      sinceLast = 0;
      altitudeAverage = null;
      altitudeAnchor = null;
      previous = null;
    }
    if (previous) {
      stepMetres = distance(previous.lat, previous.lon, fix.lat, fix.lon);
      metres += stepMetres;
      sinceLast += stepMetres;
    }
    if (!points.length || sinceLast >= options.step) {
      points.push(fix);
      sinceLast = 0;
      if (points.length >= 3) addTurn();
    }

    if (fix.altitude != null) {
      hasAltitude = true;
      altitudeAverage =
        altitudeAverage == null
          ? fix.altitude
          : altitudeAverage +
            (1 - Math.exp(-stepMetres / options.altitudeSmoothing)) *
              (fix.altitude - altitudeAverage);
      if (altitudeAnchor == null) altitudeAnchor = altitudeAverage;
      // Count rises and falls once they pass the dead band, so noise around a level road
      // adds nothing.
      if (Math.abs(altitudeAverage - altitudeAnchor) >= options.hillDeadBand) {
        upAndDown += Math.abs(altitudeAverage - altitudeAnchor);
        altitudeAnchor = altitudeAverage;
      }
    }
    previous = fix;
  }
  closePiece();

  if (metres < options.minDistance) return null;
  const km = metres / 1000;
  const bends = findBends(pieces, options);
  let linked = 0;
  for (let i = 1; i < bends.length; i++) {
    const gap = bends[i].start - bends[i - 1].end - 1;
    const unbroken = !pieces.slice(bends[i - 1].end, bends[i].start).includes(null);
    if (gap <= options.linkGap && unbroken) linked++;
  }
  const measured = pieces.filter((turn) => turn != null);
  const curvedShare = measured.length
    ? measured.filter((turn) => Math.abs(turn) >= options.curved).length / measured.length
    : 0;
  const turnsPerKm = bends.filter((bend) => bend.degrees >= options.sharpTurn).length / km;
  const linkedPerKm = linked / km;
  const hillsPerKm = hasAltitude ? upAndDown / km : null;

  const twisty = part(linkedPerKm, options.twisty);
  const curvy = part(curvedShare, options.curvy);
  const turns = part(turnsPerKm, options.turns);
  const hills = hillsPerKm == null ? 0 : part(hillsPerKm, options.hills);
  return {
    difficulty: round1(twisty + curvy + turns + hills),
    twisty: round1(twisty),
    curvy: round1(curvy),
    turns: round1(turns),
    hills: hillsPerKm == null ? null : round1(hills),
    linkedPerKm: round2(linkedPerKm),
    curvedShare: round2(curvedShare),
    turnsPerKm: round2(turnsPerKm),
    hillsPerKm: hillsPerKm == null ? null : round1(hillsPerKm),
  };
}
