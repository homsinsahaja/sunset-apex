// Sunset Apex — HUD and screens. One clear job: everything drawn on top
// of the world: lap counter, speed, position, times, menus, results.
import { VIEW, RACE } from './config.js';
import { PHASE_FINISH } from './cars.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

function ordinal(n) {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
}

export function drawHud(ctx, race) {
  const player = race.player();
  const pos = race.positionOf(player);
  const lap = Math.min(player.lap, RACE.laps);
  const kmh = Math.round(player.speed * 0.9);
  ctx.save();
  // Top-left: lap counter + position.
  panel(ctx, 16, 16, 250, 84);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcf3d';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`LAP ${lap}/${RACE.laps}`, 30, 52);
  ctx.fillStyle = '#fff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(ordinal(pos), 168, 52);
  ctx.fillStyle = '#c9d2de';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('POSITION', 168, 76);
  ctx.fillText('3 LAPS', 30, 82);
  // Top-centre: race clock + best lap.
  panel(ctx, VIEW.width / 2 - 130, 16, 260, 84);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText(formatTime(race.time), VIEW.width / 2, 50);
  ctx.fillStyle = '#c9d2de';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`BEST LAP  ${formatTime(player.bestLap)}`, VIEW.width / 2, 78);
  // Bottom-right: big speed readout.
  panel(ctx, VIEW.width - 210, VIEW.height - 104, 194, 88);
  ctx.textAlign = 'right';
  ctx.fillStyle = player.speed > 290 ? '#7dff6a' : '#fff';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(String(kmh), VIEW.width - 66, VIEW.height - 44);
  ctx.fillStyle = '#c9d2de';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('km/h', VIEW.width - 28, VIEW.height - 44);
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = player.offTrack ? '#ff8c2e' : '#c9d2de';
  ctx.fillText(player.offTrack ? 'OFF TRACK — SLOW!' : player.drifting ? 'DRIFT!' : 'GRIP', VIEW.width - 196, VIEW.height - 82);
  // Bottom-left: last lap times.
  if (player.lapTimes.length > 0) {
    panel(ctx, 16, VIEW.height - 104, 250, 88);
    ctx.fillStyle = '#c9d2de';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('LAP TIMES', 30, VIEW.height - 80);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    const recent = player.lapTimes.slice(-3);
    recent.forEach((t, i) => {
      const lapNo = player.lapTimes.length - recent.length + i + 1;
      ctx.fillText(`L${lapNo}  ${formatTime(t)}`, 30, VIEW.height - 56 + i * 20);
    });
  }
  // Live standings strip, bottom centre.
  const order = [...race.cars].sort((a, b) => b.progress - a.progress);
  const stripW = 46 * order.length + 16;
  panel(ctx, VIEW.width / 2 - stripW / 2, VIEW.height - 46, stripW, 32);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  order.forEach((car, i) => {
    const x = VIEW.width / 2 - stripW / 2 + 24 + i * 46;
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.arc(x, VIEW.height - 30, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.fillText(String(i + 1), x, VIEW.height - 25);
  });
  ctx.restore();
}

export function drawTitle(ctx, race) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,20,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf3d';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillText('SUNSET APEX', VIEW.width / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('CLIFFSIDE GRAND PRIX', VIEW.width / 2, 236);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#e8eef5';
  ctx.fillText('Six cars. One cliffside circuit. Three laps. Brake late, drift the hairpin,', VIEW.width / 2, 300);
  ctx.fillText('and beat five rivals to the checkered flag.', VIEW.width / 2, 330);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffcf3d';
  const blink = Math.floor(race.time * 2) % 2 === 0;
  if (blink) ctx.fillText('— PRESS ENTER OR CLICK TO RACE —', VIEW.width / 2, 420);
  ctx.fillStyle = '#fff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('↑ / W accelerate · ↓ / S brake & reverse · ← → / A D steer · R restart · M sound', VIEW.width / 2, 480);
  ctx.fillText('P pause · mouse steers too · 3 laps · first across the line wins', VIEW.width / 2, 510);
  ctx.restore();
}

export function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,20,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Press P to resume · R to restart', VIEW.width / 2, VIEW.height / 2 + 40);
  ctx.restore();
}

export function drawResults(ctx, race) {
  if (race.phase !== PHASE_FINISH || !race.results) return;
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,20,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 620; const h = 420;
  const x0 = VIEW.width / 2 - w / 2; const y0 = VIEW.height / 2 - h / 2 + 30;
  panel(ctx, x0, y0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf3d';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('RACE RESULTS', VIEW.width / 2, y0 + 52);
  ctx.font = 'bold 17px system-ui, sans-serif';
  race.results.forEach((row, i) => {
    const y = y0 + 96 + i * 46;
    const isPlayer = row.name === 'YOU';
    ctx.fillStyle = isPlayer ? 'rgba(255,207,61,0.25)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(x0 + 24, y - 26, w - 48, 38, 8);
    ctx.fill();
    ctx.fillStyle = row.color;
    ctx.beginPath();
    ctx.arc(x0 + 52, y - 7, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.fillText(String(row.place), x0 + 52, y - 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(row.name, x0 + 76, y);
    ctx.textAlign = 'right';
    ctx.fillText(row.time === null ? 'DNF' : formatTime(row.time), x0 + w - 36, y);
    ctx.textAlign = 'center';
  });
  const best = race.player().bestLap;
  ctx.fillStyle = '#c9d2de';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`Your best lap: ${formatTime(best)}   ·   Press ENTER to race again`, VIEW.width / 2, y0 + h - 24);
  ctx.restore();
}
