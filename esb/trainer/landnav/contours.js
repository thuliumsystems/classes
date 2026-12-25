/** contours.js — height grid, marching squares and the painted map sheet. No Three.js here. */
import { SIZE, INTERVAL, INDEX, STREAM, ROAD, height, groundWithoutRoad, noise, onLine } from "./ground.js";

export const G = 320; // cells per side (6.25 m)
const CELL = SIZE / G, W = G + 1;

export function makeGrid() {
  const z = new Float32Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) z[j * W + i] = height(i * CELL, j * CELL);
  return z;
}
export function gridAt(z, x, n) {
  const u = Math.min(Math.max(x / CELL, 0), G - 1e-6), v = Math.min(Math.max(n / CELL, 0), G - 1e-6);
  const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * W + i;
  return (z[k] * (1 - f) + z[k + 1] * f) * (1 - g) + (z[k + W] * (1 - f) + z[k + W + 1] * f) * g;
}
/** Rise over run measured across `d` meters each way. */
export const slopeAt = (z, x, n, d = 12) =>
  Math.hypot(gridAt(z, x + d, n) - gridAt(z, x - d, n), gridAt(z, x, n + d) - gridAt(z, x, n - d)) / (2 * d);

/** All contour lines as chained polylines: { level, index, closed, low (closed around low ground), pts, len } */
export function contours(z) {
  const out = [];
  let lo = Infinity, hi = -Infinity;
  for (const v of z) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let L = Math.ceil(lo / INTERVAL) * INTERVAL; L <= hi; L += INTERVAL) {
    const lv = L + 1e-4, links = new Map(), pos = new Map();
    // edge ids: 2k = from node k to the east, 2k+1 = from node k to the north
    const cross = (id, a, b, ax, an, bx, bn) => {
      if (!pos.has(id)) { const t = (lv - a) / (b - a); pos.set(id, [(ax + (bx - ax) * t) * CELL, (an + (bn - an) * t) * CELL]); }
      return id;
    };
    const join = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) links.has(p) ? links.get(p).push(q) : links.set(p, [q]); };
    for (let j = 0; j < G; j++)
      for (let i = 0; i < G; i++) {
        const k = j * W + i, a = z[k], b = z[k + 1], c = z[k + W + 1], d = z[k + W];
        const s = (a > lv) | ((b > lv) << 1) | ((c > lv) << 2) | ((d > lv) << 3);
        if (!s || s === 15) continue;
        const e = [];
        if ((a > lv) !== (b > lv)) e.push(cross(2 * k, a, b, i, j, i + 1, j));
        if ((b > lv) !== (c > lv)) e.push(cross(2 * (k + 1) + 1, b, c, i + 1, j, i + 1, j + 1));
        if ((d > lv) !== (c > lv)) e.push(cross(2 * (k + W), d, c, i, j + 1, i + 1, j + 1));
        if ((a > lv) !== (d > lv)) e.push(cross(2 * k + 1, a, d, i, j, i, j + 1));
        if (e.length === 2) join(e[0], e[1]);
        else if ((a + b + c + d) / 4 > lv === a > lv) { join(e[0], e[1]); join(e[2], e[3]); }
        else { join(e[0], e[3]); join(e[1], e[2]); }
      }
    const seen = new Set(), ends = [...links.keys()].filter((k) => links.get(k).length === 1);
    for (const s of [...ends, ...links.keys()]) {
      if (seen.has(s)) continue;
      const pts = [];
      let at = s, closed = false;
      while (at !== undefined && !seen.has(at)) {
        seen.add(at);
        pts.push(pos.get(at));
        const nx = links.get(at).filter((q) => !seen.has(q));
        if (!nx.length) closed = pts.length > 3 && links.get(at).includes(s);
        at = nx[0];
      }
      let len = 0, area = 0;
      pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (i < pts.length - 1 || closed) len += Math.hypot(q[0] - p[0], q[1] - p[1]); area += p[0] * q[1] - q[0] * p[1]; });
      if (pts.length < 4 || (closed && len < 100)) continue;
      let low = false;
      if (closed) {
        // step to the inside of the loop and look whether the ground is lower there
        const i = pts.length >> 1, p = pts[i], q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, s = Math.sign(area) * 12;
        low = gridAt(z, p[0] - ((q[1] - p[1]) / l) * s, p[1] + ((q[0] - p[0]) / l) * s) < L;
      }
      out.push({ level: L, index: L % INDEX === 0, closed, low, side: Math.sign(area), pts, len });
    }
  }
  return out;
}

/* ---------- painting ---------- */
export const woods = (x, n) => noise(x / 260 + 7, n / 260 + 3) * 0.7 + noise(x / 90, n / 90) * 0.3;
export const isWood = (z, x, n) => woods(x, n) > 0.56 && Math.hypot(x - 1060, n - 1420) > 95 && onLine(ROAD, x, n)[0] > 42 && onLine(STREAM, x, n)[0] > 26 && slopeAt(z, x, n) < 0.75;

/** Canvas helper working in meters with north up. */
export function sheet(px) {
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const g = c.getContext("2d"), k = px / SIZE;
  const X = (x) => x * k, Y = (n) => px - n * k;
  const trace = (pts, closed) => {
    g.beginPath();
    g.moveTo(X(pts[0][0]), Y(pts[0][1]));
    for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(X(pts[i][0]), Y(pts[i][1]), X((pts[i][0] + pts[i + 1][0]) / 2), Y((pts[i][1] + pts[i + 1][1]) / 2));
    g.lineTo(X(pts.at(-1)[0]), Y(pts.at(-1)[1]));
    if (closed) g.closePath();
  };
  return { c, g, k, X, Y, trace };
}

const BROWN = "#8a5a2b";
/** Short marks along a line. side +1 = left of travel. */
function ticks(s, pts, every, len, side, color, width) {
  const { g, X, Y, k } = s;
  g.strokeStyle = color; g.lineWidth = width * k; g.beginPath();
  let left = every / 2;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, an] = pts[i], [bx, bn] = pts[i + 1], L = Math.hypot(bx - ax, bn - an);
    if (!L) continue;
    for (; left < L; left += every) {
      const x = ax + ((bx - ax) * left) / L, n = an + ((bn - an) * left) / L, ux = (-(bn - an) / L) * side, un = ((bx - ax) / L) * side;
      g.moveTo(X(x), Y(n)); g.lineTo(X(x + ux * len), Y(n + un * len));
    }
    left -= L;
  }
  g.stroke();
}

export function paintMap(z, lines, px) {
  const s = sheet(px), { g, X, Y, k, trace } = s;
  g.fillStyle = "#f7f2e2"; g.fillRect(0, 0, px, px);
  // vegetation
  const cell = 6;
  g.fillStyle = "#cfe0ae";
  for (let x = 0; x < SIZE; x += cell) for (let n = 0; n < SIZE; n += cell) if (isWood(z, x + 3, n + 3)) { g.beginPath(); g.arc(X(x + 3), Y(n + 3), cell * 0.9 * k, 0, 7); g.fill(); }
  // grid: 1,000 m squares
  g.strokeStyle = "rgba(20,20,20,.55)"; g.lineWidth = 1.6 * k;
  for (const v of [0, 1000, 2000]) { g.beginPath(); g.moveTo(X(v), 0); g.lineTo(X(v), px); g.moveTo(0, Y(v)); g.lineTo(px, Y(v)); g.stroke(); }
  // contours
  g.lineJoin = g.lineCap = "round";
  for (const l of lines) {
    g.strokeStyle = l.index ? BROWN : "#b98a58"; g.lineWidth = (l.index ? 4.6 : 2) * k;
    trace(l.pts, l.closed); g.stroke();
    if (l.low) ticks(s, [...l.pts, l.pts[0]], 24, 10, l.side, BROWN, 2.2);
  }
  // cliff: one merged line with tick marks toward the low side
  const edge = [];
  for (let x = 960; x <= 1160; x += 8) edge.push([x, 1512 + 14 * Math.sin(x / 60)]);
  g.strokeStyle = BROWN; g.lineWidth = 6 * k; trace(edge); g.stroke();
  ticks(s, edge, 14, 17, 1, BROWN, 3);
  // stream and road
  g.strokeStyle = "#3f86c6"; g.lineWidth = 8 * k; trace(STREAM); g.stroke();
  for (const [c, w] of [["#5b1f14", 15], ["#d9583f", 10]]) { g.strokeStyle = c; g.lineWidth = w * k; trace(ROAD); g.stroke(); }
  // cut and fill lines with their tick marks
  for (const side of [1, -1]) {
    let run = [], kind = 0;
    const flush = () => {
      if (run.length > 3) { g.strokeStyle = "#3a2a1c"; g.lineWidth = 2.2 * k; trace(run); g.stroke(); ticks(s, run, 11, 9, kind > 0 ? -side : side, "#3a2a1c", 2); }
      run = [];
    };
    for (let i = 0; i < ROAD.length - 1; i++)
      for (let t = 0; t < 1; t += 0.12) {
        const a = ROAD[i], b = ROAD[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = a[0] + (b[0] - a[0]) * t, n = a[1] + (b[1] - a[1]) * t;
        const d = groundWithoutRoad(x, n) - height(x, n), now = d > 4 ? 1 : d < -5 ? -1 : 0;
        if (now !== kind) { flush(); kind = now; }
        if (now) { const off = (now > 0 ? 24 : 15) * side; run.push([x - ((b[1] - a[1]) / L) * off, n + ((b[0] - a[0]) / L) * off]); }
      }
    flush();
  }
  // index contour numbers
  g.font = `600 ${25 * k}px "Public Sans", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  const used = [];
  for (const l of lines.filter((q) => q.index).sort((a, b) => b.len - a.len)) {
    let put = 0;
    for (const f of [0.22, 0.72, 0.45, 0.1, 0.9, 0.58, 0.34]) {
      if (put >= (l.len > 1500 ? 2 : 1)) break;
      const i = Math.min(Math.max(Math.floor(l.pts.length * f), 3), l.pts.length - 4), p = l.pts[i], a = l.pts[i - 3], b = l.pts[i + 3];
      if (l.pts.length < 24 || p[0] < 60 || p[0] > 1940 || p[1] < 60 || p[1] > 1940) continue;
      if (onLine(ROAD, ...p)[0] < 45 || onLine(STREAM, ...p)[0] < 40 || used.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 150) || slopeAt(z, ...p) > 0.42) continue;
      let t = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      if (t > Math.PI / 2) t -= Math.PI; if (t < -Math.PI / 2) t += Math.PI;
      g.save(); g.translate(X(p[0]), Y(p[1])); g.rotate(t);
      g.fillStyle = "#f7f2e2"; g.fillRect(-26 * k, -12 * k, 52 * k, 24 * k);
      g.fillStyle = "#6f451d"; g.fillText(l.level, 0, 1.5 * k); g.restore();
      used.push(p); put++;
    }
  }
  // grid numbers
  g.font = `700 ${34 * k}px "Public Sans", sans-serif`; g.fillStyle = "#222";
  for (const [v, a, b] of [[1000, "42", "77"]]) { g.fillText(a, X(v) + 28 * k, Y(24)); g.fillText(b, X(30), Y(v) - 22 * k); }
  return s.c;
}

/** The same place as it looks from a helicopter. */
export function paintGround(z, px) {
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const g = c.getContext("2d"), im = g.createImageData(px, px), d = im.data, m = SIZE / px;
  for (let j = 0, o = 0; j < px; j++)
    for (let i = 0; i < px; i++, o += 4) {
      const x = (i + 0.5) * m, n = SIZE - (j + 0.5) * m, sl = slopeAt(z, x, n, 6);
      const a = noise(x / 160, n / 160), b = noise(x / 31, n / 31), e = noise(x / 5, n / 5);
      let r = 106 + 30 * a + 14 * b, q = 116 + 16 * a + 12 * b, u = 74 + 16 * a + 8 * b; // dry grass
      const w = Math.min(Math.max((woods(x, n) - 0.5) * 9, 0), 1) * 0.75;
      r += (58 - r) * w; q += (76 - q) * w; u += (40 - u) * w;
      const k = Math.min(Math.max((sl - 0.5) * 3, 0), 1); // bare rock and dirt on steep ground
      r += (142 + 30 * b - r) * k; q += (124 + 26 * b - q) * k; u += (100 + 22 * b - u) * k;
      const s = 0.88 + 0.24 * e;
      d[o] = r * s; d[o + 1] = q * s; d[o + 2] = u * s; d[o + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  const k = px / SIZE, line = (pts, col, w) => { g.strokeStyle = col; g.lineWidth = w * k; g.lineJoin = g.lineCap = "round"; g.beginPath(); pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0] * k, px - p[1] * k)); g.stroke(); };
  line(STREAM, "rgba(74,72,46,.8)", 26); line(STREAM, "#3d6f86", 13); line(STREAM, "#5d93a6", 6);
  line(ROAD, "rgba(140,122,92,.9)", 22); line(ROAD, "#5a5853", 14);
  g.setLineDash([9 * k, 9 * k]); line(ROAD, "#d8c98a", 1.6); g.setLineDash([]);
  return c;
}
