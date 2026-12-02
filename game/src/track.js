// Sunset Apex — the circuit. One clear job: turn the control points into a
// smooth closed loop and answer "where on the track is this point?".
import { CIRCUIT_POINTS, RACE } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Sample the closed Catmull-Rom spline into a dense polyline.
function sampleLoop(points, perSegment) {
  const out = [];
  const n = points.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let k = 0; k < perSegment; k += 1) out.push(catmullRom(p0, p1, p2, p3, k / perSegment));
  }
  return out;
}

export class Track {
  constructor() {
    this.points = sampleLoop(CIRCUIT_POINTS, 24);
    this.count = this.points.length;
    // Cumulative distance along the loop, plus a per-point tangent.
    this.dist = new Float64Array(this.count + 1);
    this.tangent = [];
    for (let i = 0; i < this.count; i += 1) {
      const a = this.points[i];
      const b = this.points[(i + 1) % this.count];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      this.dist[i + 1] = this.dist[i] + len;
      this.tangent.push([dx / len, dy / len]);
    }
    this.length = this.dist[this.count];
    // Curvature ahead, smoothed: used by the AI to brake early for corners.
    this.curve = new Float64Array(this.count);
    for (let i = 0; i < this.count; i += 1) {
      const a = this.tangent[(i - 6 + this.count) % this.count];
      const b = this.tangent[(i + 6) % this.count];
      const cross = a[0] * b[1] - a[1] * b[0];
      this.curve[i] = Math.abs(cross);
    }
    // Bounding box, for the minimap and the title overview.
    let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
    for (const [x, y] of this.points) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    this.bounds = { minX, minY, maxX, maxY };
    // Start/finish sits on the long straight: index 0 is the first control
    // point, which lies on it.
    this.startIndex = 0;
  }

  pointAt(distance) {
    let d = ((distance % this.length) + this.length) % this.length;
    let lo = 0; let hi = this.count;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.dist[mid + 1] < d) lo = mid + 1;
      else hi = mid;
    }
    const i = Math.min(lo, this.count - 1);
    const segLen = this.dist[i + 1] - this.dist[i] || 1;
    const t = (d - this.dist[i]) / segLen;
    const a = this.points[i];
    const b = this.points[(i + 1) % this.count];
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, index: i, angle: Math.atan2(this.tangent[i][1], this.tangent[i][0]) };
  }

  // Nearest sample to (x, y): returns distance along the track and the
  // signed lateral offset (positive = left of the driving direction).
  nearest(x, y) {
    let best = 0; let bestD2 = Infinity;
    for (let i = 0; i < this.count; i += 1) {
      const p = this.points[i];
      const dx = p[0] - x; const dy = p[1] - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) { bestD2 = d2; best = i; }
    }
    // Refine between neighbours so the answer is smooth, not stepped.
    let idx = best; let frac = 0;
    const prev = (best - 1 + this.count) % this.count;
    const next = (best + 1) % this.count;
    const dPrev = Math.hypot(this.points[prev][0] - x, this.points[prev][1] - y);
    const dNext = Math.hypot(this.points[next][0] - x, this.points[next][1] - y);
    if (dNext < dPrev) { idx = best; frac = 0.5; }
    else { idx = prev; frac = 0.5; }
    const p = this.points[idx];
    const q = this.points[(idx + 1) % this.count];
    const tx = this.tangent[idx][0]; const ty = this.tangent[idx][1];
    const lateral = (x - p[0]) * -ty + (y - p[1]) * tx;
    const along = this.dist[idx] + frac * (this.dist[idx + 1] - this.dist[idx]);
    return { distance: along, lateral, index: idx, onTrack: Math.abs(lateral) <= RACE.trackHalfWidth };
  }

  // Target speed at a distance: slow for the hairpin, flat out on straights.
  targetSpeedAt(distance) {
    const at = this.pointAt(distance);
    const ahead = this.pointAt(distance + 150);
    const curve = Math.max(this.curve[at.index], this.curve[ahead.index]);
    const top = RACE.aiTopSpeed;
    if (curve > 0.55) return top * 0.42;
    if (curve > 0.3) return top * 0.62;
    if (curve > 0.15) return top * 0.8;
    return top;
  }
}
