# Smooth Ride

A personal "Strava for smooth driving". It scores how smoothly you drive (gentle braking,
gentle acceleration, low jerk) and, like Strava segments, keeps your personal bests on
stretches of road you drive often. Built for hypermiling: smooth driving saves fuel,
brakes and passengers' stomachs.

Live: `https://germani144-smooth.github.io/smooth-ride/` (GitHub Pages from `main`). Open it on the
phone and choose "Install app".

## How it works

- **Installable PWA.** Plain static files, no build step and no runtime dependencies (only
  pinned copies of Leaflet for maps and two fonts, kept in the repo). Runs fully offline after
  the first visit, except for map tiles.
- **Your data stays on your phone.** Everything is stored in the browser under keys starting
  with `smooth-ride.`. Nothing is sent anywhere. Use **Settings (the cog) → Export all** for a
  backup file, and **Import** to restore it (the file is versioned, so old backups keep
  working). **Choose drives** exports only the drives you tick; importing such a file adds
  those drives (the same drive again replaces itself) and leaves everything else alone,
  while importing a full backup replaces all data on the phone.
- **Languages.** English (default), Danish and Brazilian Portuguese, chosen in **Settings →
  Language** and remembered. All text lives in `js/core/lang/`; a unit test checks every
  language has every text.
- **About.** **Settings → About** explains how the score and difficulty work and how to drive
  for a good score, in the chosen language.
- **Updates.** The service worker keeps one cache per version (`smooth-ride-<version>`) and
  serves files cache-first. When a new version is published, the app checks on start and
  whenever you return to it, downloads the whole new version in one go, and reloads once
  (never while you're typing or recording a drive). **Settings → Check for updates** checks
  right away.
- **Driving next to Google Maps.** The live view is made for Android split screen: in a
  short strip it drops everything but the big numbers and Start/Stop.
- **Security.** A strict Content Security Policy allows only this app's own address and the two
  map tile servers. No inline scripts; user and imported text is never parsed as HTML.

### The look

A dark, warm cabin with an amber trip-computer display, inspired by the digital dash of an
early-2000s roadster. Readouts are 7-segment LCD digits (**DSEG7 Classic**), with the unlit
segments ghosted behind them like a real display ("88" behind "82"). Over the live smoothness score
an arched bar graph lights up segment by segment, like a digital rev counter. Text is set in
**Atkinson Hyperlegible**, designed for legibility at a glance. Amber is the display and the
accent; red is for harsh and for Stop; smooth stretches on maps and strips are a quiet cream,
so only the places you lost points stand out. Both fonts are under the SIL Open Font License
(files in `vendor/fonts/`).

The bottom bar has two tabs, **Drive** and **History**. **Settings** is the cog in the top
right; tap it again to go back.

### Moving between tabs

Tap Drive or History in the bottom bar, or swipe left/right anywhere on the screen (it behaves
like Lift Log's swipe):

- **Starting:** a swipe starts once the finger is 10 px sideways and 1.2× more sideways than
  vertical. It's cancelled only if the finger first moves more than 12 px vertically _and_
  more vertically than sideways, so scrolling still wins but diagonal thumb swipes work.
  Once started it stays a swipe.
- **Following:** the page moves 0.55× the finger and fades (down to 65%) as you drag toward
  the next tab. A label at the screen edge ("History ›" / "‹ Drive") fades in with the drag.
- **Switching:** at 70 px the label and that tab's button light up, and letting go switches
  tab: the new tab slides in from 40 px on that side (0.2 s). Shorter swipes spring back
  (0.18 s). At the first or last tab the page only moves a little (0.15×, at most 24 px) and
  nothing switches.
- You can rest your finger before swiping: a long press doesn't open a menu or select text.

Swiping never starts with two fingers, in fields, on the bottom bar, in dialogs, or on the
map and charts. It works anywhere on the Drive tab, including on the dials, but is completely
off while a drive is recording, so nothing switches by accident while driving. With "reduce motion" turned on in Android,
tabs switch without the slide. In Settings a swipe only gives a little; use the cog or a tab
to leave.

### Recording a drive

Mount the phone, tap **Start drive** at the bottom of the Drive tab, then open Google Maps in
split screen. The Drive tab shows:

- **Smoothness now:** a 0-100 score over the last 10 seconds, with the arched bar graph above it.
- **Trip score:** the score of the whole drive so far, scored the same way as the saved drive
  (it shows once you've driven 30 seconds and 0.2 km).
- **Difficulty:** course difficulty of the trip so far, 0.0 to 10.0 (from 1 km; see below).
- **Jerk:** how abruptly acceleration changes, RMS over the last 10 s, in m/s³. Lower is smoother.
- **Harsh:** harsh brakes, harsh accelerations and sharp corners so far this drive.
- **km/h:** current speed (fuel use instead, with the car connected).

Both scores turn red below 70 and green from 90 (amber from 70 to 89), and the arch follows
the score now. In the split-screen strip it keeps the score now (with a flat bar under it),
Trip, Difficulty, Harsh, km/h and Stop, big enough to read at a glance; jerk is left out there. The header shows how
long you've been recording.

The screen stays on while recording (the app must stay visible, which split screen does).
The drive is saved every few seconds, so a crash or reload doesn't lose it. Tap **Stop drive**
to finish; the drive appears in **History**.

### Car data (OBD-II, optional)

With an ELM327 Bluetooth adapter in the car's OBD port, the app also reads the car itself,
like Torque does:

1. Pair the adapter once in Android's Bluetooth settings (PIN usually 1234 or 0000). Close
   Torque or any other OBD app first: the adapter talks to one app at a time.
2. Ignition on, then tap **Connect car** on the Drive tab and pick the adapter (only the
   first time; after that it reconnects straight away).
3. Tap **Start drive** as usual.

While connected, the Drive tab changes a little:

- A **Throttle** bar sits under the score, 0-100 %. It reads the accelerator pedal when the
  car reports it (most modern cars do), otherwise the throttle valve. Neither reads 0 at
  rest or 100 at the floor, so the app scales it: the lowest reading seen is 0 %, the
  highest is 100 %, and until you've floored it, 100 % is 65 points above rest. A cheap
  adapter answers 2 to 4 times a second, so the bar moves in small steps. In the
  split-screen strip it replaces the flat bar under the score.
- The **Jerk** tile shows **fuel use** instead: L/100 km while moving, L/h while standing
  still. Speed stays on km/h.

There is no brake bar: standard OBD-II has no brake pedal reading. Each drive recorded with
the car connected gets a **Car data** section: L/100 km, litres used, litres burned idling,
average and max RPM and throttle, and how much of the drive the engine was cold (under
70 °C, when it burns more).

How fuel is worked out: from the car's own fuel-rate reading when it has one, otherwise from
the mass air flow sensor (litres per hour = grams of air per second × 3600 ÷ (14.7 × 740),
i.e. petrol's air/fuel ratio and density). This is the same method Torque uses; it reads a
little high when you coast in gear (the engine cuts fuel but air still flows), and it
assumes a petrol engine.

Many cars, Fords especially, report neither over standard OBD (the dashboard's figure comes
from the car's own network). Then the status line asks for the engine size: enter it in
**Settings → Engine size (litres)** (for example 1.5) and connect again. Fuel is then
estimated from engine load and rpm: air = load × engine size × rpm ÷ 2 at standard air
density (1.184 g/L), times a correction of 0.78, then fuel as above. Engine load is read
every cycle for this. The correction comes from comparing with a Mondeo 1.5 EcoBoost's
dashboard: without it the estimate read about 1.28 times too high (7.5-8 where the car showed
6, 12.5-13 where it showed 10), because engine load on a turbo engine overstates the air it
burns fuel on. The status line says when fuel is estimated. Fuel totals for estimated drives
are worked out again from the stored load and rpm whenever the estimate improves. Each drive
keeps which readings the car supported and where its fuel figures came from (`obdInfo`).

Consumption per 100 km uses the drive's GPS distance. The
smoothness score still comes from GPS only, so drives with and without the car connected
compare fairly.

It needs Chrome on Android (Bluetooth serial arrived in Chrome 137) and a Bluetooth Classic
adapter; Wi-Fi adapters can't be reached from a web app.

### Importing GPX

**History → Import GPX** takes one or more GPX files from a background GPS logger. They go
through exactly the same analysis as live drives. Loggers that include speed in the GPX give
cleaner numbers; without it, speed is worked out from the positions.

### Your overall score

The top of **History** shows your overall score: every drive's score weighted by its
distance, so a 40 km drive counts ten times as much as a 4 km one. For example, 40 km at 80
plus 4 km at 30 gives (80×40 + 30×4) / 44 = 75. Live and GPX drives both count; demo drives
and drives too short to score don't. It updates as you add or delete drives, and when the
scoring is retuned. Like the live score, every score in History is green from 90, amber from
70 to 89 and red below 70.

### Seeing a drive on the map

To try it without driving, tap **History → Demo drive**: it adds a simulated 3.4 km drive
around Amager Fælled in Copenhagen (made up, not anyone's real trip) with smooth stretches, one
harsh brake, one harsh acceleration and one sharp corner, and opens it on the map. Delete it
whenever you like.

Every drive in **History** has a thin strip under its title: the drive from start to finish,
amber where it went firm and red where it went harsh (gaps, like tunnels, stay empty). It
shows where you lost points before you open anything.

Tap a drive to open it. Like on Strava, the route is drawn on a dark map, coloured by how
smoothly you drove each stretch:

- **Cream, smooth:** under 1 m/s² of braking or acceleration and under 1.5 m/s² sideways.
- **Amber, firm:** noticeable, but fine.
- **Red, harsh:** past the harsh-event limits below.

Red dots mark each harsh event (brake, acceleration or sharp corner); tap one to see which.
The amber pin is the start, the dark pin the finish. Drag and
pinch to move around (dragging on the map never switches tab). Tap the drive again to close it.

The map is Stadia Maps' dark style (Alidade Smooth Dark, built on OpenStreetMap data). If
Stadia ever refuses the tiles (for example if the app's address isn't registered in the
Stadia account), the map switches to plain OpenStreetMap by itself, so it never goes blank.

The colours come from the same analysis as the score, so the map and the numbers agree. Map
tiles are loaded when you open a map (they need a connection). Stadia knows the app by its
address, so there's no key anywhere; the requests carry only that address, never your drives,
and your route itself is drawn on the phone. Stadia's free plan (non-commercial, 200,000
credits a month) is far more than a few drives a week need.

### How the score is worked out

All numbers come from GPS (speed and heading), not from the phone's motion sensors, so they
don't depend on how the phone is mounted, and live drives and GPX files score the same way.

- Speed and acceleration are smoothed (about 1.5 s), then **jerk** is the rate of change of
  acceleration. **Sideways (lateral) acceleration** is speed times the rate of heading change
  between consecutive GPS hops, smoothed more (about 2.5 s) because GPS headings jitter. A
  hop only gives a heading when it's at least 2 m, above about 11 km/h, and at most 2.5 s
  long; otherwise the heading is forgotten, so a turn is never compared with a direction
  from before a slow manoeuvre or a tunnel. A sharp corner therefore needs sideways force
  held for a couple of seconds, which is what a passenger actually feels.
- **Harsh events:** braking below -2.5 m/s², accelerating above 2.0 m/s², or cornering above
  3.0 m/s², counted once per manoeuvre.
- **Score** = 100 × e^-(0.4 × RMS jerk + 0.2 × RMS acceleration + 0.05 × harsh events per
  10 km), using moving time only. Calm driving lands around 80+, aggressive around 30. Drives
  under 30 s or 200 m get no score.
- **Braking loss** is the kinetic energy shed while braking, in kJ per tonne per km: energy
  you paid for in fuel and turned into brake heat. Lower is better for hypermiling.
- Fixes less accurate than 30 m are ignored. In a tunnel the GPS drops out: the gap counts
  as distance (a straight line, so a little short on bendy tunnels), the map shows a break,
  and the calculation restarts on the other side without counting a fake event.
- When the scoring changes, stored drives are re-scored automatically.

### Course difficulty

An 80 on twisty mountain roads is a better drive than an 87 on an empty motorway. Every
drive therefore gets a **Difficulty**, 0.0 to 10.0: how hard the road itself makes it to
drive smoothly. History shows it on the right of each drive; while recording, the Drive tab
shows it for the trip so far (from 1 km). It never changes the score.

Only the road's shape counts, never speed: driving the same road faster or slower gives the
same difficulty. The road is cut into 100 m pieces and each piece's turn is added up with
its direction, so GPS wobble cancels out; neighbouring pieces turning the same way make one
bend (it counts once it has turned 20°). Opening a drive shows the three parts:

- **Twisty, up to 6:** bends that come straight after another bend (within 200 m), per km.
  That's what makes a mountain road hard. A city grid's junction turns are far apart, so
  they barely count here.
- **Curvy, up to 3:** the share of the road that is curved (15° or more per 100 m, a radius
  under about 380 m).
- **Sharp turns, up to 1:** turns of 45° or more per km, wherever they are: junctions,
  roundabouts, hairpins. It weighs little because a city grid has as many sharp turns per km
  as Madeira (about 1); bends following each other is what tells them apart.

Hills don't count: a straight road going up and down is easy to drive smoothly. (Altitude is
still saved with each drive, it just isn't part of the difficulty.)

Each part ignores a baseline every road has (0.2 linked bends per km, 25 % of the road
curved) and levels off towards its maximum: points = max × (1 − e^-(value − baseline) /
scale), with scales of 0.8 linked bends per km, 0.15 (15 % of the road) and 1.5 sharp turns
per km.

Why it changed in 1.7: the earlier version added up degrees turned per km and counted any
turn over 60° twice, so four ordinary right-angle junction turns on a 4.7 km Copenhagen
drive scored 5.9, as hard as Madeira. What separates a twisty road from a city grid is bends
following each other: 0.4 per km in Copenhagen against 1.2 to 1.7 in Madeira. In 1.8 hills
were dropped, sharp turns weigh less, and twisty and curvy climb faster, so the scale
matches how the roads feel to drive.

Calibration, against how the roads feel: Madeira town 7.5, expressway 8.0 and VR1 motorway
7.1, Copenhagen city 3.2, and simulated Danish roads: a motorway 0, a gently curving country
road 0.2. Drives under 1 km
get no difficulty.

### Coming next

1. Segments: pick a start and end on a recorded drive, nested segments, personal bests, with
   a map (OpenStreetMap tiles via a pinned Leaflet copy).
2. Live comparison against your best while driving through a segment.

## Code layout

Plain static files, no build step. Logic that can be tested without a browser lives in
`js/core/` (pure, unit tested); the rest of `js/` wires it to the page.

| File                    | What it does                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------- |
| `index.html`            | The page: header with the cog, Drive, History and Settings views, tabs; CSP        |
| `manifest.webmanifest`  | Installable app: name, icons, fixed id `/smooth-ride/`                             |
| `sw.js`                 | Service worker: caches every app file per version, serves them offline             |
| `css/base.css`          | Palette, fonts, reset, buttons, and the LCD readout (ghost digits)                 |
| `css/layout.css`        | Header (timer, cog), scrolling content area, two-tab bar, swipe                    |
| `css/live.css`          | Drive tab: smoothness display and arch, readouts, Start/Stop, strip                |
| `css/history.css`       | History: tools, drive list, each drive's firm/harsh strip, stats                   |
| `css/map.css`           | Drive map, legend, dark Leaflet controls                                           |
| `css/profile.css`       | Overall score card                                                                 |
| `css/car.css`           | Connect car bar, throttle bar and car layout on the Drive tab, Car data stats      |
| `css/settings.css`      | Settings cards (opened with the cog)                                               |
| `js/app.js`             | Starts everything: tabs and the cog, language, backup Export/Import, updates       |
| `js/i18n.js`            | Puts the current language on the page (`data-i18n` attributes)                     |
| `js/export.js`          | Settings: choose which drives to export                                            |
| `js/about.js`           | Settings: About, how it works and how to get a good score                          |
| `js/version.js`         | The app version (must match `sw.js` and `package.json`)                            |
| `js/live.js`            | Recording: GPS → analyzer → live numbers, wake lock, saving the drive              |
| `js/drives.js`          | History tab: overall score, drive list and strips, details, GPX import, demo       |
| `js/map.js`             | Loads Leaflet on demand, draws the tiles, route, events and pins                   |
| `js/car.js`             | Connect car button, OBD polling loop, throttle bar, live fuel use, drive rows      |
| `js/obd-serial.js`      | Bluetooth Classic link to the ELM327 through Web Serial                            |
| `js/swipe.js`           | Swipe gesture wiring (passive touch listeners)                                     |
| `js/lcd.js`             | Draws readouts with ghost digits, the arch and the flat bar; sets score colours    |
| `js/db.js`              | IndexedDB storage for drives (`smooth-ride.db`)                                    |
| `js/core/analysis.js`   | The analyzer: speed, acceleration, jerk, harsh events, score                       |
| `js/core/geo.js`        | Distance and bearing between coordinates                                           |
| `js/core/gpx.js`        | GPX file parser                                                                    |
| `js/core/difficulty.js` | Course difficulty 0-10 from the road's shape: turning, bends and hills             |
| `js/core/drives.js`     | Drive records: compact fixes, finalizing, validation, sorting                      |
| `js/core/track.js`      | What the map draws, and each drive's firm/harsh strip (ribbon)                     |
| `js/core/tiles.js`      | Map tile sources (Stadia dark, OpenStreetMap fallback) and when to fall back       |
| `js/core/profile.js`    | Overall score: drives weighted by distance                                         |
| `js/core/demo.js`       | The simulated demo drive                                                           |
| `js/core/elm.js`        | ELM327 protocol: init, reply parsing, PID decoding, polling session                |
| `js/core/car.js`        | Car data: compact rows, fuel and RPM summary, live consumption, throttle scale     |
| `js/core/swipe.js`      | Swipe numbers and decisions (start, cancel, follow, fade, switch)                  |
| `js/core/lcd.js`        | Display logic: ghost digits, lit segments, the arch's geometry, score colours      |
| `js/core/format.js`     | Display formatting: distance, duration, speed, score colour                        |
| `js/core/i18n.js`       | Languages: `t()` with placeholders and plurals, current language, fallback         |
| `js/core/lang/en.js`    | English texts (default; every other language has the same keys)                    |
| `js/core/lang/da.js`    | Danish texts                                                                       |
| `js/core/lang/pt-BR.js` | Brazilian Portuguese texts                                                         |
| `js/core/backup.js`     | Versioned Export/Import file format                                                |
| `js/core/storage.js`    | Prefixed `smooth-ride.` key/value storage                                          |
| `js/core/update.js`     | When an app update may reload the page                                             |
| `js/core/escape.js`     | HTML escaping for user text                                                        |
| `vendor/leaflet-1.9.4/` | Pinned, unmodified copy of Leaflet (maps)                                          |
| `vendor/fonts/`         | DSEG7 Classic (7-segment readouts) and Atkinson Hyperlegible (text), with licences |
| `tests/unit/`           | Unit tests for `js/core/` and the repo rules (`node --test`)                       |
| `tests/e2e/`            | Playwright browser tests on a phone and in split screen                            |
| `tests/fake-elm.js`     | Simulated ELM327 clone, used by unit and browser tests                             |
| `tests/server.js`       | Local static server under `/smooth-ride/`, like GitHub Pages                       |

## Development

```sh
npm install
npm run serve      # http://localhost:4173/smooth-ride/
npm test           # Prettier check, unit tests, Playwright mobile tests
```

Use an installed Chrome for Playwright with `CHROME_PATH=/path/to/chrome npm test`, or run
`npx playwright install chromium` once.

Project rules are in [CLAUDE.md](CLAUDE.md).
