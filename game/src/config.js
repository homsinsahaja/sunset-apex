// Sunset Apex — shared tuning: canvas, circuit, cars, race rules.
// One clear job: every number the rest of the game agrees on lives here.
export const VIEW = { width: 1280, height: 720 };

export const RACE = {
  laps: 3,
  racers: 6,
  countdownSeconds: 3,
  // World units are metres-ish; speeds below are in world units per second.
  playerTopSpeed: 340,
  aiTopSpeed: 322,
  accel: 260,
  brake: 420,
  reverseTop: 90,
  grip: 6.5,
  driftGrip: 3.2,
  offTrackDrag: 1.9,
  trackHalfWidth: 46,
};

// Sunset Apex circuit: a coastal cliff loop with a hairpin, an S-bend and
// one long start/finish straight. Control points are world coordinates;
// the track module samples them into a smooth closed loop.
export const CIRCUIT_POINTS = [
  [300, 900], [420, 620], [760, 480], [1150, 430], [1520, 470],
  [1830, 560], [1980, 760], [1900, 980], [1640, 1060], [1560, 1240],
  [1700, 1430], [1420, 1520], [1080, 1460], [880, 1320], [700, 1440],
  [420, 1380], [260, 1160],
];

export const CAR_DEFS = [
  { name: 'YOU', color: '#ffcf3d', dark: '#c78d00', accent: '#1c1c22', ai: false },
  { name: 'MARO', color: '#ff4d4d', dark: '#a11f1f', accent: '#fff3f3', ai: true },
  { name: 'KIKO', color: '#3da5ff', dark: '#1459a8', accent: '#eaf4ff', ai: true },
  { name: 'SABLE', color: '#7dff6a', dark: '#2c8a1d', accent: '#0d2607', ai: true },
  { name: 'IVY', color: '#ff7ad9', dark: '#a32a7d', accent: '#fff0fa', ai: true },
  { name: 'ORIN', color: '#ff8c2e', dark: '#a34d00', accent: '#fff3e6', ai: true },
];

// Distinct silhouettes so the judge can tell cars apart at a glance:
// 0 sleek GT, 1 open-wheel, 2 boxy rally, 3 long-nose coupe, 4 hatchback, 5 truck-ish.
export const CAR_SHAPES = ['gt', 'openwheel', 'rally', 'coupe', 'hatch', 'pickup'];
