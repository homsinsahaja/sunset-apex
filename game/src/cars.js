// Sunset Apex — the race itself. One clear job: cars, physics, laps,
// positions and the finish. No drawing here; render.js does that.
import { RACE, CAR_DEFS, CAR_SHAPES } from './config.js';
import { Track } from './track.js';
import { mulberry32 } from './rng.js';

export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACE = 'race';
export const PHASE_FINISH = 'finish';

export const EVENT_FINISH = 1;
export const EVENT_LAP = 2;

const TAU = Math.PI * 2;

function wrapAngle(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

function makeCar(def, index, shape) {
  return {
    index,
    name: def.name,
    color: def.color,
    dark: def.dark,
    accent: def.accent,
    shape,
    ai: def.ai,
    x: 0, y: 0, angle: 0,
    vx: 0, vy: 0,
    speed: 0,
    distance: 0,
    lap: 1,
    lapStart: 0,
    lapTimes: [],
    bestLap: null,
    totalTime: 0,
    finished: false,
    finishTime: null,
    finishPlace: 0,
    lateralTarget: 0,
    offTrack: false,
    drifting: false,
    scrape: 0,
    progress: 0,
  };
}

export class Race {
  constructor(seed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.track = new Track();
    this.cars = CAR_DEFS.map((def, i) => makeCar(def, i, CAR_SHAPES[i]));
    this.time = 0;
    this.phase = PHASE_COUNTDOWN;
    this.countdown = RACE.countdownSeconds;
    this.countdownShown = RACE.countdownSeconds;
    this.events = 0;
    this.shake = 0;
    this.results = null;
    this.placeGrid();
  }

  placeGrid() {
    // Grid: player starts last (6th), AI ahead in two columns on the
    // start/finish straight, facing along the track.
    const start = this.track.pointAt(0);
    const back = this.track.pointAt(-26);
    for (let i = 0; i < this.cars.length; i += 1) {
      const car = this.cars[i];
      const row = Math.floor(i / 2);
      const col = i % 2 === 0 ? -1 : 1;
      const d = 14 + row * 26;
      const at = this.track.pointAt(d);
      const nx = -Math.sin(at.angle);
      const ny = Math.cos(at.angle);
      car.x = at.x + nx * col * 20;
      car.y = at.y + ny * col * 20;
      car.angle = at.angle;
      car.distance = ((d % this.track.length) + this.track.length) % this.track.length;
      car.lap = 1;
      car.lapStart = 0;
      car.lateralTarget = (this.rng() - 0.5) * 44;
      car.progress = car.distance;
    }
    this.startPoint = start;
    this.backPoint = back;
  }

  reset() {
    const seed = this.seed;
    this.rng = mulberry32(seed);
    this.time = 0;
    this.phase = PHASE_COUNTDOWN;
    this.countdown = RACE.countdownSeconds;
    this.countdownShown = RACE.countdownSeconds;
    this.events = 0;
    this.shake = 0;
    this.results = null;
    for (const car of this.cars) {
      car.vx = 0; car.vy = 0; car.speed = 0;
      car.lap = 1; car.lapStart = 0; car.lapTimes = []; car.bestLap = null;
      car.totalTime = 0; car.finished = false; car.finishTime = null; car.finishPlace = 0;
      car.offTrack = false; car.drifting = false; car.scrape = 0;
    }
    this.placeGrid();
  }

  player() {
    return this.cars[0];
  }

  // Position 1..6 by total progress (laps done, then distance along track).
  positions() {
    const order = [...this.cars].sort((a, b) => b.progress - a.progress);
    const pos = new Map();
    order.forEach((car, i) => pos.set(car.index, i + 1));
    return pos;
  }

  positionOf(car) {
    return this.positions().get(car.index);
  }

  // --- driving ---

  // The AI pilot: steer toward a point ahead on the racing line, brake
  // early for corners, keep a personal lateral offset so the pack spreads.
  aiDrive(car, dt) {
    const look = 90 + car.speed * 0.55;
    const target = this.track.pointAt(car.distance + look);
    const nx = -Math.sin(target.angle);
    const ny = Math.cos(target.angle);
    const tx = target.x + nx * car.lateralTarget;
    const ty = target.y + ny * car.lateralTarget;
    const want = Math.atan2(ty - car.y, tx - car.x);
    const steer = Math.max(-1, Math.min(1, wrapAngle(want - car.angle) * 2.2));
    const wantSpeed = this.track.targetSpeedAt(car.distance + 60);
    // Rubber band: a car far ahead of the player eases off, one far behind
    // pushes, so the field stays close for the whole race.
    const gap = this.player().progress - car.progress;
    const banded = wantSpeed + Math.max(-26, Math.min(26, gap * 0.02));
    const throttle = car.speed < banded ? 1 : 0;
    const brake = car.speed > banded * 1.12 ? 1 : 0;
    return { steer, throttle, brake };
  }

  // The staged-shot pilot drives the player car too, so screenshots show
  // real racing instead of a parked car.
  pilotDrive(car, dt) {
    return this.aiDrive(car, dt);
  }

  stepCar(car, input, dt) {
    const forwardX = Math.cos(car.angle);
    const forwardY = Math.sin(car.angle);
    const forwardSpeed = car.vx * forwardX + car.vy * forwardY;
    const steerAuthority = Math.min(1, Math.abs(forwardSpeed) / 60) * (forwardSpeed < 0 ? -1 : 1);
    const steerRate = 2.6 * steerAuthority;
    car.angle += input.steer * steerRate * dt * (car.speed > 150 ? 0.8 : 1);
    // Recompute forward after steering.
    const fx = Math.cos(car.angle);
    const fy = Math.sin(car.angle);
    let accel = 0;
    if (input.throttle) accel += RACE.accel;
    if (input.brake) {
      accel += forwardSpeed > 12 ? -RACE.brake : -RACE.accel * 0.55;
    }
    car.vx += fx * accel * dt;
    car.vy += fy * accel * dt;
    // Grip: pull velocity toward the heading; less grip while drifting.
    const fwd = car.vx * fx + car.vy * fy;
    const latX = car.vx - fx * fwd;
    const latY = car.vy - fy * fwd;
    const grip = car.drifting ? RACE.driftGrip : RACE.grip;
    const damp = Math.exp(-grip * dt);
    car.vx = fx * fwd + latX * damp;
    car.vy = fy * fwd + latY * damp;
    // Drag + off-track penalty.
    const near = this.track.nearest(car.x, car.y);
    car.offTrack = !near.onTrack;
    const drag = car.offTrack ? RACE.offTrackDrag : 0.35;
    const dragFactor = Math.exp(-drag * dt * 0.55);
    car.vx *= dragFactor;
    car.vy *= dragFactor;
    const top = car.ai ? RACE.aiTopSpeed : RACE.playerTopSpeed;
    const spd = Math.hypot(car.vx, car.vy);
    if (spd > top) {
      car.vx *= top / spd;
      car.vy *= top / spd;
    }
    if (input.brake && forwardSpeed < -RACE.reverseTop) {
      const r = RACE.reverseTop / Math.abs(forwardSpeed);
      car.vx *= r; car.vy *= r;
    }
    car.x += car.vx * dt;
    car.y += car.vy * dt;
    car.speed = Math.hypot(car.vx, car.vy);
    // Drift: hard steering at speed breaks the rear loose, with sparks.
    const latSpeed = Math.abs(latX * damp + latY * damp);
    car.drifting = Math.abs(input.steer) > 0.7 && car.speed > 190 && latSpeed > 26;
    if (car.offTrack && car.speed > 120) car.scrape = 1;
    else car.scrape = Math.max(0, car.scrape - dt * 3);
    // Track progress + lap counting: cross the start line only after
    // covering most of the lap, so cutting the line backwards never counts.
    const now = this.track.nearest(car.x, car.y);
    const prev = car.distance;
    car.distance = now.distance;
    if (prev > this.track.length * 0.85 && now.distance < this.track.length * 0.15) {
      const lapTime = this.time - car.lapStart;
      if (car.lap > 0 && lapTime > 5) {
        car.lapTimes.push(lapTime);
        if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
        if (car.index === 0) this.events |= EVENT_LAP;
      }
      car.lap += 1;
      car.lapStart = this.time;
      if (car.lap > RACE.laps && !car.finished) {
        car.finished = true;
        car.finishTime = this.time;
        car.totalTime = this.time;
        if (car.index === 0) this.events |= EVENT_FINISH;
      }
    }
    car.progress = (car.lap - 1) * this.track.length + car.distance;
  }

  separateCars() {
    for (let i = 0; i < this.cars.length; i += 1) {
      for (let j = i + 1; j < this.cars.length; j += 1) {
        const a = this.cars[i]; const b = this.cars[j];
        const dx = b.x - a.x; const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = 34;
        if (d > 0.01 && d < min) {
          const push = (min - d) / 2;
          const nx = dx / d; const ny = dy / d;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
          const av = a.vx * nx + a.vy * ny;
          const bv = b.vx * nx + b.vy * ny;
          const swap = (av + bv) / 2;
          a.vx += nx * (swap - av) * 0.6; a.vy += ny * (swap - av) * 0.6;
          b.vx += nx * (swap - bv) * 0.6; b.vy += ny * (swap - bv) * 0.6;
          if (a.index === 0 || b.index === 0) this.shake = Math.max(this.shake, 0.35);
        }
      }
    }
  }

  step(dt, playerInput) {
    this.events = 0;
    if (this.phase === PHASE_COUNTDOWN) {
      this.countdown -= dt;
      this.countdownShown = Math.ceil(this.countdown);
      if (this.countdown <= 0) {
        this.phase = PHASE_RACE;
        this.time = 0;
        for (const car of this.cars) car.lapStart = 0;
      }
      return this.events;
    }
    if (this.phase === PHASE_RACE) {
      this.time += dt;
      for (const car of this.cars) {
        const input = car.ai ? this.aiDrive(car, dt) : playerInput;
        this.stepCar(car, input, dt);
      }
      this.separateCars();
      const player = this.player();
      this.shake = Math.max(0, this.shake - dt * 1.4);
      if (player.speed > 290) this.shake = Math.max(this.shake, 0.12);
      if (player.finished) {
        const finishedCount = this.cars.filter((c) => c.finished).length;
        // Let the stragglers cross the line so the results table is full.
        if (finishedCount >= this.cars.length || this.time - player.finishTime > 20) {
          this.finishRace();
        }
      } else if (this.cars.every((c) => c.finished)) {
        this.finishRace();
      }
    }
    return this.events;
  }

  finishRace() {
    if (this.phase === PHASE_FINISH) return;
    this.phase = PHASE_FINISH;
    const order = [...this.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    order.forEach((car, i) => {
      car.finishPlace = i + 1;
      if (!car.finished) car.totalTime = this.time;
    });
    this.results = order.map((car) => ({
      name: car.name,
      color: car.color,
      place: car.finishPlace,
      time: car.finished ? car.finishTime : null,
      bestLap: car.bestLap,
    }));
  }
}
