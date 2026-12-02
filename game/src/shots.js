// Sunset Apex — staged screenshots. ?shot=title|race|battle|podium&seed=1
// plays the real rules forward from a fresh race with a fixed seed, the
// player car driven by the same pilot the AI uses, so each frame is what a
// real game looks like and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './hud.js';
import { PHASE_FINISH } from './cars.js';

const STEP = 1 / 60;
// Title: overview of the whole circuit on the start straight.
// Race: ~35s in — mid-pack, lap 1, cornering through the S-bend.
// Battle: ~75s in — a close fight with the pack on the hairpin.
// Podium: race driven to the finish so the results table shows.
const TITLE_SECONDS = 0;
const RACE_SECONDS = 34;
const BATTLE_SECONDS = 46;
const END_LIMIT_SECONDS = 900;

function driveRace(race, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (race.phase === PHASE_FINISH) break;
    const pilot = race.pilotDrive(race.player(), STEP);
    race.step(STEP, pilot);
  }
}

export function stageShot(name, race) {
  race.reset();
  race.shake = 0;
  if (name === 'title') {
    // Title over the full-circuit overview; cars sit on the grid.
    return { screen: SCREEN_TITLE, overview: true, best: 0 };
  }
  if (name === 'race') {
    driveRace(race, RACE_SECONDS);
    return { screen: SCREEN_PLAY, overview: false, best: race.player().bestLap ?? 0 };
  }
  if (name === 'battle') {
    driveRace(race, BATTLE_SECONDS);
    return { screen: SCREEN_PLAY, overview: false, best: race.player().bestLap ?? 0 };
  }
  if (name === 'podium') {
    driveRace(race, END_LIMIT_SECONDS);
    if (race.phase !== PHASE_FINISH) race.finishRace();
    return { screen: SCREEN_OVER, overview: false, best: race.player().bestLap ?? 0 };
  }
  return { screen: SCREEN_TITLE, overview: true, best: 0 };
}
