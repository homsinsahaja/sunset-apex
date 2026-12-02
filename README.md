# Sunset Apex — Cliffside Grand Prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/homsinsahaja/sunset-apex/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/homsinsahaja/sunset-apex/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

An entry in [make.fun's "Make the best racing game" bounty](https://make.fun/bounty/best-racing-game-20261202-2000) — an original top-down circuit racer. Six cars line up on a cliffside loop above the sea: brake late into the hairpin, drift the S-bend, and beat five rivals over three laps to the checkered flag.

## How to play

Open `game/index.html` in a desktop browser (Chrome). No server needed, no
network requests — everything is local, all art drawn in canvas and all sound
synthesized with WebAudio.

- **↑ / W** accelerate · **↓ / S** brake & reverse · **← → / A D** steer
- **Mouse** steers too (hold the pointer down) · **Enter** launch / race again
- **R** restart · **P** pause · **M** sound on/off

## The race

Three laps of the Sunset Apex circuit — a coastal loop with a hairpin, an
S-bend and one long start/finish straight. You start 6th on the grid; the
five AI rivals each drive their own line at their own pace, brake early for
corners, and rubber-band just enough to keep the field close all race.
Off the asphalt the grass drags you down, hard steering at speed breaks the
rear loose into a drift, and contact shoves both cars around.

The HUD keeps the race in view: lap counter, position (1st–6th), race clock,
best lap, last lap times, a live standings strip, a minimap of the whole
circuit, and a big speed readout that turns green at full chat. Cross the
line after lap 3 and the results table shows all six finishers, their times
and your best lap.

## What's inside

- `game/index.html` — canvas, HUD and screens
- `game/src/` — the game, plain ES modules:
  - `config.js` — canvas, circuit points, car colours and race tuning
  - `rng.js` — seeded RNG (mulberry32) so staged shots reproduce exactly
  - `track.js` — Catmull-Rom circuit, nearest-point queries, corner speeds
  - `cars.js` — the race: physics, drift, collisions, laps, AI pilots, results
  - `render.js` — sea, cliffs, kerbs, checkered line, cars, minimap, speed lines
  - `hud.js` — lap counter, speed, position, standings, title/pause/results
  - `input.js` — keyboard + mouse
  - `audio.js` — WebAudio synth: engine hum, skid noise, beeps, fanfare
  - `shots.js` — staged screenshot scenes (`?shot=title|race|battle|podium&seed=1`)
  - `main.js` — the loop and wiring
- `screenshots/` — four real renders from the running game (first is the cover)
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` (run with `MAKEFUN_OUTPUT_DIR=<dir> node main.ts`)

## Screenshots

1. `1-title.jpg` — title screen over the whole circuit
2. `2-race.jpg` — lap 2, the pack cornering on the cliff straight
3. `3-battle.jpg` — lap 2, a six-car fight through the S-bend
4. `4-podium.jpg` — race results: all six finishers and their times

All screenshots are 1280×768 JPEG, taken from the game running in headless
Chromium via `?shot=<name>&seed=1`, which stages the scene with a seeded
autopilot and sets `window.__shotReady` once painted. Re-running them
produces byte-identical files.

MIT licensed — see `LICENSE`.
