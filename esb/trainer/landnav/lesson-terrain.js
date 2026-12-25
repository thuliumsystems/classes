/** Lesson: the ten terrain features, each one shown as a map pattern first and as ground second. */
import { FEATURES, ALSO, ROAD, height, groundWithoutRoad, onLine, step as walk } from "./ground.js";
import { makeTerrain, showFeature, BASE, VE } from "./terrain-scene.js";

const SRC = "STP 21-1-SMCT (Sept 2017), task 071-COM-1001";
const ALL = { at: [1000, 1000], w: 2080, h: 2080, look: 0, el: 89.7 };
const OVER = { at: [1000, 1040], w: 2350, h: 1500, look: -22, el: 36 };

/** Everything the lesson says about a feature. cam: [meters across, azimuth you face, degrees above ground]. */
const INFO = {
  hill: { cam: [760, 8, 30], map: "closed circles, one inside the other. The smallest circle is the hilltop.", ground: "high ground. From the top it goes down in every direction.", clue: "Closed circles without tick marks: a hill." },
  saddle: { cam: [820, 12, 34], map: "an hourglass between two sets of closed circles.", ground: "a low point on the crest. High ground on two opposite sides, low ground on the other two.", clue: "An hourglass pinched between two hilltops: a saddle." },
  valley: { cam: [1250, 62, 30], map: "wide U or V shapes, usually with a blue stream. The closed end points upstream, to high ground.", ground: "a long groove with some level ground. High ground on three sides, low ground where the water goes.", clue: "Stream, level ground and a U that points upstream: a valley." },
  ridge: { cam: [760, 38, 30], map: "U or V shapes. The closed end points away from high ground.", ground: "a sloping line of high ground. Low ground on three sides, high ground on one.", clue: "U shapes pointing away from high ground, on the long end of the ridgeline: a ridge." },
  depression: { cam: [520, 0, 46], map: "closed circles with tick marks. The ticks point to low ground.", ground: "a hole or sinkhole. High ground in every direction.", clue: "Closed line with tick marks pointing in: a depression." },
  draw: { cam: [620, 4, 30], map: "U or V shapes that point toward high ground.", ground: "like a small valley, but with almost no level ground. It goes up on three sides and down on one.", clue: "V shapes pointing to high ground, between two spurs: a draw." },
  spur: { cam: [640, 18, 30], map: "U or V shapes that point away from high ground.", ground: "a short slope of high ground coming off the side of a ridge, usually with a draw on each side.", clue: "V shapes pointing away from high ground, coming off the side of the ridge: a spur." },
  cliff: { cam: [520, 168, 20], map: "contour lines very close together or merged into one line. Ticks point to low ground.", ground: "a vertical or almost vertical drop.", clue: "Lines merged into one with ticks pointing down: a cliff." },
  cut: { cam: [330, 282, 26], map: "a line on each side of the road with ticks pointing at the roadbed.", ground: "the road goes through raised ground, with a bank going up on both sides.", clue: "Ticks pointing in at the road: a cut." },
  fill: { cam: [330, 318, 24], map: "a line along the road with ticks pointing away from it, to low ground.", ground: "a low area filled in to keep the road level. The ground drops on both sides.", clue: "Ticks pointing away from the road: a fill." },
};
/** Small features are asked on a closer view, or a thumb could not hit them on a phone. */
const near = (x, n, w) => ({ at: [x, n], w, h: w, look: 0, el: 89.7 });
const AREA = { cut: near(1430, 1010, 760), fill: near(1430, 1010, 760), cliff: near(1130, 1400, 1000), depression: near(1420, 420, 1000), draw: near(800, 1150, 1300), spur: near(800, 1150, 1300) };
const TIP = {
  saddle: "It doesn't have to sit between two hilltops. A dip along a level crest is also a saddle.",
  valley: "Water flows from the closed end of the U to the open end.",
  ridge: "Ridge and ridgeline are different things. The ridgeline is the whole line of high ground.",
  draw: "Draw or spur? Follow the closed end of the V. To high ground: draw. Away from it: spur.",
  spur: "Draw and spur come in pairs. Find one and look right beside it for the other.",
  depression: "Only shown when it is at least as deep as the contour interval.",
  cut: "Shown on the map when it is at least 10 feet high.",
  fill: "Shown on the map when it is at least 10 feet high.",
};
const low = (f) => f.name.toLowerCase();
const a = (w) => (/^[aeiou]/.test(w) ? "an " : "a ") + w;
const flatCam = (f, k = 1) => ({ at: f.at, w: Math.max(f.r[0] * 3.4, 420) * k, look: 0, el: 89.7 });
const reveal = (id) => {
  const f = FEATURES[id], [w, look, el] = INFO[id].cam;
  return [[1.9, { m: 1 }, { at: f.at, w, look, el }], [1.1, { g: 1, ar: 1 }]];
};

function shuffle(l) {
  const o = [...l];
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
}

export function build(ctx) {
  const G = makeTerrain(ctx);
  const feature = (id) => {
    const f = FEATURES[id];
    return {
      id, t: f.name, map: INFO[id].map, ground: INFO[id].ground, tip: TIP[id], src: SRC, ...showFeature(id),
      name: f.name,
      fr: [[1.5, { m: 0, g: 0, ar: 0 }, flatCam(f)], [1.6, {}], ...reveal(id)],
    };
  };
  const of = (kind) => Object.keys(FEATURES).filter((k) => FEATURES[k].kind === kind).map(feature);
  const inside = ([x, n], [cx, cn, p, q, az]) => {
    const t = (az * Math.PI) / 180, dx = x - cx, dn = n - cn, along = dx * Math.sin(t) + dn * Math.cos(t), across = dx * Math.cos(t) - dn * Math.sin(t);
    return (along / p) ** 2 + (across / q) ** 2 <= 1;
  };
  /** Cut and fill are judged on the ground itself: any place along the road that is really dug out or built up. */
  const roadwork = (p, sign) => onLine(ROAD, ...p)[0] < 50 && ROAD.some(([x, n], i) => {
    const [bx, bn] = ROAD[i + 1] ?? [x, n];
    return [0, 0.5].some((t) => { const q = [x + (bx - x) * t, n + (bn - n) * t]; return Math.hypot(q[0] - p[0], q[1] - p[1]) < 45 && (groundWithoutRoad(...q) - height(...q)) * sign > 4; });
  });
  const isA = (id, p) => id === "cut" ? roadwork(p, 1) : id === "fill" ? roadwork(p, -1) : inside(p, [...FEATURES[id].at, FEATURES[id].r[0] + 25, FEATURES[id].r[1] + 25, FEATURES[id].r[2]]) || (ALSO[id] ?? []).some(([x, n, r]) => Math.hypot(p[0] - x, p[1] - n) <= r);

  return {
    title: "Terrain Features", BASE, north: true, G,
    phases: [
      ["Overview", [
        { t: "Start with the map", d: "Ten terrain features are hidden in this made-up training area. Brown lines are contour lines: each one joins points at the same height.", tip: "Drag to turn, pinch or scroll to zoom.", src: "STP 21-1-SMCT (Sept 2017), task 071-COM-1000", fr: [[1.5, { m: 0, g: 0 }, ALL]] },
        { t: "Raise the map", d: "The same sheet of paper, lifted to its real shape. Where the lines crowd together, the ground is steep.", src: SRC, fr: [[1, { m: 0, g: 0 }, ALL], [3, { m: 1 }, OVER]] },
        { t: "See the ground", d: "This is what you would see out there. The long line of high ground across the north is the ridgeline. Every feature in this lesson comes from it or sits next to it.", tip: "Memorize the count: 5 major, 3 minor, 2 supplementary.", src: SRC, fr: [[0.8, { m: 1, g: 0 }, OVER], [2, { g: 1 }, { ...OVER, look: 24, el: 30 }]] },
      ]],
      ["Major (5)", of("Major")], ["Minor (3)", of("Minor")], ["Man-made (2)", of("Supplementary")],
    ],
    apply: G.apply, tick: G.tick, frame: G.frame, view: G.view, pick: G.pick, floorAt: G.floorAt,
    enter: (s) => G.point(s.marks ?? [], s.stand ?? null),
    labels(s) {
      const f = s.stand, l = [];
      if (s.name) l.push({ text: s.name, tone: "hot", pos: () => G.spot(...f.at, 3), on: (c) => c.ar < 0.5 && c.mk > 0.5 });
      if (f) {
        for (const [k, tone, text] of [["up", "high", "High"], ["down", "low", "Low"]])
          for (const az of f[k]) l.push({ text, tone, pos: () => G.spot(...walk(...f.at, az, f.reach), 0.5), on: (c) => c.ar > 0.5 });
      }
      return l;
    },
    hud: (s) => (s.m > 0.05 ? ["Contour interval 10 m", `Heights drawn ×${VE}`] : ["Contour interval 10 m"]),
    buttons: [
      { text: "Flat", quiz: false, on: (p) => p.state.m < 0.5, press: (p) => p.set(p.state.m < 0.5 ? { m: 1, mk: 1 } : { m: 0, g: 0, mk: 1 }, p.state.m < 0.5 || !p.step().stand ? undefined : flatCam(p.step().stand)) },
      { text: "Ground", quiz: false, on: (p) => p.state.g > 0.5, press: (p) => p.set(p.state.g > 0.5 ? { g: 0 } : { g: 1, m: 1 }) },
      { text: "Stand here", quiz: false, press: (p) => { const f = p.step().stand; p.set({ m: 1, g: 1, ar: 0, mk: 0 }, { eye: f ? walk(...f.at, (f.up[0] ?? f.down[0]) + 180, 30) : [900, 760], look: f ? f.up[0] ?? f.down[0] : 0 }, 2.2); } },
    ],
    practice() {
      return shuffle(Object.keys(FEATURES)).map((id, i) => {
        const f = FEATURES[id], after = { ...showFeature(id), fr: reveal(id).map((x, k) => (k ? x : [x[0], { ...x[1], g: 0 }, x[2]])) };
        if (i % 2 === 0) return {
          kind: "tap", ask: `Tap ${a(low(f))}`, d: "Use only the contour lines.", fr: [[1.4, { m: 0, g: 0, ar: 0 }, AREA[id] ?? ALL]],
          judge(p) {
            const ok = isA(id, p), hit = !ok && Object.keys(FEATURES).find((k) => isA(k, p));
            return { ok, say: ok ? INFO[id].clue : `${hit ? `That is ${a(low(FEATURES[hit]))}. ` : ""}Here it is. ${INFO[id].clue}` };
          },
          after,
        };
        const same = Object.keys(FEATURES).filter((k) => k !== id && !isA(k, f.at));
        const rivals = { draw: ["spur", "valley"], spur: ["draw", "ridge"], ridge: ["spur", "valley"], valley: ["draw", "saddle"], hill: ["depression"], depression: ["hill"], cut: ["fill", "cliff"], fill: ["cut"], cliff: ["cut"], saddle: ["valley", "draw"] }[id].filter((k) => same.includes(k));
        // ridge and spur look alike up close, so the short name only competes when the map shows the difference
        const wrong = [...rivals, ...shuffle(same.filter((k) => !rivals.includes(k)))].slice(0, 3);
        return {
          kind: "choice", ask: "What is inside the red circle?", options: shuffle([id, ...wrong]).map((k) => FEATURES[k].name), answer: f.name,
          marks: [{ area: [...f.at, f.r[0] * 1.12 + 12, f.r[1] * 1.12 + 12, f.r[2]], ring: true }],
          fr: [[1.4, { m: 0, g: 0, ar: 0 }, { ...flatCam(f, 1.45), w: Math.max(flatCam(f, 1.45).w, id === "ridge" || id === "spur" ? 1150 : 700) }]],
          after: { ...after, say: INFO[id].clue },
        };
      });
    },
    notes: [
      "Based on the Soldier's Manual of Common Tasks, STP 21-1-SMCT, 28 September 2017 (approved for public release), paraphrased. The training area is fictional.",
    ],
    dispose: G.dispose,
  };
}
