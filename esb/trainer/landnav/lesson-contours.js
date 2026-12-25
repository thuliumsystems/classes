/** Lesson: what a contour line is, how to read an elevation, and what the spacing says about slope. */
import { FEATURES, step as walk } from "./ground.js";
import { makeTerrain, BASE, VE } from "./terrain-scene.js";

const USGS = "USGS, US Topo cartographic specifications: elevation", SYM = "USGS, Topographic Map Symbols";
const FM = (p) => `FM 3-25.26 (July 2001), para ${p}. Newest public source found for this.`;
const OVER = { at: [1000, 1040], w: 2350, h: 1500, look: -22, el: 36 };
const top = (at, w) => ({ at, w, look: 0, el: 89.7 });
const pick = (l) => l[Math.floor(Math.random() * l.length)];
function shuffle(l) {
  const o = [...l];
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
}

export function build(ctx) {
  const G = makeTerrain(ctx);
  /** First point on level L walking from p along azimuth az. */
  const onLevel = (p, az, L) => {
    const s = Math.sign(L - G.at(...p));
    for (let d = 0; d < 900; d += 1) { const q = walk(...p, az, d); if ((L - G.at(...q)) * s <= 0) return q; }
    throw new Error(`no ${L} m line from ${p} on ${az}`);
  };
  const level = (L) => (l) => l.level === L;
  const tag = (text, p, tone = "", up = 1) => ({ text, tone, p, up });
  const hill = FEATURES.hill.at, hole = FEATURES.depression.at;
  const onLine = onLevel(hill, 215, 230), idx = onLevel(hill, 215, 250);
  const mid = onLevel(hill, 222, 225);
  const gentle = [240, 1348], steep = [560, 1500];

  const S1 = [
    { t: "One line, one height", d: "Fill the area with water up to 150 meters and look at the shoreline. Every point on it is at the same height. That shoreline is the 150 m contour line.", src: SYM, marks: [{ levels: level(150) }],
      fr: [[1.2, { m: 1, g: 1, w: 82, wa: 0 }, OVER], [0.6, { wa: 1 }], [3.4, { w: 150 }], [0.9, {}], [1.4, { wa: 0, g: 0 }], [2.4, { m: 0 }, top([1000, 1000], 2080)]] },
    { t: "Contour interval", d: "Raise the water 10 meters at a time. Each stop leaves one more line. That step in height is the contour interval. It is printed in the map margin.", tip: "Check the margin first. On another map it may be 20 meters, or in feet.", src: `${USGS}; STP 21-1-SMCT (Sept 2017), task 071-COM-1000`, marks: [{ levels: (l) => l.level >= 150 && l.level <= 180 }],
      fr: [[1.4, { m: 1, g: 0, w: 140, wa: 1 }, { at: [1020, 1180], w: 1500, look: 0, el: 34 }], [1, { w: 150 }], [0.7, {}], [1, { w: 160 }], [0.7, {}], [1, { w: 170 }], [0.7, {}], [1, { w: 180 }], [0.9, {}], [1.2, { wa: 0 }]] },
    { t: "Index lines", d: "Every fifth line is thicker and has its height written on it. Start from these.", src: USGS, marks: [{ levels: (l) => l.index }], fr: [[1.6, { m: 0, g: 0 }, top([1000, 1000], 2080)], [0.8, {}], [2.2, { m: 1 }, OVER]] },
    { t: "Intermediate lines", d: "The four thinner lines between two index lines have no number. You count them.", src: USGS, marks: [{ levels: (l) => l.level > 150 && l.level < 200 }], tags: [tag("150", onLevel([1010, 1250], 215, 150)), tag("200", onLevel([1010, 1250], 215, 200))],
      fr: [[1.6, { m: 0, g: 0 }, top([960, 1130], 760)], [0.8, {}], [2, { m: 1 }, { at: [960, 1130], w: 900, look: 8, el: 38 }]] },
  ];
  const S2 = [
    { t: "Point on a line", d: "Find the nearest index line: 250. Decide if you go up or down: down. Count the lines: 240, 230. The point is at 230 meters.", tip: "Going up, add. Going down, subtract.", src: FM("10-3"), marks: [{ dot: onLine }], tags: [tag("Index 250", idx), tag("230 m", onLine, "hot", 2)],
      fr: [[1.6, { m: 0, g: 0 }, top([980, 1330], 420)], [1.4, {}], [2, { m: 1 }, { at: [990, 1340], w: 560, look: 30, el: 38 }]] },
    { t: "Point between lines", d: "Close to a line (less than a quarter of the gap): use that line. Around the middle: add half the interval. Here, 220 plus 5 is 225 meters.", src: FM("10-3g"), marks: [{ dot: mid }], tags: [tag("220", onLevel(hill, 206, 220)), tag("230", onLevel(hill, 244, 230)), tag("225 m", mid, "hot", 3)],
      fr: [[1.6, { m: 0, g: 0 }, top(mid, 200)], [1.4, {}], [2, { m: 1 }, { at: mid, w: 330, look: 40, el: 34 }]] },
    { t: "Hilltop", d: "Take the last closed line, 280, and add half the interval: about 285 meters.", src: FM("10-3f"), marks: [{ levels: (l) => l.level === 280 }], tags: [tag("280", onLevel(hill, 100, 280)), tag("About 285 m", hill, "hot", 3)],
      fr: [[1.6, { m: 0, g: 0 }, top(hill, 420)], [1.2, {}], [2.2, { m: 1, cut: 1418 }, { at: hill, w: 620, look: 0, el: 16 }]] },
    { t: "Bottom of a depression", d: "Take the lowest closed line, 140, and subtract half the interval: about 135 meters. The tick marks tell you it goes down.", src: FM("10-3h"), marks: [{ levels: (l) => l.low }], tags: [tag("140", onLevel(hole, 70, 140)), tag("About 135 m", hole, "hot", 2)],
      fr: [[1.6, { m: 0, g: 0 }, top(hole, 420)], [1.2, {}], [2.2, { m: 1, cut: 170 }, { at: hole, w: 480, look: 0, el: 20 }]] },
  ];
  const S3 = [
    { t: "Cut the hills open", d: "Slice the block along the ridgeline and the profile appears. Each band on the wall is 10 meters. The thick ones are index lines.", tip: "Three hilltops with two saddles in between.", src: SYM, tags: [tag("Hill", [560, 1410], "hot"), tag("Saddle", [800, 1395], "low"), tag("Hill", [1060, 1420], "hot"), tag("Saddle", [1310, 1395], "low"), tag("Hill", [1570, 1395], "hot")], fr: [[1.2, { m: 1, g: 0, cut: 0 }, OVER], [3.6, { cut: 1395 }, { at: [1000, 1395], w: 2150, h: 700, look: 0, el: 16 }]] },
    { t: "Steep or gentle", d: "Lines close together: steep. Lines far apart: gentle. Red climbs hard, blue climbs easy.", tip: "Same height gained, very different walk.", src: SYM, marks: [{ area: [...steep, 95, 75, 90] }, { area: [...gentle, 150, 75, 72], fill: "rgba(31,127,224,.26)", line: "#0f5db3" }], tags: [tag("Steep", steep, "hot", 1), tag("Gentle", gentle, "low", 1)],
      fr: [[1.6, { m: 0, g: 0 }, top([400, 1420], 800)], [1.4, {}], [2.2, { m: 1 }, { at: [400, 1430], w: 900, look: 118, el: 24 }], [1, { g: 1 }]] },
    { t: "Which way does the V point?", d: "Red V's point to high ground: water runs there, so it's a draw. Blue V's point away from high ground: it's a spur.", src: "STP 21-1-SMCT (Sept 2017), task 071-COM-1001", marks: [{ area: [568, 1110, 170, 50, 0] }, { area: [455, 1110, 170, 48, 12], fill: "rgba(31,127,224,.26)", line: "#0f5db3" }], tags: [tag("Draw", [568, 1110], "hot", 1), tag("Spur", [452, 1100], "low", 1)],
      fr: [[1.6, { m: 0, g: 0 }, top([520, 1110], 560)], [1.4, {}], [2.2, { m: 1 }, { at: [520, 1110], w: 700, look: 6, el: 30 }], [1, { g: 1 }]] },
  ];

  const opts = (v, d) => shuffle([v, ...shuffle([v - 2 * d, v - d, v + d, v + 2 * d]).slice(0, 3)]).map((x) => `${x} m`);
  function practice() {
    const read = (from, az, L, index) => {
      const p = onLevel(from, az, L), q = onLevel(from, az, index);
      const between = (p[0] + q[0]) / 2, n = (p[1] + q[1]) / 2, k = Math.abs(L - index) / 10;
      return {
        kind: "choice", ask: "How high is the red point?", d: "The contour interval is 10 meters.", options: opts(L, 10), answer: `${L} m`, marks: [{ dot: p }], tags: [tag(`Index ${index}`, q)],
        fr: [[1.4, { m: 0, g: 0 }, top([between, n], 380)]],
        after: { say: `From ${index}, ${k} ${k === 1 ? "line" : "lines"} ${L > index ? "up" : "down"}: ${L} meters.`, marks: [{ dot: p }, { levels: level(L), width: 6 }], tags: [tag(`Index ${index}`, q), tag(`${L} m`, p, "hot", 2)], fr: [[1.8, { m: 1 }, { at: [between, n], w: 560, look: 0, el: 36 }]] },
      };
    };
    const E = [1570, 1360], Wh = [560, 1410];
    const gap = pick([[hill, 200, 215], [E, 200, 215], [Wh, 215, 195]]), gp = onLevel(gap[0], gap[1], gap[2]);
    const topOf = pick([[hill, 280], [E, 250], [Wh, 240]]);
    const vee = pick([["Draw", [568, 1110, 175, 52, 0], "The V points to high ground: a draw."], ["Spur", [455, 1110, 175, 55, 12], "The V points away from high ground: a spur."]]);
    const list = [
      read(...pick([[hill, 180, 220, 250], [Wh, 200, 230, 200], [E, 170, 230, 250]])),
      read(...pick([[[455, 1130], 192, 170, 150], [E, 184, 180, 200], [hill, 190, 190, 200]])),
      { kind: "choice", ask: "The point is halfway between two lines. How high is it?", options: opts(gap[2], 5), answer: `${gap[2]} m`, marks: [{ dot: gp }], tags: [tag(`${gap[2] + 5}`, onLevel(gap[0], gap[1] - 14, gap[2] + 5)), tag(`${gap[2] - 5}`, onLevel(gap[0], gap[1] + 12, gap[2] - 5))],
        fr: [[1.4, { m: 0, g: 0 }, top(gp, 210)]], after: { say: `${gap[2] - 5} plus half the interval, 5, is ${gap[2]} meters.`, marks: [{ dot: gp }], tags: [tag(`${gap[2]} m`, gp, "hot", 2)], fr: [[1.8, { m: 1 }, { at: gp, w: 360, look: 0, el: 34 }]] } },
      { kind: "choice", ask: "Estimate this hilltop", d: `The last closed line is ${topOf[1]} meters.`, options: opts(topOf[1] + 5, 5), answer: `${topOf[1] + 5} m`, marks: [{ levels: (l) => l.level === topOf[1] && l.pts.some((p) => Math.hypot(p[0] - topOf[0][0], p[1] - topOf[0][1]) < 120) }], tags: [tag(`${topOf[1]}`, onLevel(topOf[0], 180, topOf[1]))],
        fr: [[1.4, { m: 0, g: 0 }, top(topOf[0], 420)]], after: { say: `Last closed line plus half the interval: ${topOf[1]} + 5.`, tags: [tag(`About ${topOf[1] + 5} m`, topOf[0], "hot", 2)], fr: [[2, { m: 1, g: 1 }, { at: topOf[0], w: 700, look: 0, el: 24 }]] } },
      { kind: "choice", ask: "Estimate the bottom of this depression", d: "The lowest closed line is 140 meters.", options: opts(135, 5), answer: "135 m", marks: [{ levels: (l) => l.low }], tags: [tag("140", onLevel(hole, 0, 140))],
        fr: [[1.4, { m: 0, g: 0 }, top(hole, 420)]], after: { say: "Lowest closed line minus half the interval: 140 - 5.", tags: [tag("About 135 m", hole, "hot", 2)], fr: [[2.2, { m: 1, cut: 170 }, { at: hole, w: 480, look: 0, el: 20 }]] } },
      { kind: "tap", ask: "Tap a very steep slope", d: "Look for lines packed together.", fr: [[1.4, { m: 0, g: 0 }, top([1000, 1000], 2080)]],
        judge(p) { const v = Math.round(G.slope(...p, 25) * 100); return { ok: v >= 45, say: `It climbs about ${v} meters for every 100 you walk.${v >= 45 ? "" : " Look for tighter lines, like the red area."}` }; },
        after: { marks: [{ area: [1060, 1515, 120, 60, 90] }], fr: [[2, { m: 1 }, { at: [1060, 1500], w: 900, look: 200, el: 26 }], [1, { g: 1 }]] } },
      { kind: "choice", ask: "Which route is the easier climb?", options: ["Route A", "Route B"], answer: "Route A", marks: [{ path: [[60, 1296], [230, 1345], [400, 1385], [545, 1408]], line: "#0f5db3" }, { path: [[590, 1760], [575, 1600], [555, 1420]] }], tags: [tag("A", [230, 1345], "low", 1), tag("B", [580, 1640], "hot", 1)],
        fr: [[1.4, { m: 0, g: 0 }, top([360, 1500], 820)]], after: { say: "Both reach the same hilltop. A follows the ridge and crosses lines far apart. B crosses the same lines packed together.", marks: [{ path: [[60, 1296], [230, 1345], [400, 1385], [545, 1408]], line: "#0f5db3" }, { path: [[590, 1760], [575, 1600], [555, 1420]] }], tags: [tag("A", [230, 1345], "low", 1), tag("B", [580, 1600], "hot", 1)], fr: [[2.2, { m: 1 }, { at: [380, 1480], w: 950, look: 135, el: 26 }], [1, { g: 1 }]] } },
      { kind: "choice", ask: "Draw or spur?", options: ["Draw", "Spur"], answer: vee[0], marks: [{ area: vee[1] }], fr: [[1.4, { m: 0, g: 0 }, top([520, 1150], 800)]],
        after: { say: vee[2], marks: [{ area: vee[1] }], tags: [tag(vee[0], vee[1].slice(0, 2), "hot", 1)], fr: [[2, { m: 1 }, { at: [520, 1110], w: 700, look: 6, el: 30 }], [1, { g: 1 }]] } },
    ];
    return shuffle(list);
  }

  return {
    title: "Contour Lines", BASE, north: true, G,
    phases: [["The lines", S1], ["Elevation", S2], ["Slope", S3]],
    apply: G.apply, tick: G.tick, frame: G.frame, view: G.view, pick: G.pick, floorAt: G.floorAt,
    enter: (s) => G.point(s.marks ?? [], null),
    labels: (s) => (s.tags ?? []).map((g) => ({ text: g.text, tone: g.tone, mid: !g.tone, pos: () => G.spot(...g.p, g.tone ? g.up : 0.2) })),
    hud: (s) => ["Contour interval 10 m", ...(s.wa > 0.3 ? [`Water at ${Math.round(s.w)} m`] : s.m > 0.05 ? [`Heights drawn ×${VE}`] : [])],
    buttons: [
      { text: "Flat", quiz: false, on: (p) => p.state.m < 0.5, press: (p) => p.set(p.state.m < 0.5 ? { m: 1 } : { m: 0, g: 0, cut: 0, wa: 0 }) },
      { text: "Ground", quiz: false, on: (p) => p.state.g > 0.5, press: (p) => p.set(p.state.g > 0.5 ? { g: 0 } : { g: 1, m: 1 }) },
    ],
    practice,
    notes: ["Line types and slope follow current USGS map standards. Estimating heights between lines comes from the 2001 Army field manual, because the 2013 edition is not cleared for public release. The training area is fictional."],
    dispose: G.dispose,
  };
}
