// Run: node esb/trainer/tests/ground.test.mjs — checks that every feature really is what the lesson says.
import { height, step, FEATURES, ALSO, SIZE, STREAM, ROAD, groundWithoutRoad } from "../landnav/ground.js";
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log("FAIL", m); } };
for (const [id, f] of Object.entries(FEATURES)) {
  const h0 = height(...f.at);
  const show = (l) => l.map((a) => `${a}°:${(height(...step(...f.at, a, f.reach)) - h0).toFixed(0)}`).join(" ");
  console.log(id.padEnd(11), h0.toFixed(0).padStart(4), "m  up", show(f.up) || "-", " down", show(f.down) || "-");
  // monotonic: the ground keeps climbing (or falling) all the way out to the arrow tip
  for (const [dirs, s] of [[f.up, 1], [f.down, -1]])
    for (const a of dirs)
      for (const q of [0.5, 0.75, 1]) ok(s * (height(...step(...f.at, a, f.reach * q)) - h0) > (id === "valley" ? 0.5 : 2.5), `${id} azimuth ${a} at ${q}`);
}
let lo = 1e9, hi = -1e9;
for (let x = 0; x <= SIZE; x += 10) for (let n = 0; n <= SIZE; n += 10) { const h = height(x, n); lo = Math.min(lo, h); hi = Math.max(hi, h); ok(Number.isFinite(h), `finite ${x},${n}`); }
console.log("range", lo.toFixed(0), hi.toFixed(0));
for (let i = 1; i < STREAM.length; i++) ok(height(...STREAM[i]) <= height(...STREAM[i - 1]) + 1.5 || Math.hypot(STREAM[i][0]-1085, STREAM[i][1]-520) < 60, `stream flows downhill at ${STREAM[i].map(Math.round)}`);
const dc = groundWithoutRoad(...FEATURES.cut.at) - height(...FEATURES.cut.at), df = height(...FEATURES.fill.at) - groundWithoutRoad(...FEATURES.fill.at);
console.log("cut depth", dc.toFixed(1), "fill height", df.toFixed(1));
ok(dc > 10, "cut at least one interval deep"); ok(df > 10, "fill at least one interval high");
for (const [id, l] of Object.entries(ALSO)) for (const [x, n] of l) console.log("also", id, x, n, height(x, n).toFixed(0));
console.log(bad ? `${bad} failed` : "all good");
process.exit(bad ? 1 : 0);
