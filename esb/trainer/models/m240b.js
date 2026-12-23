/**
 * m240b.js — M240B machine gun: model, pose function and drill steps.
 * Units cm, muzzle toward -X, left side toward +Z (see kit.js).
 * Order: FM 3-22.68 (Jan 2003, approved for public release), chapter 3, paraphrased.
 */
import { Z } from "./kit.js";
import { NOTE_2026 } from "./m4.js";

export function build(k) {
  const { T, P, M, mk, add, box, box2, lat, cylZ, cylY, plate, plate2, sect, arc, bar, many, rail, rivets, coil, shp, cut } = k;

  /* ===== receiver ===== */
  const rc = mk("receiver"), mR = M.steel(), mA = M.alu(), mP = M.poly(), hO = M.hole();
  const side = shp([[0, 2], [44, 2], [44, -5.6], [43, -6.4], [6, -6.4], [2, -5.9], [0, -5]]);
  plate2(rc, mR, side, 2.5, 2.85, 0.06);
  box2(rc, mR, 1, 43, -1.35, -0.75, 2.8, 3.02); // pressed ribs that carry the bolt rails
  box2(rc, mR, 20, 43, 0.9, 1.3, 2.8, 2.98);
  box2(rc, mA, 5, 42, -0.5, -0.15, 1.6, 2.5); // inner rails
  rivets(rc, M.phos(), [[2, 1.1], [2, -2.6], [2, -4.6], [6, -3.4], [19.5, -3.4], [24, 0.1], [30, 0.1], [36, 0.1], [41.5, 0.1], [41.5, -2.6], [41.5, -4.8], [38, -5.4], [20, -5.6]], 2.86);
  sect(rc, mR, cut(shp([[-2.5, 1.9], [2.5, 1.9], [2.5, -6], [-2.5, -6]]), Array.from({ length: 28 }, (_, i) => [1.75 * Math.cos((i / 28) * 6.2832), 1.75 * Math.sin((i / 28) * 6.2832)])), 0, 3.2);
  box(rc, mR, 3, 8, -6.4, -6.0, -2.5, 2.5);
  box(rc, mR, 18.6, 21, -6.4, -6.0, -2.5, 2.5);
  box(rc, mR, 37.5, 44, -6.4, -6.0, -2.5, 2.5);
  box(rc, mR, 33.5, 44, 1.7, 2.1, -2.5, 2.5);
  for (const z of [2.86, -3.2]) box(rc, mR, 42.6, 43.4, -5.6, 1.6, z, z + 0.34); // buttstock grooves
  // hinge lugs for the cover, lug for the trigger pin
  for (const z of [1.7, -2.4]) plate(rc, mR, [[2, 1.8], [4.6, 1.8], [4, 3.2], [2.6, 3.2]], z, z + 0.7, 0.05);
  plate2(rc, mR, [[35.2, -6.3], [38, -6.3], [37.4, -7.6], [35.8, -7.6]], 1.55, 2.1, 0.05);
  // cocking handle track (right)
  box(rc, hO, 5.5, 27, -2.7, -2.1, -2.92, -2.84);
  for (const y of [-3.15, -1.95]) box(rc, mR, 4.5, 28, y, y + 0.3, -3.1, -2.84);
  // rear sight
  box(rc, mA, 35, 42.5, 2.1, 2.75, -1.15, 1.15);
  cylZ(rc, mR, 36, 3.1, -1.5, 1.5, 0.42);
  plate(rc, mR, cut(shp([[35.8, 3], [36.4, 3], [36.4, 8.2], [35.8, 8.2]]), [[35.95, 3.6], [36.25, 3.6], [36.25, 7.6], [35.95, 7.6]]), -1.1, 1.1, 0.04);
  box(rc, mR, 35.6, 36.6, 5, 5.8, -1.35, 1.35);
  cylZ(rc, mR, 36.1, 5.4, 1.3, 2.0, 0.5, 12);
  // gas cylinder and barrel support
  lat(rc, mR, [[2, 1.5], [-1.5, 1.5], [-1.8, 1.2], [-29, 1.2], [-29, 1.45], [-32, 1.45], [-32, 1], [2, 1]], -4);
  // handguard with accessory rails
  sect(rc, mP, [[-2.9, -1.5], [-3.3, -2], [-3.3, -6.6], [-2.4, -7.5], [2.4, -7.5], [3.3, -6.6], [3.3, -2], [2.9, -1.5], [2.3, -1.5], [2.7, -2.2], [2.7, -6.3], [2.1, -6.9], [-2.1, -6.9], [-2.7, -6.3], [-2.7, -2.2], [-2.3, -1.5]], -26.5, -0.6, 0.12);
  many(rc, hO, new T.BoxGeometry(2.6, 0.7, 0.1), [-22, -17.5, -13, -8.5, -4].flatMap((x) => [[x, -2.7, 3.3], [x, -2.7, -3.3]]));
  {
    const it = [], bt = [];
    for (let x = -24.6; x < -2; x += 1) {
      it.push([x, -4.6, 3.62], [x, -4.6, -3.62]);
      bt.push([x, -7.82, 0]);
    }
    box2(rc, mA, -25, -2, -5.4, -3.8, 3.28, 3.5);
    box(rc, mA, -25, -2, -7.72, -7.45, -0.85, 0.85);
    many(rc, mA, new T.BoxGeometry(0.52, 2.1, 0.32), it);
    many(rc, mA, new T.BoxGeometry(0.52, 0.32, 2.1), bt);
  }
  // barrel locking latch (left)
  const la = mk("latch");
  la.position.set(2.4, 0.2, 2.86);
  plate(la, M.phos(), [[-1.5, -0.55], [1.3, -0.55], [1.3, 0.55], [-0.6, 0.75], [-1.5, 0.4]], 0, 0.75, 0.1);
  // ejection port cover (underneath)
  const ep = mk("port");
  ep.position.set(0, -6.3, -2.2);
  box(ep, M.phos(), 8.2, 18.4, -0.18, 0, 0, 4.4);

  /* ===== bipod ===== */
  const bi = mk("bipod"), mB = M.steel();
  lat(bi, mB, [[-29.4, 1.5], [-29.4, 2], [-31.6, 2], [-31.6, 1.5]], -4);
  box(bi, mB, -31.4, -29.6, -7, -5.4, -1.6, 1.6);
  for (const s of [1, -1]) {
    bar(bi, mB, [-30.5, -6.4, 1.2 * s], [-32.6, -18, 6.2 * s], 0.85);
    bar(bi, M.phos(), [-32.4, -17, 5.8 * s], [-34.2, -26.6, 9.9 * s], 0.58);
    bar(bi, mB, [-32.45, -17.2, 5.85 * s], [-32.75, -18.8, 6.55 * s], 1.02);
    const f = add(bi, new T.BoxGeometry(4.2, 0.6, 3), mB, -34.4, -27, 10.1 * s);
    f.rotation.x = 0.12 * s;
  }

  /* ===== cocking handle (stays with the receiver) ===== */
  const ch = mk("handle");
  {
    const m = M.steel();
    box(ch, m, 5.8, 10.2, -2.85, -1.95, -3.35, -2.9);
    plate(ch, m, [[5.9, -2.9], [7.5, -2.9], [7.5, -1.9], [5.9, -1.9]], -4.3, -3.2, 0.1);
    bar(ch, m, [6.7, -2.4, -4], [6.5, -3.2, -7.6], 0.42, 0.55);
    add(ch, new T.SphereGeometry(0.62, 16, 12), m, 6.5, -3.2, -7.6);
  }

  /* ===== barrel assembly ===== */
  const ba = mk("barrel"), mBa = M.steel();
  lat(ba, mBa, [[3, 0.55], [3, 1.45], [-1, 1.45], [-1, 1.7], [-3.6, 1.7], [-3.6, 1.4], [-9, 1.3], [-33, 1.12], [-39.5, 1.0], [-55, 0.88], [-55, 0.4], [3, 0.4]]);
  for (let i = 0; i < 4; i++) lat(ba, mBa, [[0.3 + i * 0.6, 1.45], [0.45 + i * 0.6, 1.66], [0.6 + i * 0.6, 1.45]]); // locking threads
  lat(ba, mBa, [[-54.6, 0.9], [-54.8, 1.25], [-57, 1.35], [-62, 1.35], [-62, 0.75], [-55, 0.5]]);
  many(ba, M.hole(), new T.BoxGeometry(3.4, 0.12, 0.42), Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * 2 * Math.PI + 0.3;
    return [-59.4, Math.cos(a) * 1.33, Math.sin(a) * 1.33, a];
  }));
  // gas hole bushing, front sight
  lat(ba, mBa, [[-33.2, 1.12], [-33.2, 1.75], [-37.2, 1.75], [-37.2, 1]]);
  plate(ba, mBa, [[-33.4, -1], [-37, -1], [-37, -3.4], [-33.4, -3.4]], -0.8, 0.8, 0.12);
  lat(ba, mBa, [[-33, 0.75], [-33, 1.3], [-37.4, 1.3], [-37.4, 0.75], [-33, 0.75]], -4);
  lat(ba, mBa, [[-45, 1.0], [-45, 1.5], [-48.6, 1.5], [-48.6, 0.95]]);
  plate(ba, mBa, [[-45.2, 1.2], [-48.4, 1.2], [-47.8, 3], [-45.8, 3]], -0.5, 0.5, 0.08);
  plate2(ba, mBa, [[-45.4, 2.8], [-48, 2.8], [-47.4, 6], [-46, 6]], 0.62, 0.85, 0.04);
  box(ba, mBa, -48, -45.4, 2.6, 3, -0.85, 0.85);
  box(ba, mBa, -46.9, -46.6, 3, 5.4, -0.1, 0.1);
  // gas regulator plug and collar
  const pl = mk("plug", ba);
  lat(pl, M.bright(), [[-32.4, 0.35], [-32.4, 0.7], [-38.4, 0.7], [-38.4, 0.55], [-39.8, 0.55], [-39.8, 0]], -4);
  box(pl, M.bright(), -39.6, -38.6, -4.2, -3.8, -0.75, 0.75);
  const co = mk("collar", ba);
  lat(co, M.phos(), [[-37.5, 0.72], [-37.5, 1.35], [-39.2, 1.35], [-39.2, 0.72], [-37.5, 0.72]], -4, 0, 10);
  // heat shield
  const hs = mk("shield", ba);
  {
    const m = M.poly();
    arc(hs, m, 12, 168, 1.95, 2.2, -31.5, -5.2);
    arc(hs, m, 12, 168, 1.6, 2.3, -31.9, -31.2);
    arc(hs, m, 12, 168, 1.6, 2.3, -5.5, -4.8);
    const it = [];
    for (const a of [38, 74, 106, 142]) for (let x = -29.4; x < -6; x += 2.9) it.push([x, Math.sin(a * 0.01745) * 2.18, -Math.cos(a * 0.01745) * 2.18, -(a - 90) * 0.01745]);
    many(hs, M.hole(), new T.BoxGeometry(1.7, 0.1, 0.66), it);
    box2(hs, M.steel(), -34.6, -31.4, 0.1, 0.8, 1.72, 1.9);
  }
  // carrying handle: turns around the barrel axis
  const hd = mk("carry", ba);
  {
    const m = M.steel();
    lat(hd, m, [[-1.2, 1.7], [-1.2, 2.1], [-3.4, 2.1], [-3.4, 1.7]]);
    plate(hd, m, [[-1.4, 1.9], [-3.2, 1.9], [-3.6, 5.6], [-2.2, 6.6], [-1.6, 6]], -0.45, 0.45, 0.08);
    bar(hd, M.poly(), [-2.6, 6.1, 0], [-13.4, 6.7, 0], 1.0, 1.1);
    for (let x = -12.4; x < -4; x += 1.2) lat(hd, M.poly(), [[x, 1.1], [x + 0.2, 1.2], [x + 0.4, 1.1]], 6.1 + (-2.6 - x) * 0.055);
  }

  /* ===== feed tray and cover ===== */
  const HX = 3.3, HY = 2.55;
  const tyP = mk("tray"), mT = M.phos();
  {
    const g = tyP;
    plate(g, mT, [[-0.6, -0.42], [17.4, -0.42], [17.4, -0.14], [-0.6, -0.14]], -2.8, 2.8, 0.03);
    plate(g, mT, [[3, -0.42], [15.8, -0.42], [15.8, -0.14], [3, -0.14]], 2.6, 5.6, 0.03);
    box(g, mT, 3, 15.8, -0.75, -0.2, 5.5, 5.7);
    box(g, M.hole(), 4, 13.6, -0.45, -0.1, -0.5, 0.5);
    for (const x of [5.2, 8.2, 11.2]) box(g, mT, x, x + 0.35, -0.16, 0.12, 0.7, 5.3);
    plate(g, mT, [[4, -0.2], [12.4, -0.2], [12.4, 0.35], [4, 0.35]], -2.6, -2.2, 0.03); // cartridge stop
    cylZ(g, mT, 0, 0, -1.6, 1.6, 0.34);
  }
  const cv = mk("cover"), mC = M.alu();
  {
    const g = cv;
    plate(g, mC, [[-1.2, 0.25], [0.4, -0.1], [29.6, -0.1], [30.2, 0.5], [29.8, 1.5], [28.4, 2.3], [2, 2.5], [-0.4, 1.9], [-1.3, 1]], -2.75, 2.75, 0.22);
    box2(g, mC, 1.5, 28, -0.35, 0.8, 2.6, 2.95);
    rail(g, mC, 1.8, 27.6, 2.45);
    box2(g, M.steel(), 26.6, 29.4, 0.2, 1.4, 2.85, 3.35); // cover latches
    // feed mechanism underneath
    box(g, M.phos(), 4, 12.6, -0.5, -0.05, -2, 2);
    for (const z of [-1.6, -0.2, 1.2]) plate(g, M.bright(), [[5, -0.45], [11.8, -0.45], [11.4, -0.95], [5.4, -0.95]], z, z + 0.5, 0.04);
    bar(g, M.bright(), [13, -0.4, 1.4], [27, -0.4, -1.2], 0.35);
    for (const z of [2.42, -2.42]) add(g, new T.TorusGeometry(0.42, 0.16, 8, 20), mC, 0, 0, z);
  }
  const pinC = mk("cpin");
  cylZ(pinC, M.bright(), HX, HY, -2.75, 2.75, 0.24);
  cylZ(pinC, M.bright(), HX, HY, -3.0, -2.7, 0.42);

  /* ===== bolt and operating rod ===== */
  const bo = mk("bolt");
  {
    const m = M.phos(), b = M.bright();
    // operating rod: piston, rod, body with the spring well
    lat(bo, b, [[-28.4, 0], [-28.4, 0.88], [-25.6, 0.88], [-25.4, 0.6], [4, 0.6], [4, 0.9]], -4);
    for (const x of [-27.8, -27.1, -26.4]) lat(bo, M.hole(), [[x, 0.89], [x + 0.2, 0.89]], -4);
    plate(bo, m, [[3.4, -5.1], [24, -5.1], [24.4, -4.6], [24.4, -3], [18, -3], [17, -2.4], [14.4, -2.4], [13.6, -3], [3.4, -3]], -1.25, 1.25, 0.14);
    lat(bo, M.hole(), [[24.6, 0], [24.6, 0.85]], -4);
    for (const x of [18.2, 20.6]) box(bo, M.hole(), x, x + 0.9, -5.2, -4.9, -0.7, 0.7); // sear notches
    // link
    plate(bo, b, [[14.6, -3], [16.8, -3], [15.4, 0.3], [13.4, 0.3]], -0.62, 0.62, 0.1);
    // bolt body
    lat(bo, b, [[3.3, 0.35], [3.3, 1.0], [3.7, 1.12], [6.6, 1.12]]);
    plate(bo, b, [[6, -1.05], [14, -1.05], [15.2, -0.3], [15.2, 0.8], [14.2, 1.15], [6, 1.15]], -1.35, 1.35, 0.12);
    box2(bo, b, 6.4, 14, -0.12, 0.42, 1.3, 1.62); // guide lugs
    box(bo, m, 3.2, 8.6, 0.75, 1.15, -0.36, 0.36); // extractor
    cylY(bo, b, 13.2, 0, 1.1, 1.85, 0.5); // feed roller
    lat(bo, M.hole(), [[3.28, 0], [3.28, 0.34]]);
  }

  /* ===== driving spring rod ===== */
  const sr = mk("spring");
  let setSpring;
  {
    lat(sr, M.bright(), [[8.5, 0], [8.5, 0.34], [41, 0.34], [41, 0]], -4);
    plate(sr, M.phos(), [[40.4, -5.2], [42.4, -5.2], [42.8, -4.6], [42.8, -2.9], [40.4, -2.9]], -1.25, 1.25, 0.14);
    cylY(sr, M.phos(), 41.6, 0, -5.9, -5.1, 0.42); // retaining stud
    const g = new T.Group();
    g.position.set(40.4, -4, 0);
    g.rotation.y = Math.PI;
    sr.add(g);
    setSpring = coil(g, M.bright(), 0.66, 0.11, 40);
  }

  /* ===== trigger housing (hooks at the front notch, pinned at the rear) ===== */
  const TX = 20.6, TY = -6.4, tg = mk("trigger");
  {
    const g = new T.Group(), m = M.steel(), p = M.poly();
    tg.add(g);
    g.position.set(-TX, -TY, 0);
    plate(g, m, [[20.2, -6.45], [37.8, -6.45], [37.8, -8.4], [36.4, -9], [31, -8.4], [22, -8], [20.2, -7.3]], -1.4, 1.4, 0.14);
    box(g, m, 19.6, 20.6, -6.8, -6.2, -0.9, 0.9);
    plate(g, m, cut(shp([[23.6, -7.9], [33.4, -7.9], [32.4, -11.9], [30.8, -12.6], [25.4, -12.4], [24, -11.2]]), [[24.3, -8.3], [32.6, -8.3], [31.9, -11.6], [30.6, -12.1], [25.7, -11.9], [24.6, -10.9]]), -0.6, 0.6, 0.06);
    plate(g, p, [[32.6, -8.2], [37.8, -8.2], [38.4, -9.4], [38, -10.4], [41.6, -17.6], [41.2, -18.6], [37.2, -19.2], [36.2, -17.8], [35, -13.6], [33.2, -11]], -1.55, 1.55, 0.42);
    many(g, M.hole(), new T.BoxGeometry(2.6, 0.12, 0.1), Array.from({ length: 6 }, (_, i) => [37.4 + i * 0.38, -13 - i * 0.8, 1.56, 0, -0.1]));
    cylZ(g, M.hole(), 36.6, -7.1, -1.46, 1.46, 0.34);
  }
  const tr = mk("lever", tg);
  tr.position.set(28.6 - TX, -8.1 - TY, 0);
  plate(tr, M.phos(), [[-0.7, 0.3], [0.7, 0.3], [0.5, -1], [0.2, -2.2], [-0.5, -3.3], [-0.9, -3.2], [-0.35, -2], [-0.45, -0.8]], -0.42, 0.42, 0.08);
  const sf = mk("safety", tg);
  sf.position.set(33.6 - TX, -7.5 - TY, 0);
  cylZ(sf, M.phos(), 0, 0, -1.7, 1.7, 0.45);
  cylZ(sf, M.red(), 0, 0, 1.5, 1.68, 0.47);
  const pinT = mk("tpin");
  cylZ(pinT, M.bright(), 36.6, -7.1, -2.3, 2.3, 0.26);
  cylZ(pinT, M.bright(), 36.6, -7.1, -2.55, -2.25, 0.44);

  /* ===== buttstock and buffer ===== */
  const st = mk("stock");
  {
    const m = M.steel(), p = M.poly();
    plate(st, m, [[43.6, 1.9], [45.4, 1.9], [45.4, -6], [43.6, -6]], -2.9, 2.9, 0.1);
    lat(st, m, [[43.4, 0], [43.4, 1.05], [45.4, 1.05], [45.4, 1.7], [50, 1.7]], -2);
    plate(st, p, cut(shp([[45.3, 1.6], [62, 1.2], [66.5, 2], [66.5, -10.4], [64.6, -10.6], [58, -8.2], [52, -5.8], [45.3, -5.8]]), [[57.5, -5.4], [63.4, -5.4], [63.4, -8.2], [61.6, -7.8]]), -1.9, 1.9, 0.5);
    plate(st, m, [[66.2, 1.9], [67, 1.9], [67, -10.3], [66.2, -10.3]], -1.8, 1.8, 0.1);
    plate(st, M.phos(), [[45.4, -5.7], [48.6, -5.7], [48.2, -6.5], [45.4, -6.5]], -0.8, 0.8, 0.08); // back plate latch
  }

  /* ===== state → pose ===== */
  const RIGHT = -1.25; // carrying handle folded to the right side
  const BASE = { ch: 0, bo: 0, bp: Z, sl: 29, saf: 1, trg: 0, cov: 0, cp: Z, tray: 0, tp: Z, cpin: Z, tpin: Z, tg: Z, tgr: 0, st: Z, sp: Z, ba: Z, hd: RIGHT, la: 0, hs: Z, co: Z, cor: 0, pl: Z, ep: 0 };
  function apply(s) {
    ch.position.x = s.ch;
    bo.position.set(s.bo + s.bp[0], s.bp[1], s.bp[2]);
    setSpring(s.sl + 3);
    sr.position.set(...s.sp);
    sf.position.z = -0.35 + 0.7 * s.saf;
    tr.rotation.z = s.trg * 0.24;
    cv.position.set(HX + s.cp[0], HY + s.cp[1], s.cp[2]);
    cv.rotation.z = s.cov;
    tyP.position.set(HX + s.tp[0], HY + s.tp[1], s.tp[2]);
    tyP.rotation.z = s.tray;
    pinC.position.set(...s.cpin);
    pinT.position.set(...s.tpin);
    tg.position.set(TX + s.tg[0], TY + s.tg[1], s.tg[2]);
    tg.rotation.z = s.tgr;
    st.position.set(...s.st);
    ba.position.set(...s.ba);
    hd.rotation.x = s.hd;
    la.position.z = 2.86 - s.la * 0.45;
    hs.position.set(...s.hs);
    co.position.set(...s.co);
    co.rotation.x = 0;
    pl.position.set(...s.pl);
    ep.rotation.x = s.ep * 1.9;
  }
  const hud = (s) => [
    `Safety: ${s.saf > 0.5 ? "FIRE (F)" : "SAFE (S)"}`,
    `Bolt: ${Math.abs(s.bp[0]) + s.bp[1] > 1 ? "removed" : s.bo > 7 ? "locked to the rear" : "forward"}`,
    `Cover: ${s.cp[1] > 1 ? "removed" : s.cov > 0.3 ? "open" : "closed"}`,
  ];

  /* ===== steps ===== */
  const X = 14;
  const REAR = [0.9, { ch: X, bo: X, sl: 29 - X, ep: 1 }], FWDH = [0.6, { ch: 0 }], W = [0.45, {}];
  const EASE = [[0.4, { trg: 1 }], [1.3, { ch: 0, bo: 0, sl: 29 }], [0.4, { trg: 0 }]];
  const full = [3, -9, 142, 52, 0.3, 0.14], lay = [3, 4, 156, 78, 0.12, 0.1];
  const right = [16, -3, 58, 30, 2.6, 0.22], top = [14, 3, 52, 34, 0.55, 0.5], trig = [30, -9, 40, 24, 0.4, 0.05];
  const trigR = [30, -9, 40, 24, 2.75, 0.05], IN = ["receiver", "cover", "tray"];
  const c = (n) => `FM 3-22.68, para ${n}`;

  const CLR = [
    { t: "Point in a safe direction, safety on FIRE", d: "Gun on the bipod, muzzle in a safe direction. Push the safety to the left so the F shows. The bolt cannot be pulled back on SAFE.", tip: "Always treat the weapon as loaded.", hl: ["safety"], lb: "Safety", cam: full, fr: [[0.6, {}]], src: c("3-6a") },
    { t: "Pull the bolt to the rear", d: "Right hand, palm up: pull the cocking handle all the way back until the bolt locks to the rear.", tip: "Palm up is graded.", hl: ["handle", "bolt"], lb: "Cocking handle", cam: right, x: true, fr: [REAR, W], src: c("3-6b") },
    { t: "Return the cocking handle forward", d: "Push the cocking handle forward until it locks. The bolt stays to the rear.", tip: "Do this by hand every time you pull the bolt back.", hl: ["handle"], lb: "Cocking handle", cam: right, x: true, fr: [FWDH, W], src: c("3-6c") },
    { t: "Place the safety on SAFE", d: "Push the safety to the right so the S shows. It only engages with the bolt to the rear.", hl: ["safety"], lb: "Safety: S", cam: trigR, fr: [[0.5, { saf: 0 }], W], src: c("3-6d") },
    { t: "Raise the cover, check the feed pawls", d: "Press the cover latches and raise the cover. Point 1 of the four-point check: the feed pawl assembly under the cover.", hl: ["cover"], lb: "Cover assembly", cam: [15, 9, 66, 46, 0.45, 0.3], fr: [[1.1, { cov: 1.3 }], W], src: c("3-6e(1)") },
    { t: "Check the feed tray", d: "Point 2: look for brass, links or ammunition on the feed tray.", hl: ["tray"], lb: "Feed tray", cam: top, fr: [[0.8, {}]], src: c("3-6e(2)") },
    { t: "Lift the tray, check chamber and bolt face", d: "Point 3: lift the feed tray and look into the chamber. Point 4: check the space between the bolt face and the chamber, and under the bolt and operating rod.", tip: "Four points on the M240B. The fifth, the magazine well, belongs to the M249.", hl: ["tray", "bolt"], lb: "Chamber", cam: top, fr: [[0.9, { tray: 0.95 }], [0.8, {}]], src: c("3-6e(3)-(4)") },
    { t: "Close the tray and cover, safety on FIRE", d: "Lower the feed tray, close the cover until it latches, and push the safety back to F.", hl: ["cover", "safety"], lb: "Cover assembly", cam: [18, 0, 66, 40, 0.4, 0.2], fr: [[0.7, { tray: 0 }], [0.9, { cov: 0 }], [0.4, { saf: 1 }], W], src: c("3-6f") },
    { t: "Ease the bolt forward", d: "Pull the cocking handle back and hold it. Pull the trigger and ride the bolt forward under control. Close the ejection port cover.", tip: "The bolt must be forward before you disassemble.", hl: ["handle", "lever"], lb: "Cocking handle", cam: right, x: true, fr: [[0.7, { ch: X }], ...EASE, [0.4, { ep: 0 }]], src: c("3-6f") },
  ];
  const DIS = [
    { t: "Remove the buttstock and buffer", d: "Press the back plate latch under the buttstock, where it meets the receiver, and slide the buttstock straight up.", hl: ["stock"], lb: "Buttstock and buffer", cam: [42, 2, 78, 44, 0.45, 0.15], fr: [[1.2, { st: [0, 14, 0] }], [0.7, { st: [9, 17, 0] }]], src: c("3-7a") },
    { t: "Remove the driving spring rod", d: "Push the rod assembly forward and up to free its retaining stud, then pull it out of the rear.", tip: "Under tension: hold it firmly and keep your face away from the rear of the receiver.", hl: ["spring"], lb: "Driving spring rod", cam: [40, 5, 100, 52, 0.4, 0.2], x: IN, fr: [[0.5, { sp: [-0.9, 0.9, 0], sl: 28.1 }], [1.3, { sp: [38, 0.9, 0], sl: 31 }], [0.4, { sp: [38, 4, 9] }], [0.6, { sp: [38, 24, 9] }], [0.8, { sp: [-6, 27, 0] }]], src: c("3-7b") },
    { t: "Remove the bolt and operating rod", d: "Pull the cocking handle back to start the group moving, push the bolt face rearward with a finger, then pull bolt and operating rod out of the rear. Return the cocking handle forward.", tip: "With the buttstock off, never pull the cocking handle before the driving spring is out. You may need to pull the trigger to lower the sear.", hl: ["bolt"], lb: "Bolt and operating rod", cam: [36, 4, 130, 60, 0.4, 0.18], x: IN, fr: [[0.7, { ch: X, bp: [X, 0, 0] }], [0.4, { ch: 0 }], [1.4, { bp: [76, 0, 0] }], [0.4, { bp: [76, 3, 9] }], [0.7, { bp: [76, 36, 9] }], [0.9, { bp: [30, 37, 0] }]], src: c("3-7c") },
    { t: "Remove the trigger housing", d: "Press out the spring pin, right to left. Swing the rear of the housing down, free its front notch from the receiver and take it off.", hl: ["trigger", "tpin"], lb: "Trigger housing", cam: [32, -12, 62, 42, 0.45, 0.08], fr: [[0.8, { tpin: [0, 0, 6] }], [0.6, { tpin: [-4, -6, 6] }], [0.7, { tgr: -0.45 }], [0.6, { tg: [-1.5, -3, 0] }], [0.8, { tg: [13, -9, 0], tgr: 0, tpin: [4, -16, 0] }]], src: c("3-7d") },
    { t: "Remove the cover assembly", d: "With the cover closed, press out its spring pin, right to left. Press the cover latches and lift the cover off.", hl: ["cover", "cpin"], lb: "Cover assembly", cam: [12, 6, 72, 44, 0.4, 0.25], fr: [[0.8, { cpin: [0, 0, 7] }], [0.6, { cpin: [-9, 6, 4] }], [1, { cp: [1, 13, 0] }]], src: c("3-7e") },
    { t: "Remove the feed tray", d: "Lift the feed tray out of the receiver.", hl: ["tray"], lb: "Feed tray", cam: [4, 7, 72, 42, 0.4, 0.3], fr: [[0.7, { tp: [0, 6, 0] }], [0.7, { tp: [-25, 13, 0] }]], src: c("3-7e") },
    { t: "Remove the barrel", d: "Carrying handle to the right. Press and hold the barrel locking latch on the left of the receiver, rotate the handle upright, then push the barrel forward and lift it off.", tip: "Do not pull up on the barrel release while you rotate the handle.", hl: ["barrel", "latch"], lb: "Barrel assembly", cam: [-14, 6, 118, 60, 0.35, 0.18], fr: [[0.4, { la: 1 }], [0.9, { hd: 0 }], [0.9, { ba: [-9, 0, 0] }], [0.9, { ba: [-13, 28, 0], la: 0 }]], src: c("3-7f") },
    { t: "Remove the gas collar and regulator plug", d: "Hold the barrel at the gas system. Turn the gas collar clockwise until it releases, take it off, then slide the regulator plug out from front to rear.", hl: ["collar", "plug"], lb: "Gas collar", cam: [-48, 24, 44, 24, 0.5, 0.05], fr: [[0.7, { co: [-1, 0, 0] }], [0.6, { co: [-6, -3, 0] }], [0.9, { pl: [9, 0, 0] }], [0.5, { pl: [9, -4, 0] }]], src: c("3-7g") },
    { t: "Remove the heat shield", d: "Lift the rear of the heat shield off the barrel, then work the front tabs out of the gas hole bushing.", hl: ["shield"], lb: "Heat shield", cam: [-36, 32, 70, 32, 0.4, 0.2], fr: [[1, { hs: [0, 7, 0] }]], src: c("3-7g") },
    { t: "Lay out all groups, return to standing", d: "Check: buttstock, driving spring rod, bolt and operating rod, trigger housing, cover, feed tray, barrel and receiver. Put each one on its label.", tip: "2022 standard: 3:00, clear included.", hl: [], cam: lay, fr: [[0.6, {}]], src: "ESB Guide, W3 (2022 standard)" },
  ];
  const ASM = [
    { t: "Assemble the barrel", d: "Regulator plug into the bushing on setting 1, gas collar over the front and turned counterclockwise to the stop, then hook the heat shield tabs in and snap it down.", hl: ["shield", "collar", "plug"], lb: "Barrel assembly", cam: [-42, 27, 76, 38, 0.45, 0.12], fr: [[0.5, { pl: [9, 0, 0] }], [0.7, { pl: Z }], [0.5, { co: [-6, 0, 0] }], [0.6, { co: Z }], [0.8, { hs: Z }]], src: c("3-10a") },
    { t: "Install the barrel", d: "Handle upright, regulator down. Set the barrel on the gas cylinder support, pull it fully into the receiver and turn the handle all the way right, counting the clicks.", tip: "2 to 7 clicks: headspace is correct. Outside that range, turn the weapon in to the armorer.", hl: ["barrel"], lb: "Barrel: count the clicks", cam: [-14, 6, 118, 60, 0.35, 0.18], fr: [[0.9, { ba: [-9, 0, 0], la: 1 }], [0.9, { ba: Z }], [1.1, { hd: RIGHT, la: 0 }]], src: c("3-10a") },
    { t: "Install the feed tray", d: "Set the feed tray on the receiver so its guides line up with the receiver brackets.", hl: ["tray"], lb: "Feed tray", cam: [4, 7, 72, 42, 0.4, 0.3], fr: [[0.7, { tp: [0, 6, 0] }], [0.6, { tp: Z }]], src: c("3-10b") },
    { t: "Install the cover", d: "Line up the cover's holes with the receiver brackets, close it, and push the spring pin in from right to left, spring end first.", hl: ["cover", "cpin"], lb: "Cover assembly", cam: [12, 6, 72, 44, 0.4, 0.25], fr: [[0.9, { cp: Z }], [0.5, { cpin: [0, 0, -8] }], [0.7, { cpin: Z }]], src: c("3-10b") },
    { t: "Install the trigger housing", d: "Hook the front notch into the bottom of the receiver, swing the rear up until the holes line up, and push the spring pin in from right to left.", hl: ["trigger", "tpin"], lb: "Trigger housing", cam: [32, -12, 62, 42, 0.45, 0.08], fr: [[0.8, { tg: [-1.5, -3, 0], tgr: -0.45, tpin: [0, -6, -8] }], [0.5, { tg: Z }], [0.7, { tgr: 0 }], [0.4, { tpin: [0, 0, -8] }], [0.6, { tpin: Z }]], src: c("3-10c") },
    { t: "Install the bolt and operating rod", d: "Extend the bolt (unlocked). Bolt on top, rod below: insert the group from the rear with the bolt on the receiver rails and push it all the way forward, pulling the trigger to drop the sear.", hl: ["bolt"], lb: "Bolt and operating rod", cam: [36, 4, 130, 60, 0.4, 0.18], x: IN, fr: [[0.8, { bp: [76, 36, 9] }], [0.7, { bp: [76, 3, 9] }], [0.4, { bp: [76, 0, 0] }], [1.1, { bp: [18, 0, 0] }], [0.4, { trg: 1 }], [0.8, { bp: Z }], [0.3, { trg: 0 }]], src: c("3-10d") },
    { t: "Install the driving spring rod", d: "Slide it all the way into the rear of the operating rod, push in and lower it until the stud locks into the hole in the bottom of the receiver.", hl: ["spring"], lb: "Driving spring rod", cam: [40, 5, 100, 52, 0.4, 0.2], x: IN, fr: [[0.7, { sp: [38, 24, 9] }], [0.6, { sp: [38, 4, 9] }], [0.4, { sp: [38, 0.9, 0] }], [1.2, { sp: [-0.9, 0.9, 0], sl: 28.1 }], [0.4, { sp: Z, sl: 29 }]], src: c("3-10e") },
    { t: "Install the buttstock", d: "Start the buttstock grooves on the top of the receiver grooves and slide it down until it locks.", tip: "Go straight into the function check: the clock is still running.", hl: ["stock"], lb: "Buttstock and buffer", cam: [42, 2, 78, 44, 0.45, 0.15], fr: [[0.7, { st: [0, 14, 0] }], [1, { st: Z }]], src: c("3-10f") },
  ];
  const FC = [
    { t: "Safety on FIRE, pull the bolt to the rear", d: "Safety on F. Palm up, pull the cocking handle back until the bolt locks to the rear.", hl: ["handle", "bolt"], lb: "Cocking handle", cam: right, fr: [[0.3, { saf: 1 }], REAR, W], src: c("3-11a-b") },
    { t: "Return the cocking handle forward", d: "Push the cocking handle forward until it locks. The bolt stays back.", hl: ["handle"], lb: "Cocking handle", cam: right, fr: [FWDH, W], src: c("3-11c") },
    { t: "SAFE: pull the trigger", d: "Safety on S, cover closed. Pull the trigger: the bolt must not go forward.", hl: ["lever", "safety"], lb: "Bolt must not move", cam: trigR, fr: [[0.5, { saf: 0 }], W, [0.4, { trg: 0.3 }], W, [0.3, { trg: 0 }]], src: c("3-11d-e") },
    { t: "FIRE: ease the bolt forward", d: "Safety on F. Pull the cocking handle back and hold it, pull the trigger and ride the bolt forward.", hl: ["handle", "lever"], lb: "Bolt goes forward", cam: right, fr: [[0.5, { saf: 1 }], [0.7, { ch: X }], ...EASE], src: c("3-11f-g") },
    { t: "Try SAFE with the bolt forward", d: "Try to push the safety to S. It must NOT engage. If it does, the weapon is not assembled correctly.", tip: "This check comes from the 2022 ESB task, not from the FM.", hl: ["safety"], lb: "Must not engage", cam: trig, fr: [[0.4, { saf: 0.75 }], [0.3, { saf: 1 }], W], src: "ESB Guide, W3 (2022 standard)" },
    { t: "Close the ejection port cover", d: "Close the ejection port cover under the receiver and return to standing.", tip: "2022 standard: 3:00, assembly included.", hl: ["port"], lb: "Ejection port cover", cam: [14, -5, 46, 24, 0.5, -0.35], fr: [[0.8, { ep: 0 }]], src: c("3-11h") },
  ];

  return {
    title: "M240B Machine Gun",
    BASE, apply, hud, full, lay,
    phases: () => [["Clear", CLR], ["Disassemble", DIS], ["Assemble", ASM], ["Functions check", FC.map((s) => ({ ...s, x: true }))]],
    shell: ["receiver", "cover", "tray", "stock"],
    noTint: ["receiver"],
    spread: (s) => s.st[1] > 1,
    limits: [180, 180],
    standard: "2022 standard.",
    notes: [
      "Order from FM 3-22.68 (January 2003, approved for public release), chapter 3, paraphrased. The ESB Guide lists the bolt before the driving spring rod; the FM warns to take the spring out first, so this drill follows the FM.",
      NOTE_2026,
    ],
  };
}
