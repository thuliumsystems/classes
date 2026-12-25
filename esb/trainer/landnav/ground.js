/**
 * ground.js — the made-up training area used by every Land Navigation lesson.
 *
 * Pure math, no Three.js, so it can be tested in Node (tests/ground.test.mjs).
 * Coordinates are meters: x = east, n = north, both 0..SIZE. Heights are meters above sea level.
 *
 * The ground is built from skeletons: polylines of [x, n, crest height]. Everything a map reader has
 * to recognise (hill, saddle, spur, draw…) falls out of how those crests rise, dip and stop.
 */
export const SIZE = 2000;
export const INTERVAL = 10;
export const INDEX = 50;
export const FLOOR = 80; // bottom of the 3D block

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const cache = new Map();
/** Segments as flat numbers: start, direction, 1/length², third value, its change, distance so far, length. */
function segs(line) {
  let f = cache.get(line);
  if (!f) {
    f = new Float64Array((line.length - 1) * 9);
    let run = 0;
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, an, az = 0] = line[i], [bx, bn, bz = 0] = line[i + 1], L = Math.sqrt((bx - ax) ** 2 + (bn - an) ** 2);
      f.set([ax, an, bx - ax, bn - an, 1 / (L * L), az, bz - az, run, L], i * 9);
      run += L;
    }
    cache.set(line, f);
  }
  return f;
}
/** Closest point on a polyline: [distance, interpolated third value, distance along the line]. */
export function onLine(line, x, n) {
  const f = segs(line);
  let best = Infinity, z = 0, run = 0;
  for (let k = 0; k < f.length; k += 9) {
    const px = x - f[k], pn = n - f[k + 1];
    let t = (px * f[k + 2] + pn * f[k + 3]) * f[k + 4];
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = px - f[k + 2] * t, en = pn - f[k + 3] * t, d = ex * ex + en * en;
    if (d < best) { best = d; z = f[k + 5] + f[k + 6] * t; run = f[k + 7] + f[k + 8] * t; }
  }
  return [Math.sqrt(best), z, run];
}
const boxes = new Map();
/** Cheap test: is (x, n) farther than m from everything on this line? */
function far(line, x, n, m) {
  let b = boxes.get(line);
  if (!b) boxes.set(line, (b = [Math.min(...line.map((p) => p[0])), Math.max(...line.map((p) => p[0])), Math.min(...line.map((p) => p[1])), Math.max(...line.map((p) => p[1]))]));
  return x < b[0] - m || x > b[1] + m || n < b[2] - m || n > b[3] + m;
}

/** Catmull-Rom through the control points, so crests, stream and road bend like real ones. */
function curve(pts, k = 6) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p = [pts[Math.max(i - 1, 0)], pts[i], pts[i + 1], pts[Math.min(i + 2, pts.length - 1)]];
    for (let j = 0; j < k; j++) {
      const t = j / k;
      out.push(p[1].map((_, a) => 0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t * t * t)));
    }
  }
  out.push(pts.at(-1));
  return out;
}

/** Stream. Runs east → west (downhill); the valley floor drops 22 m per km that way. */
export const STREAM = curve([[2000, 640], [1700, 560], [1400, 590], [1080, 520], [760, 560], [400, 470], [0, 430]]);

/** [polyline of crests, half width] */
const CRESTS = [
  [curve([[40, 1290, 126], [230, 1345, 163], [400, 1385, 200], [560, 1410, 238], [690, 1400, 214], [800, 1385, 196], [910, 1395, 216], [1060, 1420, 266], [1190, 1405, 226], [1310, 1385, 203], [1430, 1375, 218], [1570, 1360, 246], [1720, 1330, 205], [1890, 1290, 150]]), 165],
  [curve([[1050, 1400, 256], [1010, 1200, 214], [985, 1030, 184], [955, 860, 150], [940, 760, 118]]), 95], // spur off the center hill
  [curve([[540, 1390, 230], [470, 1200, 190], [430, 1040, 158], [400, 900, 118]]), 74], // spur off the west hill
  [curve([[600, 1395, 226], [668, 1230, 194], [688, 1060, 160], [680, 920, 120]]), 62], // its neighbor, with a draw in between
  [curve([[1570, 1350, 240], [1560, 1190, 200], [1535, 1030, 172], [1500, 880, 138]]), 92], // spur off the east hill
  [curve([[300, 90, 178], [470, 130, 186], [620, 110, 170]]), 130], // low hill south of the stream
];

/** Road: third value is the level of the road bed. */
export const ROAD = curve([[2000, 1000, 157], [1800, 985, 156.6], [1650, 1000, 156.2], [1535, 1010, 155.8], [1400, 1000, 155.4], [1270, 985, 155], [1165, 900, 144], [1120, 760, 129], [1100, 620, 121], [1085, 520, 121], [1060, 380, 134], [1040, 180, 158], [1030, 0, 162]]);
const CLIFF = { n: 1512, x: 1060, half: 120 };

const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}

/** The ground before the road was built. */
function natural(x, n) {
  const ds = onLine(STREAM, x, n)[0], floor = 96 + 0.022 * x;
  const side = sideOfStream(x, n);
  const rise = 1 - Math.exp(-Math.pow(ds / (side < 0 ? 210 : 330), 1.7));
  const base = floor + (side < 0 ? (161 - floor) * rise : 16 * rise);
  let sum = 0;
  for (const [line, w] of CRESTS) {
    if (far(line, x, n, w * 3.2)) continue;
    const [d, crest] = onLine(line, x, n);
    if (d > w * 3.2) continue;
    const r = Math.max(crest - base, 0) * Math.exp(-Math.pow((Math.sqrt(d * d + w * w * 0.09) - w * 0.3) / (w * 0.86), 1.5));
    sum += r ** 5;
  }
  let h = base + sum ** 0.2;
  // sinkhole on the flat ground in the southeast
  h -= 27 * Math.exp(-Math.pow(((x - 1560) / 78) ** 2 + ((n - 170) / 62) ** 2, 1.4));
  // cliff on the north face of the center hill
  const win = smooth(CLIFF.half + 60, CLIFF.half - 40, Math.abs(x - CLIFF.x)), off = CLIFF.n + 14 * Math.sin(x / 60) - n;
  h += 27 * Math.tanh(off / 11) * Math.exp(-Math.abs(off) / 75) * win;
  return h + (noise(x / 210, n / 210) - 0.5) * 3.2 * smooth(20, 120, ds);
}
function sideOfStream(x, n) {
  let i = STREAM.findIndex((p) => p[0] <= x);
  if (i < 1) i = 1;
  const [ax, an] = STREAM[i - 1], [bx, bn] = STREAM[i];
  return n - (an + ((bn - an) * (x - ax)) / (bx - ax || 1));
}

export function height(x, n) {
  const h = natural(x, n);
  if (far(ROAD, x, n, 90)) return h;
  const [d, bed] = onLine(ROAD, x, n);
  if (d > 90) return h;
  // bed is flat for 9 m each side, then the banks climb or drop at about 40 degrees until they meet the ground
  const bank = Math.max(d - 9, 0) * 0.85;
  return h > bed ? Math.min(h, bed + bank) : Math.max(h, bed - bank);
}
export const groundWithoutRoad = natural;

/** The point m meters from (x, n) on azimuth az. */
export const step = (x, n, az, m) => [x + m * Math.sin((az * Math.PI) / 180), n + m * Math.cos((az * Math.PI) / 180)];

/**
 * The ten features. `at` = where you stand, `up`/`down` = azimuths toward high and low ground,
 * `r` = [half length, half width, azimuth of the long axis] of the area that counts as this feature.
 */
export const FEATURES = {
  hill: { name: "Hill", kind: "Major", at: [1060, 1420], up: [], down: [20, 90, 180, 270], r: [120, 100, 90], reach: 170 },
  saddle: { name: "Saddle", kind: "Major", at: [800, 1385], up: [90, 270], down: [0, 180], r: [95, 75, 90], reach: 130 },
  valley: { name: "Valley", kind: "Major", at: [600, 520], up: [0, 90, 180], down: [262], r: [420, 95, 82], reach: 260 },
  ridge: { name: "Ridge", kind: "Major", at: [300, 1363], up: [72], down: [340, 162, 252], r: [230, 85, 70], reach: 130 },
  depression: { name: "Depression", kind: "Major", at: [1560, 170], up: [0, 90, 180, 270], down: [], r: [100, 82, 90], reach: 105 },
  draw: { name: "Draw", kind: "Minor", at: [568, 1110], up: [2, 90, 272], down: [182], r: [180, 52, 0], reach: 85 },
  spur: { name: "Spur", kind: "Minor", at: [455, 1130], up: [18], down: [100, 192, 280], r: [190, 70, 14], reach: 120 },
  cliff: { name: "Cliff", kind: "Minor", at: [1060, 1512], up: [180], down: [0], r: [125, 42, 90], reach: 30 },
  cut: { name: "Cut", kind: "Supplementary", at: [1537, 1010], up: [0, 180], down: [], r: [70, 45, 90], reach: 40 },
  fill: { name: "Fill", kind: "Supplementary", at: [1290, 989], up: [], down: [0, 180], r: [75, 45, 90], reach: 45 },
};
/** Other places where the same answer is also right when the practice asks to tap a feature. */
export const ALSO = {
  hill: [[560, 1410, 90], [1570, 1360, 90], [465, 128, 90]],
  saddle: [[1310, 1385, 80]],
  ridge: [[1790, 1312, 120]],
  draw: [[1285, 1190, 95], [830, 1120, 85]],
  spur: [[985, 1030, 90], [685, 1080, 55], [1545, 1130, 75], [965, 900, 80]],
  valley: [[1400, 590, 110], [1700, 560, 100], [200, 445, 100]],
};
