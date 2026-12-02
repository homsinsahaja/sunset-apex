// Sunset Apex — entry point: the loop and the wiring between input, race,
// render, HUD and sound. Also exposes window.__game for play-testing and
// window.__shotReady once a staged screenshot scene has been painted.
import { VIEW } from './config.js';
import { Race, PHASE_COUNTDOWN, PHASE_FINISH, PHASE_RACE, EVENT_FINISH, EVENT_LAP } from './cars.js';
import { drawWorld, drawCountdown, drawFinishBanner } from './render.js';
import { drawHud, drawTitle, drawPause, drawResults, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER } from './hud.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
const shotName = params.get('shot');

const race = new Race(seed);
const input = new Input(canvas);
const sounds = new SoundBank();

let screen = SCREEN_TITLE;
let overview = false;
let lastCountdown = 3;
let lastTime = performance.now();
let fanfarePlayed = false;

window.__game = { race, input, get screen() { return screen; } };

if (shotName) {
  const staged = stageShot(shotName, race);
  screen = staged.screen;
  overview = staged.overview;
  // Pin the clock to a blink-on moment so the PRESS ENTER prompt is visible
  // in the staged title frame instead of landing on a blink-off fraction.
  race.time = Math.floor(race.time) + 0.25;
  render();
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}

function render() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawWorld(ctx, race, { overview });
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSE) drawHud(ctx, race);
  if (screen === SCREEN_TITLE) drawTitle(ctx, race);
  else if (screen === SCREEN_PAUSE) drawPause(ctx);
  else if (screen === SCREEN_OVER) {
    drawHud(ctx, race);
    drawResults(ctx, race);
  }
  if (screen === SCREEN_PLAY) drawCountdown(ctx, race);
  drawFinishBanner(ctx, race);
}

function startRace() {
  sounds.unlock();
  race.reset();
  screen = SCREEN_PLAY;
  overview = false;
  lastCountdown = 3;
  fanfarePlayed = false;
  lastTime = performance.now();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (input.take('Enter') || input.take('NumpadEnter') || input.take('PointerDown')) {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startRace();
    else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
  }
  if (input.take('KeyP') && (screen === SCREEN_PLAY || screen === SCREEN_PAUSE)) {
    screen = screen === SCREEN_PLAY ? SCREEN_PAUSE : SCREEN_PLAY;
  }
  if (input.take('KeyM')) sounds.toggleMute();
  if (input.take('KeyR') && screen !== SCREEN_TITLE) startRace();

  if (screen === SCREEN_PLAY) {
    const events = race.step(dt, input.drive());
    if (race.phase === PHASE_COUNTDOWN) {
      if (race.countdownShown !== lastCountdown) {
        lastCountdown = race.countdownShown;
        if (lastCountdown > 0) sounds.countdownTick(false);
      }
      if (race.countdown <= 0) sounds.countdownTick(true);
    }
    if (race.phase === PHASE_RACE) {
      const player = race.player();
      sounds.engine(player.speed / 340, player.drifting);
    }
    if (events & EVENT_LAP) sounds.beep(660, 0.12);
    if ((events & EVENT_FINISH) && !fanfarePlayed) {
      fanfarePlayed = true;
      sounds.fanfare();
    }
    if (race.phase === PHASE_FINISH) screen = SCREEN_OVER;
  } else if (screen === SCREEN_TITLE) {
    // Title screen idles over the live grid: a slow camera drift.
    race.time += dt;
  }

  render();
  requestAnimationFrame(frame);
}
