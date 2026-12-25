/** Lesson: lensatic compass — parts, center-hold, compass-to-cheek, and setting an azimuth in the dark. */
import { makeCompass, BASE, TARGETS } from "./compass-scene.js";

const TASK = "STP 21-1-SMCT (Sept 2017), task 071-COM-1003", FM = (p) => `FM 3-25.26 (July 2001), para ${p}. Newest public source found for this.`;
const mod = (a) => ((Math.round(a) % 360) + 360) % 360;
const off = (a, b) => Math.abs(((a - b + 540) % 360 + 360) % 360 - 180);
const pick = (l) => l[Math.floor(Math.random() * l.length)];
function shuffle(l) {
  const o = [...l];
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
}
const WIDE = { p: [9, 14, 15], t: [0, 1.2, -2], w: 17, h: 11 };
const TOP = { p: [0, 20, 1.2], t: [0, 1, 0], w: 7.4, h: 7.4 };
const HOLD = { p: [0, 9, 29], t: [0, 5.4, -8] };
const CHEEK = { p: [0, 3.55, 9.6], t: [0, 4.0, -40] };
const NIGHT = { p: [0, 17, 10], t: [0, 0.6, -3.2], w: 9.5, h: 15 };

export function build(ctx) {
  const K = makeCompass(ctx);
  let quiet = false;
  const P = (t, d, hl, lb, cam, to = {}, more = {}) => ({ t, d, hl, lb, src: `${TASK}; FM 3-25.26 (July 2001), para 9-2`, fr: [[1.7, { hdg: 20, ...to }, cam]], ...more });

  const parts = [
    { t: "Lensatic compass", d: "Three main pieces: the cover, the base and the eyepiece with its lens. Watch it open.", hl: [], src: FM("9-2"), fr: [[1.2, { cov: 4, eye: 4 }, WIDE], [1.8, { cov: 180 }], [1.1, { eye: 90 }]] },
    P("Cover and sighting wire", "The cover protects the dial. The thin wire in the slot is your front sight. The two dots glow so you can aim at night.", ["wire", "dots"], "Sighting wire", { p: [6, 13, -1], t: [0, 1.5, -6], w: 10, h: 8 }),
    P("Floating dial", "It turns freely and the arrow always points to magnetic north. Red numbers are degrees. Black numbers are mils.", ["dial"], "Floating dial", TOP, { eye: 90 }, { tip: "Use the red numbers for azimuths in degrees." }),
    P("Index line", "The fixed black line on the glass. The number under it is the direction you face.", ["index"], "Index line", { ...TOP, t: [0, 1, -1.2], w: 4.6, h: 4.6 }),
    P("Bezel ring", "The ring around the glass. It clicks when it turns: 120 clicks in a full circle, 3 degrees each. The short glowing line turns with it.", ["bezel", "line"], "Bezel ring", { p: [6, 13, 9], t: [0, 1, 0], w: 8, h: 7 }, {}, { fr: [[1.5, { bez: 20 }, { p: [6, 13, 9], t: [0, 1, 0], w: 8, h: 7 }], [1.6, { bez: 95 }], [1.6, { bez: 20 }]] }),
    P("Eyepiece", "The lens magnifies the dial. The slot above it is your rear sight. Folded down, it locks the dial.", ["eyepiece"], "Eyepiece", { p: [7, 8, 13], t: [0, 2.2, 1.5], w: 9, h: 7 }, {}, { fr: [[1.5, { eye: 90 }, { p: [7, 8, 13], t: [0, 2.2, 1.5], w: 9, h: 7 }], [1.3, { eye: 3 }], [1.3, { eye: 90 }]], tip: "Fold it down when you carry the compass open." }),
    P("Thumb loop", "Your thumb goes through here. It is what keeps the compass steady.", ["loop"], "Thumb loop", { p: [5, 9, 15], t: [0, 0.8, 3], w: 9, h: 7 }),
    { t: "Inspect it first", d: "The dial moves freely and doesn't stick. The wire is straight. Glass and crystal are not broken. The numbers can be read.", hl: ["dial", "wire"], src: TASK, fr: [[1.4, { hdg: 20 }, WIDE], [1, { hdg: 48 }], [1, { hdg: 6 }], [1, { hdg: 20 }]] },
    { t: "Keep metal away", d: "Rifle or steel helmet: half a meter. Machine gun: 2 meters. Phone wires and barbed wire: 10. Truck or tank: 18. High-tension lines: 55.", tip: "Metal and electricity move the needle and give you a wrong azimuth.", hl: [], src: TASK, fr: [[1.4, { hdg: 20 }, WIDE], [1.6, { hdg: 34 }], [1.4, { hdg: 20 }]] },
  ];
  const hold = [
    { t: "Open it flat", d: "Cover straight with the base, eyepiece all the way up. Thumb through the loop, index finger along the side. Other hand around it. Elbows tight against your sides.", tip: "The compass ends up between your chin and your belt.", hl: [], src: TASK, fr: [[1.4, { cov: 90, eye: 45, hdg: 20 }, WIDE], [1.5, { cov: 180, eye: 90 }], [1.8, {}, HOLD]] },
    { t: "Turn your whole body", d: "Point the cover straight at the target. Turn your body, not just your hands.", hl: [], target: "tower", src: TASK, fr: [[1.4, { hdg: 20 }, HOLD], [3.4, { hdg: 68 }]] },
    { t: "Read under the index line", d: "Look down. The red number under the black line is your magnetic azimuth: 68 degrees.", tip: "Standard: within 10 degrees with this method.", hl: [], target: "tower", src: TASK, fr: [[1.2, { hdg: 68, ins: 1 }, HOLD]] },
  ];
  const cheek = [
    { t: "Set the sights", d: "Cover straight up at 90 degrees. Eyepiece at 45 degrees.", hl: ["wire", "eyepiece"], src: TASK, fr: [[1.4, { hdg: 120, cov: 180, eye: 90 }, { p: [17, 9, 9], t: [0, 2.6, -0.5], w: 13, h: 10 }], [1.6, { cov: 90 }], [1.2, { eye: 45 }]] },
    { t: "Bring it to your cheek", d: "Thumb through the loop and against your cheekbone. Hold that hand with the other one. Move the eyepiece until the dial is in focus.", hl: [], src: TASK, fr: [[1.2, { hdg: 120, cov: 90, eye: 45 }, { p: [17, 9, 9], t: [0, 2.6, -0.5], w: 13, h: 10 }], [2.4, {}, CHEEK]] },
    { t: "Slot, wire, target", d: "Line up three things: the slot in the eyepiece, the wire in the cover and the target.", hl: ["wire"], target: "mast", src: TASK, fr: [[1.2, { hdg: 120, cov: 90, eye: 45 }, CHEEK], [2.8, { hdg: 135 }]] },
    { t: "Read without moving", d: "Look down through the lens and read under the index line: 135 degrees.", tip: "Standard: within 3 degrees. This is the more precise method.", hl: [], target: "mast", src: TASK, fr: [[1, { hdg: 135, cov: 90, eye: 45, ins: 1 }, CHEEK]] },
  ];
  const night = [
    { t: "Start at zero", d: "In the dark you count clicks. First turn the bezel until its glowing line sits over the index line.", hl: [], src: FM("9-4c"), fr: [[1.8, { hdg: 20, bez: 36, nt: 0.93 }, NIGHT], [2, { bez: 0 }]] },
    { t: "Under 180: turn left", d: "Divide the azimuth by 3. For 60 degrees: 20 clicks, counterclockwise.", tip: "If you can, set it before dark.", hl: [], src: FM("9-4c"), fr: [[1.2, { hdg: 20, bez: 0, nt: 0.93 }, NIGHT], [3.4, { bez: -60 }]] },
    { t: "Over 180: turn right", d: "Subtract from 360, then divide by 3. For 300 degrees: 60 left over, 20 clicks, clockwise.", hl: [], src: FM("9-4c"), fr: [[1.4, { hdg: 20, bez: 0, nt: 0.93 }, NIGHT], [3.4, { bez: 60 }]] },
    { t: "Turn until they meet", d: "Hold it flat and turn your body until the north arrow is under the glowing line. Now you face 60 degrees. Walk where the two dots point.", hl: [], src: FM("9-4c"), fr: [[1.4, { hdg: 20, bez: -60, nt: 0.93 }, NIGHT], [3.2, { hdg: 60 }]] },
  ];

  const turn = [["◀ Turn left", (s, r) => ({ hdg: s.hdg - (r ? 1.4 : 1) })], ["Turn right ▶", (s, r) => ({ hdg: s.hdg + (r ? 1.4 : 1) })]];
  const face = (id, a) => a + 360 * Math.round((TARGETS[id][1] - a) / 360);
  function practice() {
    const ids = shuffle(Object.keys(TARGETS)), name = (id) => TARGETS[id][0].toLowerCase(), az = (id) => TARGETS[id][1];
    const near = (id) => az(id) + pick([-1, 1]) * (24 + Math.random() * 10);
    const target = 10 * (1 + Math.floor(Math.random() * 35)), dark = 3 * pick([7, 11, 14, 25, 31, 40, 52]), west = 3 * pick([70, 78, 85, 97, 105, 112]);
    const clicks = (a) => (a < 180 ? `${a / 3} counterclockwise` : `${(360 - a) / 3} clockwise`);
    const flip = (t) => (t.includes("counter") ? t.replace("counterclockwise", "clockwise") : t.replace("clockwise", "counterclockwise"));
    const calc = pick([dark, west]), right = clicks(calc), wrongN = calc < 180 ? calc / 3 + 10 : calc / 3;
    const read = (id) => { const a = az(id); return shuffle([a, ...shuffle([a + 10, a - 10, mod(a + 180), a + 20]).slice(0, 3)]).map((x) => `${mod(x)}°`); };
    const back = { hdg: 20, bez: 150, nt: 0, ins: 0, cov: 180, eye: 90 };
    const A = near(ids[0]), B = near(ids[1]), C0 = target + pick([-40, 40]);
    return [
      { kind: "dial", ask: `Center-hold: face the ${name(ids[0])}`, d: "Drag the picture or hold the buttons to turn your body. Point the cover at it.", controls: turn, fr: [[1.6, { ...back, hdg: A }, HOLD]],
        judge: (s) => ({ ok: off(s.hdg, az(ids[0])) <= 10, say: `The ${name(ids[0])} is at ${az(ids[0])}°. You were facing ${mod(s.hdg)}°. Allowed: 10° off.` }), after: { target: ids[0], fr: [[1.4, { ...back, hdg: face(ids[0], az(ids[0])), ins: 1 }, HOLD]] } },
      { kind: "dial", ask: `Compass-to-cheek: shoot the ${name(ids[1])}`, d: "Put the wire right on it.", controls: turn.map(([t, f]) => [t, (s, r) => ({ hdg: s.hdg + (f(s, r).hdg - s.hdg) * (r ? 0.4 : 0.5) })]), slowDrag: true, fr: [[1.8, { ...back, cov: 90, eye: 45, hdg: B }, CHEEK]],
        judge: (s) => ({ ok: off(s.hdg, az(ids[1])) <= 3, say: `The ${name(ids[1])} is at ${az(ids[1])}°. You were on ${mod(s.hdg)}°. Allowed: 3° off.` }), after: { target: ids[1], fr: [[1.4, { ...back, cov: 90, eye: 45, hdg: az(ids[1]), ins: 1 }, CHEEK]] } },
      { kind: "choice", ask: "What azimuth do you read?", d: `You are pointing at the ${name(ids[2])}.`, options: read(ids[2]), answer: `${az(ids[2])}°`, fr: [[1.8, { ...back, hdg: az(ids[2]) }, { ...TOP, w: 5.4, h: 5.4 }]],
        after: { say: `Red number under the black index line: ${az(ids[2])}°.`, hl: ["index"], fr: [[1.2, { ...back, hdg: az(ids[2]) }, { ...TOP, t: [0, 1, -1.2], w: 3.8, h: 3.8 }]] } },
      { kind: "dial", ask: `Turn to ${target}°`, d: "Watch the red numbers under the index line.", controls: turn, fr: [[1.8, { ...back, hdg: C0 }, { ...TOP, w: 5.6, h: 5.6 }]],
        judge: (s) => ({ ok: off(s.hdg, target) <= 3, say: `You stopped at ${mod(s.hdg)}°. Allowed: 3° off.` }), after: { hl: ["index"], fr: [[1.2, { ...back, hdg: target }, { ...TOP, w: 5.6, h: 5.6 }]] } },
      { kind: "choice", ask: `It's dark. Set ${calc}°`, d: "How many clicks, and which way?", options: shuffle([right, flip(right), `${wrongN} counterclockwise`, `${wrongN} clockwise`]), answer: right, fr: [[1.8, { ...back, bez: 0, nt: 0.93 }, NIGHT]],
        after: { say: calc < 180 ? `${calc} ÷ 3 = ${calc / 3} clicks. Under 180: counterclockwise.` : `360 - ${calc} = ${360 - calc}. ${360 - calc} ÷ 3 = ${(360 - calc) / 3} clicks. Over 180: clockwise.`, fr: [[2.4, { ...back, nt: 0.93, bez: calc < 180 ? -calc : 360 - calc }, NIGHT]] } },
      { kind: "dial", ask: `Click the bezel to ${dark}°`, d: "Each press is one click, 3 degrees. The count starts from zero.", count: true, controls: [["↺ Counterclockwise", (s) => ({ bez: s.bez - 3 })], ["Clockwise ↻", (s) => ({ bez: s.bez + 3 })]], fr: [[1.8, { ...back, bez: 0, nt: 0.93 }, NIGHT]],
        judge: (s) => ({ ok: mod(-s.bez) === mod(dark), say: `${dark}° takes ${clicks(dark).replace(" ", " clicks ")}. You set ${mod(-s.bez)}°.` }), after: { fr: [[1.6, { ...back, nt: 0.93, bez: -dark }, NIGHT]] } },
      { kind: "dial", ask: "Now face that azimuth", d: `The bezel is set to ${dark}°. Turn until the north arrow is under the glowing line.`, controls: turn, fr: [[1.6, { ...back, nt: 0.93, bez: -dark, hdg: dark + 45 }, NIGHT]],
        judge: (s) => ({ ok: off(s.hdg, dark) <= 3, say: `You face ${mod(s.hdg)}°. You wanted ${dark}°. Allowed: 3° off.` }), after: { fr: [[1.4, { ...back, nt: 0.93, bez: -dark, hdg: dark }, NIGHT]] } },
      { kind: "choice", ask: "How far should your rifle be from the compass?", options: shuffle(["1/2 meter", "2 meters", "10 meters", "18 meters"]), answer: "1/2 meter", fr: [[1.6, { ...back }, WIDE]],
        after: { say: "Half a meter for a rifle or steel helmet. 2 meters for a machine gun, 10 for barbed wire, 18 for a truck." } },
    ];
  }

  let now = null;
  return {
    title: "Lensatic Compass", BASE,
    phases: [["Parts", parts], ["Center-hold", hold], ["To the cheek", cheek], ["At night", night]],
    apply: K.apply, tick: K.tick, after: K.after, view: K.view,
    enter(s) { now = s; quiet = !!s.kind; K.mark(s.hl ?? []); },
    labels(s) {
      const l = [];
      if (s.lb) l.push({ text: s.lb, tone: "hot", pos: () => K.partPos(s.hl[0]) });
      if (s.target) l.push({ text: TARGETS[s.target][0], tone: "hot", pos: () => K.targetPos(s.target) });
      return l;
    },
    hud: (s) => (now?.count ? [`Clicks: ${Math.abs(Math.round(s.bez / 3))}${Math.round(s.bez) ? (s.bez < 0 ? " counterclockwise" : " clockwise") : ""}`] : quiet ? [] : [`Facing ${mod(s.hdg)}°`, ...(s.nt > 0.5 ? [`Bezel set to ${mod(-s.bez)}°`] : [])]),
    drag: (s, dx) => (now?.count ? {} : { hdg: s.hdg - dx * (now?.slowDrag ? 26 : 60) }),
    practice,
    notes: ["Method and standards: STP 21-1-SMCT, 28 September 2017 (approved for public release), paraphrased. Setting the bezel by clicks comes from the 2001 Army field manual, because the 2013 edition is not cleared for public release. The compass works the same way."],
    dispose: K.dispose,
  };
}
