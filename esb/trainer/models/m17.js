/**
 * m17.js — M17 / M18 pistol: model, pose function and drill steps.
 * Units cm, muzzle toward -X, left side toward +Z (see kit.js).
 * Order: SIG SAUER P320-M17/M18 operator's manual (commercial, P/N 1302517-01 REV05), paraphrased.
 */
import { Z } from "./kit.js";
import { NOTE_2026 } from "./m4.js";

export function build(k) {
  const { T, M, mk, add, box, box2, lat, cylZ, plate, plate2, sect, many, coil, shp, cut } = k;
  const circle = (r, x = 0, y = 0, n = 28) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 6.2832), y + r * Math.sin((i / n) * 6.2832)]);

  /* ===== grip module (frame) and fire control unit ===== */
  const fr = mk("frame"), mT = M.tan(), mB = M.steel(), hO = M.hole();
  {
    // dust cover: hollow channel for the slide and recoil spring
    sect(fr, mT, [[-1.32, -1.5], [-1.4, -1.7], [-1.4, -2.9], [-1.1, -3.35], [1.1, -3.35], [1.4, -2.9], [1.4, -1.7], [1.32, -1.5], [1.02, -1.5], [1.02, -2.7], [-1.02, -2.7], [-1.02, -1.5]], -6.4, 1.2, 0.08);
    // body above the grip, swept back into the beavertail
    const body = (z0, z1) => {
      const b = new T.Shape();
      b.moveTo(0.8, -1.55);
      b.lineTo(10.6, -1.55);
      b.quadraticCurveTo(11.7, -1.7, 12.0, -2.25);
      b.quadraticCurveTo(10.9, -2.7, 10.5, -3.7);
      b.lineTo(3.9, -3.7);
      b.quadraticCurveTo(2.6, -3.1, 0.8, -3.1);
      b.closePath();
      plate(fr, mT, b, z0, z1, 0.12);
    };
    body(1.02, 1.5);
    body(-1.5, -1.02);
    plate(fr, mT, [[9.9, -1.7], [11.5, -1.95], [11.7, -2.2], [10.6, -2.8], [9.9, -2.9]], -1.1, 1.1, 0.1);
    // accessory rail
    for (const x of [-5.7, -4.4, -3.1, -1.8]) box(fr, mT, x, x + 0.8, -3.75, -3.25, -1.1, 1.1);
    box(fr, mT, -6.2, -0.8, -3.5, -3.2, -0.8, 0.8);
    // trigger guard, squared at the front with an undercut at the grip
    const tg = new T.Shape();
    tg.moveTo(-1.7, -3.1);
    tg.lineTo(5, -3.1);
    tg.lineTo(5.2, -5.4);
    tg.quadraticCurveTo(4.6, -6.6, 2.8, -6.75);
    tg.lineTo(-0.5, -6.7);
    tg.quadraticCurveTo(-1.5, -6.6, -1.6, -5.6);
    tg.closePath();
    const th = new T.Path();
    th.moveTo(-0.95, -3.4);
    th.lineTo(4.1, -3.4);
    th.lineTo(4.25, -5.1);
    th.quadraticCurveTo(3.8, -5.95, 2.6, -6.1);
    th.lineTo(-0.1, -6.05);
    th.quadraticCurveTo(-0.85, -5.95, -0.95, -5.2);
    th.closePath();
    tg.holes.push(th);
    plate(fr, mT, tg, -0.62, 0.62, 0.1);
    // grip: two rounded halves plus straps, open magazine well between them
    const half = (z0, z1) => {
      const g = new T.Shape();
      g.moveTo(4.7, -3.7);
      g.lineTo(9.9, -3.5);
      g.bezierCurveTo(9.9, -5.4, 10.3, -7, 10.9, -8.6);
      g.quadraticCurveTo(11.6, -10.4, 11.95, -12.1);
      g.quadraticCurveTo(11.95, -12.4, 11.6, -12.45);
      g.lineTo(7.5, -12.5);
      g.quadraticCurveTo(7.1, -12.4, 7.0, -12);
      g.bezierCurveTo(6.7, -9.8, 5.6, -8.6, 5.3, -6.6);
      g.quadraticCurveTo(5.1, -5.4, 4.7, -4.9);
      g.closePath();
      return plate(fr, mT, g, z0, z1, 0.38);
    };
    half(0.72, 1.62);
    half(-1.62, -0.72);
    plate(fr, mT, [[4.35, -3.8], [4.9, -3.8], [5.3, -6.4], [7.2, -12.3], [6.7, -12.4], [4.9, -6.6]], -0.95, 0.95, 0.1);
    plate(fr, mT, [[9.9, -3.2], [10.35, -3.6], [10.7, -6.6], [12.3, -12], [12, -12.6], [11.5, -12.3], [10, -6.8]], -0.95, 0.95, 0.12);
    // grip texture
    const it = [];
    for (let r = 0; r < 15; r++)
      for (let q = 0; q < 9; q++) {
        const x = 5.75 + q * 0.46 + r * 0.13 + (r % 2) * 0.23, y = -5.6 - r * 0.42;
        it.push([x, y, 1.61], [x, y, -1.61]);
      }
    many(fr, M.tanDark(), new T.SphereGeometry(0.12, 8, 6).scale(1, 1, 0.5), it);
  }
  const fc = mk("fcu", fr);
  {
    const m = M.bright();
    box2(fc, m, 0.6, 9.8, -2.4, -1.35, 0.72, 0.86);
    box2(fc, m, 1.4, 2.6, -1.5, -1.28, 0.72, 1.0); // slide rails
    box2(fc, m, 7.4, 9.4, -1.5, -1.28, 0.72, 1.0);
    box(fc, m, 0.5, 0.9, -2.3, -1.5, -0.8, 0.8);
    box(fc, M.phos(), 6.2, 7.2, -1.7, -1.2, -0.35, 0.35); // sear
    cylZ(fc, m, 6.8, -2, -0.8, 0.8, 0.16);
  }
  /* controls */
  const td = mk("takedown", fr);
  td.position.set(0.1, -2.05, 0);
  {
    cylZ(td, mB, 0, 0, -1.5, 1.55, 0.36);
    plate(td, mB, [[-0.45, -0.42], [0.5, -0.45], [2.3, -0.34], [2.5, 0], [2.3, 0.3], [0.5, 0.42], [-0.45, 0.4]], 1.5, 1.86, 0.08);
  }
  const sc = mk("catch", fr);
  sc.position.set(6.4, -1.95, 0);
  for (const z of [1.5, -1.8]) plate(sc, mB, [[-2, -0.3], [0.4, -0.3], [0.4, 0.22], [-1.2, 0.3], [-2, 0.12]], z, z + 0.3, 0.06);
  box(sc, mB, -2, -1.6, -0.1, 0.5, -0.9, 0.9);
  const sf = mk("safety", fr);
  sf.position.set(9.9, -2.2, 0);
  for (const z of [1.5, -1.84]) plate(sf, mB, [[-2.5, -0.1], [-2.3, -0.42], [0.2, -0.32], [0.35, 0.1], [0, 0.35], [-0.9, 0.12], [-2.3, 0.2]], z, z + 0.34, 0.07);
  const mr = mk("release", fr);
  cylZ(mr, mB, 5.35, -4.7, -1.75, 1.8, 0.4);
  const tr = mk("trigger", fr);
  tr.position.set(2.1, -3, 0);
  plate(tr, mB, [[-0.4, 0.5], [0.5, 0.5], [0.4, -0.6], [0.05, -1.6], [-0.4, -2.55], [-0.75, -2.4], [-0.45, -1.4], [-0.5, -0.4]], -0.36, 0.36, 0.1);

  /* ===== magazine ===== */
  const mg = mk("mag");
  {
    const m = M.steel(), d = [0.265, -1]; // direction of the magazine well
    const p = (t, w) => [5.7 + d[0] * t + w, -2.2 + d[1] * t];
    plate(mg, m, [p(0.3, 0), p(-0.3, 3.4), p(10.4, 3.5), p(10.4, 0)], -0.88, 0.88, 0.12);
    plate(mg, m, [p(10.3, -0.35), p(10.3, 3.9), p(11.2, 3.9), p(11.2, -0.35)], -1.3, 1.3, 0.2);
    plate(mg, M.tan(), [p(-0.25, 0.35), p(-0.5, 2.6), p(0.3, 2.8), p(0.3, 0.3)], -0.5, 0.5, 0.1); // follower
    for (let t = 3; t < 9.4; t += 1.1) for (const z of [0.87, -0.92]) add(mg, new T.CylinderGeometry(0.13, 0.13, 0.05, 12).rotateX(Math.PI / 2), M.hole(), ...p(t, 2.5), z + 0.025);
  }

  /* ===== slide: hollow, so the inside shows once it is off ===== */
  const sl = mk("slide"), mS = M.tanMetal();
  {
    const U = [[-1.27, -1.3], [-1.27, 1.05], [-0.85, 1.55], [0.85, 1.55], [1.27, 1.05], [1.27, -1.3], [0.97, -1.3], [0.97, 0.85], [-0.97, 0.85], [-0.97, -1.3]];
    // over the ejection port only the left wall and a low right wall remain
    const portL = [[0.55, 1.55], [0.85, 1.55], [1.27, 1.05], [1.27, -1.3], [0.97, -1.3], [0.97, 0.85], [0.55, 0.85]];
    const portR = [[-1.27, -1.3], [-1.27, 0.15], [-0.97, 0.15], [-0.97, -1.3]];
    sect(sl, mS, U, -7.7, 0.8, 0);
    sect(sl, mS, portL, 0.8, 4.3, 0);
    sect(sl, mS, portR, 0.8, 4.3, 0);
    sect(sl, mS, U, 4.3, 9.9, 0);
    // nose with the barrel and guide rod holes
    const nose = shp([[-1.27, -1.3], [-1.27, 1.05], [-0.85, 1.55], [0.85, 1.55], [1.27, 1.05], [1.27, -1.3]].map(([z, y]) => [-z, y]));
    cut(nose, circle(0.74, 0, 0.22));
    cut(nose, circle(0.4, 0, -0.95));
    sect(sl, mS, nose, -8.5, -7.7, 0);
    // breech block with the striker channel
    box(sl, mS, 4.35, 9.7, -0.35, 1, -0.97, 0.97);
    box(sl, M.steel(), 4.3, 4.45, -0.35, 0.95, -0.6, 0.6); // breech face
    box(sl, M.steel(), 9.85, 10.05, -1.2, 1.35, -1.1, 1.1); // rear plate
    box(sl, M.steel(), 4.4, 7.4, 0.15, 0.55, -1.34, -1.2); // extractor
    // serrations, slanted
    const ser = [];
    for (let i = 0; i < 7; i++) ser.push([6.4 + i * 0.48, -0.15, 1.28, 0, -0.2], [6.4 + i * 0.48, -0.15, -1.28, 0, -0.2]);
    for (let i = 0; i < 5; i++) ser.push([-6.7 + i * 0.48, -0.15, 1.28, 0, -0.2], [-6.7 + i * 0.48, -0.15, -1.28, 0, -0.2]);
    many(sl, M.hole(), new T.BoxGeometry(0.2, 1.9, 0.06), ser);
    // sights and optic plate
    plate(sl, M.steel(), [[-8, 1.5], [-7, 1.5], [-7.1, 2.1], [-7.7, 2.15]], -0.2, 0.2, 0.04);
    plate(sl, M.steel(), [[5.6, 1.5], [9.7, 1.5], [9.6, 1.85], [5.8, 1.85]], -0.95, 0.95, 0.06);
    for (const z of [0.22, -0.82]) plate(sl, M.steel(), [[8.2, 1.8], [9.5, 1.8], [9.5, 2.35], [8.7, 2.35]], z, z + 0.6, 0.05);
  }
  const sk = mk("striker", sl);
  lat(sk, M.bright(), [[4.7, 0], [4.7, 0.12], [5.4, 0.12], [5.5, 0.3], [9.2, 0.3], [9.2, 0]], 0.3);
  box(sk, M.bright(), 7.2, 7.8, -0.9, 0.2, -0.22, 0.22);

  /* ===== barrel and recoil spring guide assembly (ride in the slide) ===== */
  const ba = mk("barrel", sl);
  {
    const m = M.steel(), b = M.bright();
    lat(ba, m, [[-8.7, 0.45], [-8.7, 0.62], [-8.5, 0.68], [0.9, 0.68], [0.9, 0.45], [-8.7, 0.45]], 0.2);
    const ch = shp([[-0.92, -0.65], [-0.92, 0.9], [-0.6, 1.42], [0.6, 1.42], [0.92, 0.9], [0.92, -0.65]].map(([z, y]) => [-z, y]));
    cut(ch, circle(0.48, 0, 0.2));
    sect(ba, m, ch, 0.85, 4.2, 0.05);
    plate(ba, m, [[0.9, -0.6], [3.4, -0.6], [3, -1.25], [2.2, -1.5], [1.5, -1.25], [0.9, -1.25]], -0.42, 0.42, 0.06); // locking lug
    plate(ba, b, [[3.4, -0.6], [4.2, -0.4], [4.15, -0.15], [3.4, -0.35]], -0.4, 0.4, 0.02); // feed ramp
    lat(ba, M.hole(), [[-8.66, 0], [-8.66, 0.44]], 0.2);
  }
  const rs = mk("recoil", sl);
  let setR;
  {
    const m = M.phos();
    lat(rs, m, [[-8.45, 0], [-8.45, 0.3], [-7.9, 0.3], [-7.9, 0.2], [0.4, 0.2], [0.4, 0.45], [0.8, 0.45], [0.8, 0]], -0.95);
    const g = new T.Group();
    g.position.set(0.4, -0.95, 0);
    g.rotation.y = Math.PI;
    rs.add(g);
    setR = coil(g, M.bright(), 0.32, 0.055, 24);
  }

  /* ===== state → pose ===== */
  // sl: slide travel; so: slide offset once off the frame; sr: slide roll to show the inside
  const X = 4.6;
  const BASE = { mag: Z, sl: 0, so: Z, sr: 0, td: 0, sc: 0, saf: 1, trg: 0, st: 1, ba: Z, bt: 0, rs: Z, rl: 8.2, mr: 0 };
  function apply(s) {
    mg.position.set(...s.mag);
    sl.position.set(s.sl + s.so[0], s.so[1], s.so[2]);
    sl.rotation.x = s.sr;
    td.rotation.z = -s.td * Math.PI / 2;
    sc.rotation.z = -s.sc * 0.12;
    sf.rotation.z = -s.saf * 0.2 + 0.04;
    tr.rotation.z = s.trg * 0.2;
    mr.position.z = -s.mr * 0.25;
    sk.position.x = s.st * 0.5 - 0.35;
    // the barrel stays with the frame while the slide moves
    const lag = -Math.max(0, s.sl - 0.3);
    ba.position.set(s.ba[0] + lag, s.ba[1] - (s.sl > 0.05 ? 0.12 : 0), s.ba[2]);
    ba.rotation.z = s.bt;
    rs.position.set(s.rs[0] + lag, s.rs[1], s.rs[2]);
    setR(s.rl + (s.sl > 0.3 ? -(s.sl - 0.3) : 0));
  }
  const off = (s) => Math.abs(s.so[0]) + s.so[1] > 2;
  const hud = (s) => [
    `Safety: ${s.saf > 0.5 ? "SAFE (up)" : "FIRE (down)"}`,
    `Slide: ${off(s) ? "removed" : s.sl > 2.5 ? "locked to the rear" : "forward"}`,
    `Striker: ${off(s) ? "-" : s.st > 0.6 ? "cocked" : "released"}`,
  ];

  /* ===== steps ===== */
  const W = [0.45, {}], BK = [0.5, { sl: X, st: 1 }], FWD = [0.22, { sl: 0 }];
  const full = [1.6, -5, 30, 22, 0.35, 0.14], lay = [0.5, 0, 50, 32, 0.12, 0.12];
  const rightV = [2, -1, 24, 15, 2.6, 0.35], left = [3, -2.5, 22, 14, 0.4, 0.14], open = [-12, 5, 34, 20, 0.2, 0.15], ctl = [6, -2.5, 17, 11, 0.45, 0.14], fcS = [3.5, -2.5, 23, 15, 0.35, 0.12];
  const c = (n) => `SIG SAUER M17/M18 operator's manual, section ${n}`;

  const CLR = [
    { t: "Point in a safe direction, safety on SAFE", d: "Point the pistol in a safe direction for the whole event. Push the manual safety up to engage it.", tip: "Finger off the trigger.", hl: ["safety"], lb: "Manual safety", cam: full, fr: [[0.6, {}]], src: c("9.2") },
    { t: "Remove the magazine", d: "Press the magazine catch and take the magazine out of the grip.", hl: ["mag", "release"], lb: "Magazine", cam: [6, -9, 32, 24, 0.4, 0.08], fr: [[0.3, { mr: 1 }], [0.8, { mag: [3.2, -12, 0] }], [0.2, { mr: 0 }], [0.6, { mag: [11, -5, 0] }]], src: c("9.8") },
    { t: "Lock the slide to the rear", d: "Pull the slide all the way back and push up on the slide catch lever until the slide stays open.", hl: ["slide", "catch"], lb: "Slide", cam: [4, -1, 28, 17, 0.45, 0.2], fr: [[0.8, { sl: X, st: 1 }], [0.3, { sc: 1 }]], src: c("9.8") },
    { t: "Check chamber, magazine well, breech face", d: "Look and feel through the ejection port: no ammunition in the chamber, in the magazine well or on the breech face.", hl: ["barrel"], lb: "Chamber", cam: rightV, fr: [[1, {}]], src: c("9.8") },
    { t: "Release the slide", d: "Press the slide catch lever down and let the slide go forward.", hl: ["catch"], lb: "Slide catch lever", cam: left, fr: [[0.3, { sc: 0 }], FWD, W], src: "ESB Guide, W6 (2022 standard)" },
  ];
  const DIS = [
    { t: "Lock the slide to the rear", d: "Pull the slide back and push up on the slide catch lever.", hl: ["slide", "catch"], lb: "Slide", cam: [4, -1, 28, 17, 0.45, 0.2], fr: [[0.7, { sl: X }], [0.3, { sc: 1 }]], src: c("12.1, step 2") },
    { t: "Rotate the takedown lever", d: "Turn the takedown lever clockwise until it stops, so it points down.", tip: "Clockwise as seen from the left side of the pistol.", hl: ["takedown"], lb: "Takedown lever", cam: left, fr: [[0.9, { td: 1 }], W], src: c("12.1, step 3") },
    { t: "Remove the slide", d: "Pull the slide back slightly so the slide catch drops, then guide it forward and off the frame.", tip: "Under spring tension: keep a hand on the recoil spring guide.", hl: ["slide"], lb: "Slide assembly", cam: [-3, 0, 44, 26, 0.35, 0.16], fr: [[0.3, { sl: X + 0.3, sc: 0 }], [0.9, { sl: 0, so: [-12, 0, 0] }], [0.7, { so: [-16.5, 0, 0] }], [0.7, { so: [-15, 7, 0] }]], src: c("12.1, steps 4-5") },
    { t: "Remove the recoil spring and guide", d: "Turn the slide over. Push the guide slightly forward, lift it from the rear and take spring and guide out together.", tip: "It is one captive assembly: do not take it apart.", hl: ["recoil"], lb: "Recoil spring guide", cam: open, fr: [[0.8, { sr: -Math.PI / 2 }], [0.4, { rs: [-0.5, 0, 0], rl: 7.8 }], [0.7, { rs: [-0.5, -2.6, 0], rl: 8.2 }], [0.7, { rs: [0, -2.6, -4.6] }]], src: c("12.1, step 6") },
    { t: "Remove the barrel", d: "Lift the barrel slightly and pull it out toward the rear of the slide.", hl: ["barrel"], lb: "Barrel", cam: open, fr: [[0.5, { bt: 0.12, ba: [0.6, -0.5, 0] }], [0.7, { ba: [2.6, -2.8, 0] }], [0.7, { bt: 0, ba: [0, -2.8, 4.2] }]], src: c("12.1, step 7") },
    { t: "Lay out all parts, return to standing", d: "Magazine, receiver, slide, barrel and recoil spring guide, each on its label. Time stops when you are standing.", tip: "2022 standard: 30 seconds, clear included.", hl: [], cam: lay, fr: [[0.6, {}]], src: "ESB Guide, W6 (2022 standard)" },
  ];
  const ASM = [
    { t: "Install the barrel", d: "Put the barrel into the slide, muzzle first, and let the chamber drop into place.", hl: ["barrel"], lb: "Barrel", cam: open, fr: [[0.6, { bt: 0.12, ba: [2.6, -2.8, 0] }], [0.6, { ba: [0.6, -0.5, 0] }], [0.4, { bt: 0, ba: Z }]], src: c("12.5, step 2") },
    { t: "Install the recoil spring and guide", d: "Seat the front of the guide in the slide, compress it slightly and set the rear against the barrel lug.", tip: "On the M18, turn the guide so its flats are vertical.", hl: ["recoil"], lb: "Recoil spring guide", cam: open, fr: [[0.6, { rs: [-0.5, -2.6, 0] }], [0.6, { rs: [-0.5, 0, 0], rl: 7.8 }], [0.4, { rs: Z, rl: 8.2 }]], src: c("12.5, step 3") },
    { t: "Slide onto the frame rails", d: "Check that the takedown lever is fully clockwise. Guide the slide onto the frame rails from the front.", hl: ["slide", "takedown"], lb: "Slide assembly", cam: [-3, 0, 44, 26, 0.35, 0.16], fr: [[0.7, { sr: 0 }], [0.6, { so: [-16.5, 0, 0] }], [1, { so: Z }]], src: c("12.5, steps 4-5") },
    { t: "Lock the slide to the rear", d: "Pull the slide all the way back and push up on the slide catch lever.", tip: "Engage the catch fully, or the trigger may not work.", hl: ["slide", "catch"], lb: "Slide", cam: [4, -1, 28, 17, 0.45, 0.2], fr: [[0.7, { sl: X, st: 1 }], [0.3, { sc: 1 }]], src: c("12.5, step 6") },
    { t: "Return the takedown lever", d: "Turn the takedown lever counterclockwise until it locks in the horizontal position.", hl: ["takedown"], lb: "Takedown lever", cam: left, fr: [[0.9, { td: 0 }], W], src: c("12.5, step 7") },
    { t: "Release the slide", d: "Press the slide catch lever down to let the slide go fully forward.", tip: "Go straight into the functions check: the clock is still running.", hl: ["catch"], lb: "Slide catch lever", cam: left, fr: [[0.3, { sc: 0 }], FWD, W], src: c("12.5, step 8") },
  ];
  const FC = [
    { t: "Insert an empty magazine", d: "Push the empty magazine in until the magazine catch locks it.", hl: ["mag"], lb: "Magazine", cam: [6, -9, 32, 24, 0.4, 0.08], fr: [[0.6, { mag: [3.2, -12, 0] }], [0.7, { mag: Z }], W], src: c("13.0, step 1") },
    { t: "Rack the slide: it must lock back", d: "Pull the slide all the way back and let it go. The empty magazine must push the slide catch up and hold the slide open.", hl: ["slide", "catch"], lb: "Locks to the rear", cam: [4, -2, 30, 19, 0.45, 0.2], fr: [[0.6, { sl: X + 0.4, st: 1 }], [0.2, { sl: X, sc: 1 }], W], src: c("13.0, step 2") },
    { t: "Press the magazine catch", d: "The magazine must fall free under its own weight.", hl: ["mag", "release"], lb: "Falls free", cam: [6, -9, 32, 24, 0.4, 0.08], fr: [[0.3, { mr: 1 }], [0.5, { mag: [3.2, -12, 0] }], [0.2, { mr: 0 }], [0.6, { mag: [11, -5, 0] }]], src: c("13.0, step 3") },
    { t: "Release the slide", d: "Send the slide forward. It must go fully into battery.", hl: ["catch"], lb: "Slide catch lever", cam: left, fr: [[0.3, { sc: 0 }], FWD, W], src: c("13.0, step 4") },
    { t: "SAFE: press the trigger", d: "Push the manual safety up. Press the trigger: the striker must not be released.", hl: ["trigger", "safety"], lb: "Must not release", cam: ctl, x: true, fr: [[0.3, { saf: 1 }], W, [0.4, { trg: 0.2 }], W, [0.3, { trg: 0 }]], src: c("13.0, steps 5-6") },
    { t: "FIRE: press and hold the trigger", d: "Push the safety down. Press the trigger and hold it: the striker is released with an audible click.", hl: ["striker", "trigger", "safety"], lb: "Click", cam: fcS, x: true, fr: [[0.5, { saf: 0 }], W, [0.5, { trg: 1 }], [0.1, { st: 0 }], W], src: c("13.0, steps 7-8") },
    { t: "Hold the trigger, rack the slide", d: "Keep the trigger back while you pull the slide all the way back and let it go.", hl: ["trigger", "striker"], lb: "Trigger held back", cam: fcS, x: true, fr: [BK, FWD, W], src: c("13.0, step 9") },
    { t: "Release the trigger: light click", d: "Let the trigger forward slowly. You must hear a light click as it resets.", hl: ["trigger"], lb: "Light click", cam: ctl, x: true, fr: [[1.3, { trg: 0 }], W], src: c("13.0, step 10") },
    { t: "Press the trigger again: loud click", d: "The striker must be released again with a loud click.", hl: ["striker", "trigger"], lb: "Loud click", cam: fcS, x: true, fr: [[0.5, { trg: 1 }], [0.1, { st: 0 }], W, [0.5, { trg: 0 }]], src: c("13.0, step 11") },
    { t: "Safety on SAFE, pistol down", d: "Rack the slide once to cock the striker, push the safety up, put the pistol on the surface and stand up.", tip: "2022 standard: 45 seconds, assembly included.", hl: ["safety"], lb: "Manual safety", cam: full, fr: [BK, FWD, [0.4, { saf: 1 }], W], src: "Trainer reset, not a graded functions check step" },
  ];

  return {
    title: "M17 / M18 Pistol",
    BASE, apply, hud, full, lay,
    phases: () => [["Clear", CLR], ["Disassemble", DIS], ["Assemble", ASM], ["Functions check", FC]],
    shell: ["frame", "slide"],
    noTint: ["frame"],
    spread: off,
    limits: [30, 45],
    standard: "2022 standard.",
    notes: [
      'Order from the public <a href="https://www.sigsauer.com/media/sigsauer/resources/OPERATOR_MANUAL_M17_M18_COMMERCIAL_1302517-01_REV05_WEB_FILE.pdf" rel="noopener">SIG SAUER commercial M17/M18 operator\'s manual</a> (sections 12.1, 12.5 and 13.0), paraphrased. The M9 has a different sequence.',
      NOTE_2026,
    ],
  };
}
