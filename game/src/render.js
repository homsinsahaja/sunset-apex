// Sunset Apex — drawing. One clear job: paint the world, the cars and the
// minimap onto the canvas. No simulation here; cars.js owns that.
import { VIEW, RACE } from './config.js';
import { PHASE_COUNTDOWN, PHASE_FINISH } from './cars.js';

const TAU = Math.PI * 2;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The cliffside: sand on the outer edge, sea beyond it, scrub grass inside.
function drawScenery(ctx, cam, track) {
  const { minX, minY, maxX, maxY } = track.bounds;
  const pad = 260;
  // Grass base.
  ctx.fillStyle = '#5d8a3c';
  ctx.fillRect(minX - pad, minY - pad, maxX - minX + pad * 2, maxY - minY + pad * 2);
  // Mown patches for texture.
  ctx.fillStyle = '#548236';
  for (let i = 0; i < 26; i += 1) {
    const x = minX + ((i * 397) % (maxX - minX));
    const y = minY + ((i * 251) % (maxY - minY));
    ctx.beginPath();
    ctx.ellipse(x, y, 90 + (i % 5) * 22, 46 + (i % 3) * 18, (i % 7) * 0.4, 0, TAU);
    ctx.fill();
  }
  // Sea along the top and right cliffs.
  const sea = ctx.createLinearGradient(minX, minY - pad, maxX, minY + 220);
  sea.addColorStop(0, '#1d6fb8');
  sea.addColorStop(1, '#2f8fd0');
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.moveTo(minX - pad, minY - pad);
  ctx.lineTo(maxX + pad, minY - pad);
  ctx.lineTo(maxX + pad, minY + 150);
  ctx.lineTo(maxX - 260, minY + 210);
  ctx.lineTo(minX + 420, minY + 130);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(minX + 120 + i * 300, minY - 60 + i * 26);
    ctx.quadraticCurveTo(minX + 220 + i * 300, minY - 40 + i * 26, minX + 320 + i * 300, minY - 62 + i * 26);
    ctx.stroke();
  }
  // Sandy cliff edge hugging the top of the loop.
  ctx.fillStyle = '#d9c184';
  ctx.beginPath();
  ctx.moveTo(minX - pad, minY + 120);
  ctx.lineTo(maxX + pad, minY + 120);
  ctx.lineTo(maxX + pad, minY + 168);
  ctx.lineTo(minX - pad, minY + 168);
  ctx.closePath();
  ctx.fill();
}

function drawTrack(ctx, track) {
  const pts = track.points;
  const n = pts.length;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  };
  // Run-off gravel, then the asphalt ribbon.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  path();
  ctx.strokeStyle = '#b8a06a';
  ctx.lineWidth = RACE.trackHalfWidth * 2 + 26;
  ctx.stroke();
  path();
  ctx.strokeStyle = '#3a3d46';
  ctx.lineWidth = RACE.trackHalfWidth * 2;
  ctx.stroke();
  // Centre dashes.
  ctx.setLineDash([26, 30]);
  path();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.setLineDash([]);
  // Red/white kerbs on the outside edge, every other segment.
  for (let i = 0; i < n; i += 8) {
    const p = pts[i];
    const q = pts[(i + 4) % n];
    const t = track.tangent[i];
    const nx = -t[1]; const ny = t[0];
    const hw = RACE.trackHalfWidth;
    ctx.strokeStyle = (i / 8) % 2 === 0 ? '#e23b3b' : '#f5f2e8';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(p[0] + nx * hw, p[1] + ny * hw);
    ctx.lineTo(q[0] + nx * hw, q[1] + ny * hw);
    ctx.stroke();
  }
  // Start/finish: a checkered band across the straight.
  const s = track.pointAt(0);
  const nx = -Math.sin(s.angle); const ny = Math.cos(s.angle);
  const hw = RACE.trackHalfWidth;
  const rows = 2; const cols = 8;
  const cellW = (hw * 2) / cols; const cellH = 11;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111114' : '#f8f6ee';
      const cx = s.x - nx * hw + nx * c * cellW - Math.cos(s.angle) * r * cellH;
      const cy = s.y - ny * hw + ny * c * cellW - Math.sin(s.angle) * r * cellH;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s.angle);
      ctx.fillRect(0, 0, cellW + 1, cellH + 1);
      ctx.restore();
    }
  }
}

function drawCarShape(ctx, car) {
  const L = 46; const W = 24;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(2, 4, L / 2 + 3, W / 2 + 3, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = car.color;
  ctx.strokeStyle = car.dark;
  ctx.lineWidth = 2;
  if (car.shape === 'openwheel') {
    // Open-wheel: narrow body, four exposed wheels.
    ctx.fillStyle = '#15151a';
    for (const [wx, wy] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) {
      roundRect(ctx, wx - 7, wy - 5, 14, 10, 3); ctx.fill();
    }
    ctx.fillStyle = car.color;
    roundRect(ctx, -L / 2, -8, L, 16, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = car.accent;
    ctx.fillRect(2, -5, 12, 10);
    ctx.fillStyle = car.dark;
    ctx.fillRect(-L / 2 - 4, -13, 5, 26);
  } else if (car.shape === 'rally') {
    roundRect(ctx, -L / 2, -W / 2, L, W, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#20242e';
    roundRect(ctx, -6, -W / 2 + 4, 20, W - 8, 3); ctx.fill();
    ctx.fillStyle = car.accent;
    ctx.fillRect(-L / 2 + 4, -W / 2 + 3, 8, 5);
    ctx.fillRect(-L / 2 + 4, W / 2 - 8, 8, 5);
  } else if (car.shape === 'coupe') {
    roundRect(ctx, -L / 2 - 4, -W / 2 + 2, L + 8, W - 4, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#20242e';
    roundRect(ctx, -2, -W / 2 + 5, 22, W - 10, 5); ctx.fill();
    ctx.fillStyle = car.accent;
    ctx.fillRect(L / 2 - 2, -W / 2 + 4, 4, W - 8);
  } else if (car.shape === 'hatch') {
    roundRect(ctx, -L / 2, -W / 2, L, W, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#20242e';
    roundRect(ctx, -10, -W / 2 + 4, 22, W - 8, 4); ctx.fill();
    ctx.fillStyle = car.accent;
    ctx.beginPath(); ctx.arc(L / 2 - 8, 0, 4, 0, TAU); ctx.fill();
  } else if (car.shape === 'pickup') {
    roundRect(ctx, -L / 2, -W / 2, L, W, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#20242e';
    roundRect(ctx, 4, -W / 2 + 4, 16, W - 8, 3); ctx.fill();
    ctx.strokeStyle = car.dark;
    ctx.strokeRect(-L / 2 + 4, -W / 2 + 4, 18, W - 8);
  } else {
    // Sleek GT: the player's car.
    roundRect(ctx, -L / 2, -W / 2, L, W, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#20242e';
    roundRect(ctx, -4, -W / 2 + 4, 20, W - 8, 5); ctx.fill();
    ctx.fillStyle = car.accent;
    ctx.fillRect(-L / 2 + 2, -W / 2 + 3, 10, 4);
    ctx.fillRect(-L / 2 + 2, W / 2 - 7, 10, 4);
    ctx.fillStyle = '#fff';
    ctx.fillRect(L / 2 - 3, -W / 2 + 4, 3, 6);
    ctx.fillRect(L / 2 - 3, W / 2 - 10, 3, 6);
  }
  // Drift sparks / off-track dust behind the rear.
  if (car.drifting || car.scrape > 0.2) {
    ctx.fillStyle = car.drifting ? '#ffcf3d' : '#c9b183';
    for (let i = 0; i < 5; i += 1) {
      const bx = -L / 2 - 6 - i * 7;
      const by = ((i * 37 + (car.index * 13)) % 22) - 11;
      ctx.globalAlpha = 0.9 - i * 0.16;
      ctx.beginPath(); ctx.arc(bx, by, 3.5 - i * 0.4, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // Player marker: a small arrow above the car so you never lose it.
  if (car.index === 0) {
    ctx.fillStyle = '#ffcf3d';
    ctx.strokeStyle = '#1c1c22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(car.x, car.y - 34);
    ctx.lineTo(car.x - 8, car.y - 46);
    ctx.lineTo(car.x + 8, car.y - 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Name tag over AI cars.
  if (car.ai) {
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(car.name, car.x + 1, car.y - 33);
    ctx.fillStyle = '#fff';
    ctx.fillText(car.name, car.x, car.y - 34);
  }
}

function drawMinimap(ctx, race) {
  const { minX, minY, maxX, maxY } = race.track.bounds;
  const w = 218; const h = 132;
  const x0 = VIEW.width - w - 18; const y0 = 118;
  const sx = w / (maxX - minX);
  const sy = h / (maxY - minY);
  const s = Math.min(sx, sy);
  const ox = x0 + (w - (maxX - minX) * s) / 2;
  const oy = y0 + (h - (maxY - minY) * s) / 2;
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  roundRect(ctx, x0 - 8, y0 - 8, w + 16, h + 26, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SUNSET APEX CIRCUIT', x0, y0 + h + 10);
  const map = (x, y) => [ox + (x - minX) * s, oy + (y - minY) * s];
  ctx.beginPath();
  race.track.points.forEach(([x, y], i) => {
    const [mx, my] = map(x, y);
    if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
  });
  ctx.closePath();
  ctx.strokeStyle = '#e8e4d8';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#3a3d46';
  ctx.lineWidth = 3;
  ctx.stroke();
  const [sx0, sy0] = map(race.track.pointAt(0).x, race.track.pointAt(0).y);
  ctx.fillStyle = '#fff';
  ctx.fillRect(sx0 - 4, sy0 - 4, 8, 8);
  for (const car of race.cars) {
    const [mx, my] = map(car.x, car.y);
    ctx.fillStyle = car.color;
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(mx, my, car.index === 0 ? 6 : 4, 0, TAU);
    ctx.fill(); ctx.stroke();
  }
}

export function drawWorld(ctx, race, opts) {
  const player = race.player();
  const zoom = opts.overview ? 0.52 : 0.92;
  const cx = opts.overview
    ? (race.track.bounds.minX + race.track.bounds.maxX) / 2
    : player.x;
  const cy = opts.overview
    ? (race.track.bounds.minY + race.track.bounds.maxY) / 2
    : player.y;
  const shakeX = race.shake > 0 ? (Math.random() - 0.5) * race.shake * 14 : 0;
  const shakeY = race.shake > 0 ? (Math.random() - 0.5) * race.shake * 14 : 0;
  ctx.save();
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.translate(VIEW.width / 2, VIEW.height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cx + shakeX, -cy + shakeY);
  drawScenery(ctx, null, race.track);
  drawTrack(ctx, race.track);
  // Speed lines at high speed: streaks past the car.
  if (!opts.overview && player.speed > 240) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i * 0.9 + race.time * 3) % TAU;
      const r = 120 + (i % 3) * 40;
      const x = player.x + Math.cos(a) * r;
      const y = player.y + Math.sin(a) * r;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(player.angle) * 34, y + Math.sin(player.angle) * 34);
      ctx.stroke();
    }
  }
  const sorted = [...race.cars].sort((a, b) => (a.index === 0 ? 1 : 0) - (b.index === 0 ? 1 : 0));
  for (const car of sorted) drawCarShape(ctx, car);
  ctx.restore();
  if (!opts.overview) drawMinimap(ctx, race);
}

export function drawCountdown(ctx, race) {
  if (race.phase !== PHASE_COUNTDOWN) return;
  const n = race.countdownShown;
  const label = n > 0 ? String(n) : 'GO!';
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 120px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(label, VIEW.width / 2 + 4, VIEW.height / 2 + 44);
  ctx.fillStyle = n > 0 ? '#ffcf3d' : '#7dff6a';
  ctx.fillText(label, VIEW.width / 2, VIEW.height / 2 + 40);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('SUNSET APEX — CLIFFSIDE GRAND PRIX', VIEW.width / 2, VIEW.height / 2 + 96);
  ctx.restore();
}

export function drawFinishBanner(ctx, race) {
  if (race.phase !== PHASE_FINISH) return;
  const place = race.player().finishPlace;
  const words = place === 1 ? 'YOU WIN!' : place <= 3 ? `P${place} — PODIUM!` : `P${place} — RACE OVER`;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillText(words, VIEW.width / 2 + 4, 168);
  ctx.fillStyle = place === 1 ? '#ffcf3d' : '#fff';
  ctx.fillText(words, VIEW.width / 2, 164);
  ctx.restore();
}
