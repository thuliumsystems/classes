/**
 * m249.js — M249 light machine gun: model, pose function and drill steps.
 * Units cm, muzzle toward -X, left side toward +Z (see kit.js).
 * Order: FM 3-22.68 (Jan 2003, approved for public release), chapter 1, paraphrased.
 */
import { Z } from "./kit.js";
import { NOTE_2026 } from "./m4.js";

export function build(k) {
  const { T, M, mk, add, box, box2, lat, cylZ, cylY, plate, plate2, sect, arc, bar, many, rail, rivets, coil, shp, cut } = k;
  const GY = -3.3; // gas system axis, below the bore

  /* ===== receiver ===== */
  const rc = mk("receiver"), mR = M.steel(), mA = M.alu(), hO = M.hole();
  // left plate is solid, right plate carries the ejection port
  const L = [[0, 1.7], [31, 1.7], [31, -4.4], [30, -5.1], [2, -5.1], [0, -4.6]];
  plate(rc, mR, L, 2.05, 2.35, 0.05);
  plate(rc, mR, cut(shp(L), [[8, -1.2], [15.5, -1.2], [15.5, 0.9], [8, 0.9]]), -2.35, -2.05, 0.05);
  box2(rc, mR, 0.8, 30.2, -2.3, -1.75, 2.3, 2.5);
  box2(rc, mA, 5, 29, -1.7, -1.4, 1.35, 2.05); // inner rails
  rivets(rc, M.phos(), [[1.4, 0.8], [1.4, -3.6], [5, 0.9], [19, 0.9], [24, 0.9], [29.6, 0.9], [19, -4.2], [23, -4.2], [29.6, -3.4]], 2.36, 0.18);
  const ring = Array.from({ length: 28 }, (_, i) => [1.6 * Math.cos((i / 28) * 6.2832), 1.6 * Math.sin((i / 28) * 6.2832)]);
  sect(rc, mR, cut(shp([[-2.05, 1.75], [2.05, 1.75], [2.05, -2.2], [-2.05, -2.2]]), ring), 0, 3);
  box2(rc, mR, 0, 3, -4.7, -2, 1.3, 2.05);
  box(rc, mR, 0, 3, -5.0, -4.5, -2.05, 2.05);
  box(rc, mR, 3, 11.5, -5.0, -4.7, -2.05, 2.05);
  box(rc, mR, 26, 31, -5.0, -4.7, -2.05, 2.05);
  box(rc, mR, 24.5, 31, 1.35, 1.7, -2.05, 2.05);
  // magazine well, left side, angled down
  {
    const g = mk("magwell", rc);
    g.position.set(8.4, -2.6, 2.1);
    g.rotation.x = -0.72;
    for (const x of [-3.3, 3]) box(g, mR, x, x + 0.3, -3.6, 0.4, -0.2, 2.5);
    box(g, mR, -3.3, 3.3, -3.6, 0.4, 2.3, 2.6);
    box(g, mR, -3.3, 3.3, -3.6, 0.2, -0.3, -0.05);
    box(g, hO, -3, 3, -3.55, -3.45, 0, 2.3);
  }
  // cocking handle rail (right), barrel lock housing
  box(rc, hO, 6, 26, -3.55, -3.0, -2.44, -2.34);
  for (const y of [-3.95, -2.9]) box(rc, mR, 5, 27, y, y + 0.28, -2.62, -2.34);
  // rear pin lugs
  plate2(rc, mR, [[28.6, -4.6], [31.6, -4.6], [31.6, -6.1], [29.2, -6.1]], 1.5, 2.05, 0.05);
  plate2(rc, mR, [[29.6, 1.5], [31.8, 1.5], [31.8, -0.4], [29.6, -0.4]], 1.75, 2.3, 0.05);

  /* ===== barrel lock, cocking handle ===== */
  const lk = mk("lock");
  lk.position.set(1.6, 0.4, 2.36);
  plate(lk, M.phos(), [[-1.1, -0.5], [1.4, -0.5], [1.4, 0.7], [-0.4, 1.1], [-1.1, 0.6]], 0, 0.7, 0.1);
  const ch = mk("handle");
  {
    const m = M.steel();
    box(ch, m, 6.2, 10.4, -3.65, -2.9, -2.85, -2.42);
    plate(ch, m, [[6.2, -3.8], [7.8, -3.8], [7.8, -2.8], [6.2, -2.8]], -3.8, -2.7, 0.1);
    bar(ch, m, [7, -3.3, -3.5], [6.8, -4.3, -6.9], 0.4, 0.55);
    add(ch, new T.SphereGeometry(0.62, 16, 12), m, 6.8, -4.3, -6.9);
  }

  /* ===== gas cylinder and bipod ===== */
  const gc = mk("gas"), mG = M.steel();
  lat(gc, mG, [[1.5, 0.85], [1.5, 1.05], [0.2, 1.05], [0, 1.25], [-0.8, 1.25], [-1, 1.05], [-21, 1.05], [-21, 1.35], [-24.5, 1.35], [-24.5, 0.85], [1.5, 0.85]], GY);
  for (const x of [-22, -23]) lat(gc, M.hole(), [[x, 1.36], [x + 0.25, 1.36]], GY);
  const bi = mk("bipod"), mB = M.steel();
  lat(bi, mB, [[-18, 1.12], [-18, 1.75], [-20.6, 1.75], [-20.6, 1.12], [-18, 1.12]], GY);
  box(bi, mB, -20.4, -18.2, GY - 3.1, GY - 1.4, -1.5, 1.5);
  for (const s of [1, -1]) {
    bar(bi, mB, [-19.3, GY - 2.4, 1.2 * s], [-21.2, -16.5, 5.4 * s], 0.8);
    bar(bi, M.phos(), [-21, -15.6, 5.1 * s], [-22.8, -25, 8.8 * s], 0.52);
    bar(bi, mB, [-21.1, -15.8, 5.15 * s], [-21.4, -17.4, 5.8 * s], 0.96);
    add(bi, new T.BoxGeometry(3.6, 0.55, 2.8), mB, -23, -25.3, 9 * s).rotation.x = 0.12 * s;
  }

  /* ===== handguard ===== */
  const hg = mk("handguard");
  {
    const p = M.poly();
    sect(hg, p, [[-2.4, -1.2], [-3, -1.8], [-3, -5.6], [-2.1, -6.7], [2.1, -6.7], [3, -5.6], [3, -1.8], [2.4, -1.2], [1.9, -1.2], [2.4, -2], [2.4, -5.4], [1.8, -6.1], [-1.8, -6.1], [-2.4, -5.4], [-2.4, -2], [-1.9, -1.2]], -17.4, -0.5, 0.14);
    many(hg, p, new T.BoxGeometry(0.4, 3.2, 0.24), Array.from({ length: 13 }, (_, i) => [-15.8 + i * 1.15, -3.7, 3.02]).flatMap(([x, y, z]) => [[x, y, z], [x, y, -z]]));
    box(hg, M.steel(), -17.6, -17.2, -6, -2, -1.6, 1.6);
  }
  const hp = mk("hpin", hg);
  cylZ(hp, M.bright(), -1.7, -5.0, -3.15, 3.15, 0.26);
  cylZ(hp, M.bright(), -1.7, -5.0, -3.4, -3.1, 0.42);

  /* ===== barrel assembly ===== */
  const ba = mk("barrel"), mBa = M.steel();
  lat(ba, mBa, [[2.8, 0.45], [2.8, 1.35], [-0.6, 1.35], [-0.6, 1.55], [-2.8, 1.55], [-2.8, 1.2], [-8, 1.1], [-24, 0.95], [-39, 0.82], [-39, 0.3], [2.8, 0.3]]);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3, q = new T.Group();
    q.rotation.x = a;
    ba.add(q);
    box(q, mBa, 1.4, 2.6, 1.2, 1.56, -0.32, 0.32);
  }
  lat(ba, mBa, [[-38.6, 0.85], [-38.8, 1.12], [-40.2, 1.18], [-43.6, 1.18], [-43.6, 0.6], [-39.2, 0.4]]);
  many(ba, M.hole(), new T.BoxGeometry(2.5, 0.12, 0.34), Array.from({ length: 5 }, (_, i) => {
    const a = (i - 2) * 0.72;
    return [-41.8, Math.cos(a) * 1.16, Math.sin(a) * 1.16, a];
  }));
  // gas block
  lat(ba, mBa, [[-24.6, 0.95], [-24.6, 1.5], [-28, 1.5], [-28, 0.9]]);
  plate(ba, mBa, [[-24.8, -0.8], [-27.8, -0.8], [-27.8, -2.6], [-24.8, -2.6]], -0.7, 0.7, 0.1);
  lat(ba, mBa, [[-24.6, 0.62], [-24.6, 1.1], [-28.2, 1.1], [-28.2, 0.62], [-24.6, 0.62]], GY);
  // hooded front sight
  lat(ba, mBa, [[-31, 0.9], [-31, 1.3], [-33.6, 1.3], [-33.6, 0.88]]);
  plate(ba, mBa, [[-31.2, 1.1], [-33.4, 1.1], [-32.9, 3.4], [-31.7, 3.4]], -0.45, 0.45, 0.08);
  {
    const hood = add(ba, new T.TorusGeometry(1.15, 0.16, 10, 32).rotateY(Math.PI / 2), mBa, -32.3, 4.4, 0);
    hood.scale.x = 4.5;
    box(ba, mBa, -32.42, -32.18, 3.3, 4.7, -0.09, 0.09);
  }
  const rg = mk("regulator", ba);
  lat(rg, M.bright(), [[-23.6, 0.3], [-23.6, 0.6], [-28.8, 0.6], [-28.8, 0.45], [-30, 0.45], [-30, 0]], GY);
  box(rg, M.bright(), -29.9, -29.1, GY - 0.18, GY + 0.18, -0.65, 0.65);
  const co = mk("collar", ba);
  lat(co, M.phos(), [[-28.3, 0.62], [-28.3, 1.2], [-29.6, 1.2], [-29.6, 0.62], [-28.3, 0.62]], GY, 0, 10);
  const hs = mk("shield", ba);
  {
    const m = M.poly(), it = [];
    arc(hs, m, 15, 165, 1.75, 1.98, -23.6, -4.4);
    arc(hs, m, 15, 165, 1.35, 2.08, -4.7, -4);
    arc(hs, m, 15, 165, 1.35, 2.08, -24, -23.3);
    for (const a of [42, 90, 138]) for (let x = -21.8; x < -5.2; x += 2.4) it.push([x, Math.sin(a * 0.01745) * 1.96, -Math.cos(a * 0.01745) * 1.96, -(a - 90) * 0.01745]);
    many(hs, M.hole(), new T.BoxGeometry(1.4, 0.1, 0.55), it);
    bar(hs, M.steel(), [-23.8, 1.75, 0], [-30.9, 1.45, 0], 0.16);
  }
  const hd = mk("carry", ba);
  {
    const m = M.steel(), p = M.poly();
    lat(hd, m, [[-0.8, 1.55], [-0.8, 1.9], [-2.6, 1.9], [-2.6, 1.55]]);
    plate(hd, m, [[-1, 1.7], [-2.4, 1.7], [-2.7, 4.8], [-1.6, 5.8], [-1.1, 5.2]], -0.4, 0.4, 0.08);
    bar(hd, p, [-1.9, 5.3, 0], [-11.4, 5.8, 0], 0.9, 1.0);
    for (let x = -10.6; x < -3; x += 1.1) lat(hd, p, [[x, 1.0], [x + 0.2, 1.1], [x + 0.4, 1.0]], 5.3 + (-1.9 - x) * 0.05);
  }

  /* ===== feed tray and cover ===== */
  const HX = 3, HY = 2.2;
  const ty = mk("tray"), mT = M.phos();
  plate(ty, mT, [[-0.5, -0.4], [13.6, -0.4], [13.6, -0.14], [-0.5, -0.14]], -2.3, 2.3, 0.03);
  plate(ty, mT, [[2.4, -0.4], [12, -0.4], [12, -0.14], [2.4, -0.14]], 2.1, 4.9, 0.03);
  box(ty, mT, 2.4, 12, -0.7, -0.2, 4.8, 5);
  box(ty, M.hole(), 3, 11, -0.42, -0.1, -0.42, 0.42);
  for (const x of [4, 6.6, 9.2]) box(ty, mT, x, x + 0.3, -0.16, 0.08, 0.6, 4.6);
  plate(ty, mT, [[3, -0.2], [10, -0.2], [10, 0.3], [3, 0.3]], -2.15, -1.8, 0.03);
  cylZ(ty, mT, 0, 0, -1.3, 1.3, 0.3);
  const cv = mk("cover"), mC = M.alu();
  {
    plate(cv, mC, [[-1, 0.2], [0.4, -0.1], [20.6, -0.1], [21.4, 0.4], [21.2, 1.3], [20, 2.1], [2, 2.2], [-0.4, 1.6], [-1.1, 0.9]], -2.3, 2.3, 0.2);
    box2(cv, mC, 1.5, 19.8, -0.3, 0.7, 2.15, 2.45);
    rail(cv, mC, 1.6, 15.8, 2.12);
    box2(cv, M.steel(), 18.4, 20.8, 0.15, 1.2, 2.35, 2.85); // latches
    // rear sight, on the cover
    const m = M.steel();
    box(cv, m, 16.4, 20, 2.1, 2.7, -1.1, 1.1);
    plate(cv, m, cut(shp([[17.5, 2.6], [18.7, 2.6], [18.5, 5.2], [17.7, 5.2]]), [[17.9, 4.1], [18.3, 4.1], [18.3, 4.6], [17.9, 4.6]]), -0.6, 0.6, 0.08);
    cylZ(cv, m, 18.1, 3.3, 0.6, 1.9, 0.72, 16);
    cylZ(cv, m, 17, 2.5, -1.7, -1, 0.5, 14);
    // feed mechanism underneath
    box(cv, M.phos(), 3.2, 10, -0.45, -0.05, -1.7, 1.7);
    for (const z of [-1.4, -0.2, 1]) plate(cv, M.bright(), [[4, -0.4], [9.4, -0.4], [9.1, -0.85], [4.3, -0.85]], z, z + 0.42, 0.04);
    bar(cv, M.bright(), [10.4, -0.35, 1.1], [19, -0.35, -1], 0.28);
  }

  /* ===== moving parts: piston, slide, bolt ===== */
  const pi = mk("piston");
  {
    const m = M.phos(), b = M.bright();
    lat(pi, b, [[-20, 0], [-20, 0.78], [-17.6, 0.78], [-17.4, 0.62], [2, 0.62], [2.2, 0.74], [17, 0.74], [17, 0.52], [3, 0.5]], GY);
    for (const x of [-19.5, -18.9, -18.3]) lat(pi, M.hole(), [[x, 0.79], [x + 0.18, 0.79]], GY);
    plate(pi, m, [[8.6, GY - 0.9], [18.4, GY - 0.9], [18.4, GY + 0.7], [8.6, GY + 0.7]], 0.52, 1.05, 0.08);
    plate(pi, m, [[8.6, GY - 0.9], [18.4, GY - 0.9], [18.4, GY + 0.7], [8.6, GY + 0.7]], -1.05, -0.52, 0.08);
    for (const x of [11, 13.4]) box2(pi, M.hole(), x, x + 0.7, GY - 1, GY - 0.7, 0.55, 1.02); // sear notches
  }
  const sd = mk("slide", pi);
  {
    const m = M.phos(), b = M.bright();
    plate(sd, m, [[9.6, GY + 0.75], [17.8, GY + 0.75], [17.8, GY + 1.5], [15.8, 0.75], [10.4, 0.75], [9.6, 0]], -1.1, 1.1, 0.14);
    cylY(sd, b, 14.8, 0, 0.7, 1.55, 0.45); // roller
    lat(sd, b, [[9.8, 0.35], [6, 0.35], [6, 0.13], [2.6, 0.13], [2.3, 0]]); // firing pin
    cylZ(sd, b, 16.4, GY + 1.0, -1.35, 1.35, 0.24); // slide retaining pin
  }
  const bo = mk("bolt", pi);
  {
    const b = M.bright();
    lat(bo, b, [[2, 0.16], [2, 0.82], [3.4, 0.82], [3.5, 0.95], [9.4, 0.95], [9.4, 0.4], [8, 0.4], [8, 0.16], [2, 0.16]]);
    for (const s of [1, -1]) plate(bo, b, [[2.1, -0.34], [3.3, -0.34], [3.3, 0.34], [2.1, 0.34]], s > 0 ? 0.7 : -1.45, s > 0 ? 1.45 : -0.7, 0.05); // locking lugs
    box(bo, M.phos(), 2.05, 5.4, 0.62, 1.05, -0.28, 0.28); // extractor
    box(bo, b, 6.2, 8.2, -1.5, -0.85, -0.3, 0.3); // driving lug
  }
  const fs = mk("fpspring", pi);
  const setFs = coil(fs, M.steel(), 0.26, 0.045, 11);

  /* ===== operating rod (spring guide rod), return spring, buffer lugs ===== */
  const od = mk("rod"), osp = mk("spring");
  lat(od, M.bright(), [[5, 0], [5, 0.24], [27.6, 0.24], [27.6, 0]], GY);
  plate(od, M.phos(), [[27.2, GY - 1.05], [29.6, GY - 1.05], [30, GY - 0.6], [30, GY + 1.1], [29.2, GY + 1.6], [27.2, GY + 1.6]], -0.95, 0.95, 0.14);
  box2(od, M.phos(), 27.8, 28.9, GY - 0.35, GY + 0.45, 0.9, 1.7); // lugs that sit in the receiver grooves
  const osg = new T.Group();
  osg.position.set(27.2, GY, 0);
  osg.rotation.y = Math.PI;
  osp.add(osg);
  const setSpring = coil(osg, M.bright(), 0.4, 0.075, 48);

  /* ===== trigger mechanism ===== */
  const tg = mk("trigger");
  {
    const m = M.steel(), p = M.poly();
    plate(tg, m, [[12.2, -5.1], [30.6, -5.1], [30.6, -6.4], [28.8, -7.2], [15, -6.8], [12.2, -6]], -1.35, 1.35, 0.12);
    plate(tg, m, cut(shp([[17, -6.7], [25.6, -6.7], [24.8, -10.4], [23.4, -11], [18.6, -10.8], [17.4, -9.8]]), [[17.7, -7], [24.8, -7], [24.2, -10.1], [23.2, -10.5], [18.9, -10.3], [18, -9.5]]), -0.55, 0.55, 0.05);
    plate(tg, p, [[24.8, -6.9], [29.4, -6.9], [30.2, -8], [29.8, -8.9], [33.2, -15.8], [32.8, -16.8], [29, -17.2], [28, -15.8], [26.8, -11.8], [25.2, -9.4]], -1.45, 1.45, 0.4);
    many(tg, M.hole(), new T.BoxGeometry(2.4, 0.11, 0.1), Array.from({ length: 6 }, (_, i) => [29.2 + i * 0.36, -11.4 - i * 0.75, 1.46, 0, -0.1]));
  }
  const tr = mk("lever", tg);
  tr.position.set(21.6, -6.8, 0);
  plate(tr, M.phos(), [[-0.6, 0.3], [0.6, 0.3], [0.45, -0.9], [0.2, -2], [-0.45, -3], [-0.8, -2.9], [-0.3, -1.8], [-0.4, -0.7]], -0.38, 0.38, 0.08);
  const sf = mk("safety", tg);
  sf.position.set(26, -6.4, 0);
  cylZ(sf, M.phos(), 0, 0, -1.65, 1.65, 0.42);
  cylZ(sf, M.red(), 0, 0, 1.42, 1.62, 0.44);

  /* ===== buttstock and buffer (pivots on the lower pin) ===== */
  const PX = 30.4, PY = -5.5, st = mk("stock");
  {
    const g = new T.Group(), m = M.steel(), p = M.poly();
    st.add(g);
    g.position.set(-PX, -PY, 0);
    plate(g, m, [[31.7, 1.7], [33, 1.7], [33, -6.2], [31.7, -6.2]], -2.25, 2.25, 0.08);
    for (const z of [-1.45, 1.05]) {
      plate(g, m, [[29.6, -4.8], [32, -4.8], [32, -6.2], [29.8, -6.2]], z, z + 0.4, 0.04);
      plate(g, m, [[29.9, 1.3], [32, 1.3], [32, -0.2], [29.9, -0.2]], z, z + 0.4, 0.04);
    }
    lat(g, M.phos(), [[31, 0], [31, 0.8], [33, 0.8]], GY + 0.4); // buffer face
    plate(g, p, cut(shp([[32.9, 1.6], [50, 1.3], [57.4, 2.3], [57.4, -9.6], [55.6, -9.9], [50, -7.6], [44, -6.4], [32.9, -6.2]]), [[47, -4.4], [54, -4.4], [54, -7.2], [51.8, -6.6], [47, -5.4]]), -1.75, 1.75, 0.45);
    plate(g, m, [[57, 2.2], [57.8, 2.2], [57.8, -9.5], [57, -9.5]], -1.65, 1.65, 0.1);
    plate(g, m, [[52, 2], [57.6, 2.6], [57.6, 2.95], [52, 2.35]], -1.3, 1.3, 0.06); // shoulder rest, folded
  }
  const uP = mk("upin"), lP = mk("lpin");
  for (const [g, y] of [[uP, 0.55], [lP, -5.5]]) {
    cylZ(g, M.bright(), 30.6, y, -2.5, 2.5, 0.28);
    cylZ(g, M.bright(), 30.6, y, 2.45, 2.75, 0.44);
  }

  /* ===== state → pose ===== */
  const RIGHT = -1.3, X = 11;
  const BASE = { ch: 0, bo: 0, saf: 1, trg: 0, cov: 0, tray: 0, up: 0, lp: 0, hpn: 0, str: 0, st: Z, od: Z, osp: Z, sl: 22, pi: Z, sd: Z, blt: Z, bltr: 0, fs: Z, ba: Z, hd: RIGHT, la: 0, hs: Z, co: Z, rg: Z, hg: Z, tg: Z, gc: Z, gcr: 0, bi: Z };
  function apply(s) {
    ch.position.x = s.ch;
    pi.position.set(s.bo + s.pi[0], s.pi[1], s.pi[2]);
    sd.position.set(...s.sd);
    bo.position.set(...s.blt);
    bo.rotation.x = s.bltr;
    fs.position.set(3.4 + s.fs[0], s.fs[1], s.fs[2]);
    setFs(2.6);
    od.position.set(...s.od);
    osp.position.set(...s.osp);
    setSpring(s.sl);
    sf.position.z = -0.35 + 0.7 * s.saf;
    tr.rotation.z = s.trg * 0.24;
    cv.position.set(HX, HY, 0);
    cv.rotation.z = s.cov;
    ty.position.set(HX, HY, 0);
    ty.rotation.z = s.tray;
    uP.position.z = s.up * 1.8;
    lP.position.z = s.lp * 1.8;
    hp.position.z = s.hpn * 1.8;
    st.position.set(PX + s.st[0], PY + s.st[1], s.st[2]);
    st.rotation.z = s.str;
    ba.position.set(...s.ba);
    hd.rotation.x = s.hd;
    lk.position.y = 0.4 - s.la * 0.5;
    hs.position.set(...s.hs);
    co.position.set(...s.co);
    rg.position.set(...s.rg);
    hg.position.set(...s.hg);
    tg.position.set(...s.tg);
    gc.position.set(s.gc[0], s.gc[1], s.gc[2]);
    bi.position.set(...s.bi);
    // the cylinder turns about its own axis to clear the locking spring
    gc.children.forEach((o) => {
      o.rotation.x = s.gcr;
      o.position.y = GY - GY * Math.cos(s.gcr);
      o.position.z = -GY * Math.sin(s.gcr);
    });
  }
  const hud = (s) => [
    `Safety: ${s.saf > 0.5 ? "FIRE (red ring)" : "SAFE"}`,
    `Bolt: ${Math.abs(s.pi[0]) + s.pi[1] > 1 ? "removed" : s.bo > 5.5 ? "locked to the rear" : "forward"}`,
    `Cover: ${s.cov > 0.3 ? "open" : "closed"}`,
  ];

  /* ===== steps ===== */
  const REAR = [0.9, { ch: X, bo: X, sl: 22 - X }], FWDH = [0.6, { ch: 0 }], W = [0.45, {}];
  const EASE = [[0.4, { trg: 1 }], [1.3, { ch: 0, bo: 0, sl: 22 }], [0.4, { trg: 0 }]];
  const full = [6, -9, 116, 44, 0.3, 0.14], lay = [2, 1, 142, 66, 0.12, 0.1];
  const right = [14, -3, 50, 27, 2.6, 0.22], top = [11, 3, 44, 30, 0.55, 0.5];
  const trig = [23, -8, 36, 22, 0.4, 0.05], trigR = [23, -8, 36, 22, 2.75, 0.05], IN = ["receiver", "magwell", "cover", "tray"];
  const c = (n) => `FM 3-22.68, para ${n}`;

  const CLR = [
    { t: "Point in a safe direction, safety on FIRE", d: "Muzzle in a safe direction. Push the safety to the left until the red ring shows.", tip: "Always treat the weapon as loaded.", hl: ["safety"], lb: "Safety", cam: full, fr: [[0.6, {}]], src: c("1-5a") },
    { t: "Pull the bolt to the rear", d: "Right hand, palm up: pull the cocking handle all the way back until the bolt locks to the rear.", tip: "Palm up is graded.", hl: ["handle", "piston", "slide", "bolt"], lb: "Cocking handle", cam: right, x: true, fr: [REAR, W], src: c("1-5b") },
    { t: "Place the safety on SAFE", d: "While you hold the cocking handle back, push the safety to the right until the red ring disappears.", tip: "It only goes on SAFE with the bolt locked to the rear.", hl: ["safety"], lb: "Safety: SAFE", cam: trigR, fr: [[0.5, { saf: 0 }], W], src: c("1-5c") },
    { t: "Return the cocking handle forward", d: "Push the cocking handle forward until it locks. The bolt stays to the rear.", tip: "Do this by hand every time you pull the bolt back.", hl: ["handle"], lb: "Cocking handle", cam: right, x: true, fr: [FWDH, W], src: c("1-5d") },
    { t: "Raise the cover, check the feed pawls", d: "Raise the cover. Point 1 of the five-point check: the feed pawl assembly under the cover.", tip: "On a hot gun, keep it on the ground and away from your face when you open the cover.", hl: ["cover"], lb: "Cover and feed mechanism", cam: [12, 7, 56, 38, 0.45, 0.3], fr: [[1.1, { cov: 1.3 }], W], src: c("1-5e(1)") },
    { t: "Check the feed tray", d: "Point 2: look for brass, links or ammunition on the feed tray.", hl: ["tray"], lb: "Feed tray", cam: top, fr: [[0.8, {}]], src: c("1-5e(2)") },
    { t: "Lift the tray, check chamber and bolt face", d: "Point 3: lift the feed tray and look into the chamber. Point 4: check the space between the bolt and the chamber.", hl: ["tray", "bolt"], lb: "Chamber", cam: top, fr: [[0.9, { tray: 0.95 }], [0.8, {}]], src: c("1-5e(3)-(4)") },
    { t: "Check the magazine well", d: "Point 5: put two fingers of your left hand in the magazine well and feel for ammunition or brass.", tip: "Most forgotten point. The M249 has five, the M240B only four.", hl: ["magwell"], lb: "Magazine well", cam: [9, -4, 26, 16, 0.5, -0.15], fr: [[1, {}]], src: c("1-5e(5)") },
    { t: "Close the cover, safety on FIRE", d: "Lower the feed tray, close the cover until it latches, and push the safety left until the red ring shows.", hl: ["cover", "safety"], lb: "Cover and feed mechanism", cam: [15, 0, 58, 34, 0.4, 0.2], fr: [[0.7, { tray: 0 }], [0.9, { cov: 0 }], [0.4, { saf: 1 }], W], src: c("1-5f") },
    { t: "Ease the bolt forward", d: "Palm up, pull the cocking handle back and hold it. Press the trigger and ride the bolt forward under control.", tip: "DANGER: the bolt must be forward before you disassemble. The guide rod can injure you if the bolt is back.", hl: ["handle", "lever"], lb: "Cocking handle", cam: right, x: true, fr: [[0.7, { ch: X }], ...EASE], src: c("1-5f") },
  ];
  const DIS = [
    { t: "Pull the upper pin, drop the buttstock", d: "Bipod legs down. Pull the upper retaining pin at the rear of the receiver to the left and let the buttstock pivot down to support the weapon.", tip: "The pin is captive: do not pull it all the way out.", hl: ["upin", "stock"], lb: "Upper retaining pin", cam: [34, -6, 64, 48, 0.45, 0.12], fr: [[0.7, { up: 1 }], [1.1, { str: -1.35 }]], src: c("1-6a(1)") },
    { t: "Remove the operating rod and spring", d: "Hold the weapon by the buttstock. With your thumb, push in and up on the rear of the operating rod assembly to free it from the receiver grooves, then pull rod and spring out.", tip: "Under tension: keep control of it.", hl: ["rod", "spring"], lb: "Operating rod and spring", cam: [28, 1, 92, 52, 0.4, 0.2], x: IN, fr: [[0.5, { od: [-0.8, 0.9, 0], osp: [-0.8, 0.9, 0], sl: 21.2 }], [1.2, { od: [30, 0.9, 0], osp: [30, 0.9, 0], sl: 25 }], [0.6, { od: [30, 17, 0], osp: [30, 17, 0] }], [0.7, { od: [2, 17, 0], osp: [2, 17, 0] }]], src: c("1-6a(2)-(3)") },
    { t: "Remove the moving parts", d: "Pull the cocking handle back, then return it forward. Push the bolt face rearward with a finger, hold the slide and pull piston, slide and bolt out of the rear together.", hl: ["piston", "slide", "bolt"], lb: "Piston, slide, bolt", cam: [26, 3, 112, 58, 0.4, 0.18], x: IN, fr: [[0.7, { ch: X, pi: [X, 0, 0] }], [0.4, { ch: 0 }], [1.3, { pi: [54, 0, 0] }], [0.7, { pi: [54, 27, 0] }], [0.8, { pi: [16, 27, 0] }]], src: c("1-6a(4)-(5)") },
    { t: "Separate bolt, slide and piston", d: "Turn the bolt to unhook it from the slide and take the spring off the firing pin. Press the slide retaining pin to the left and lift the slide off the piston.", tip: "Be careful with the firing pin spring. If it sticks, turn it clockwise.", hl: ["bolt", "slide", "fpspring"], lb: "Bolt", cam: [24, 26, 62, 26, 0.45, 0.25], fr: [[0.6, { bltr: 0.7 }], [0.8, { blt: [-7, 1.5, 0] }], [0.6, { fs: [-3.2, 3.4, 0] }], [0.8, { sd: [3, 5, 0] }], [0.5, { sd: [12, 4.4, 0] }]], src: c("1-6a(6)") },
    { t: "Remove the barrel", d: "With the cover closed, press the barrel locking lever with your left hand, lift the carrying handle with your right and push the barrel forward.", hl: ["barrel", "lock"], lb: "Barrel", cam: [-12, 5, 96, 48, 0.35, 0.18], fr: [[0.4, { la: 1 }], [0.8, { hd: 0 }], [0.9, { ba: [-7, 0, 0] }], [0.9, { ba: [-14, 17, 0], la: 0 }]], src: c("1-6b(1)") },
    { t: "Remove the heat shield", d: "Stand the barrel on its muzzle, heat shield away from you, and push up on the top clip with your thumbs.", hl: ["shield"], lb: "Heat shield", cam: [-32, 19, 62, 28, 0.4, 0.2], fr: [[1, { hs: [1, 7.5, 0] }]], src: c("1-6b(1)") },
    { t: "Remove the gas collar and regulator", d: "Use the scraper to lift the collar pin out of its notch, turn the collar counterclockwise until it slides off, then take the regulator out of the gas block.", tip: "Newer barrels have an internal gas system that does not come apart.", hl: ["collar", "regulator"], lb: "Gas collar", cam: [-41, 13, 36, 19, 0.5, 0.05], fr: [[0.6, { co: [-1.4, 0, 0] }], [0.6, { co: [-5, -2.6, 0] }], [0.7, { rg: [-4.5, 0, 0] }], [0.6, { rg: [1, -3.4, 0] }]], src: c("1-6b(3)-(5)") },
    { t: "Remove the handguard", d: "Push the handguard pin to the left with a cartridge or the guide rod, then pull the handguard down.", tip: "Captive pin: do not try to take it out.", hl: ["handguard", "hpin"], lb: "Handguard", cam: [-14, -9, 66, 38, 0.4, 0.05], fr: [[0.7, { hpn: 1 }], [0.7, { hg: [0, -7, 0] }], [0.8, { hg: [-34, -14, 0] }]], src: c("1-6c") },
    { t: "Remove the buttstock and buffer", d: "Push the lower retaining pin to the left and pull the buttstock rearward while you support the trigger mechanism.", hl: ["stock", "lpin"], lb: "Buttstock and buffer", cam: [38, -6, 78, 46, 0.45, 0.12], fr: [[0.7, { lp: 1 }], [0.8, { st: [7, 0, 0] }], [0.9, { st: [12, 4, 0], str: 0 }]], src: c("1-6d") },
    { t: "Remove the trigger mechanism", d: "The lower pin was the only thing holding it: once the buttstock is off, the trigger mechanism comes free.", hl: ["trigger", "safety", "lever"], lb: "Trigger mechanism", cam: [24, -13, 58, 40, 0.45, 0.05], fr: [[0.8, { tg: [1, -6, 0] }], [0.7, { tg: [4, -11, 0] }]], src: c("1-6e") },
    { t: "Remove the gas cylinder", d: "Grip the gas cylinder where the bipod legs join it, turn it left or right to release the locking spring, and pull it out of the receiver.", hl: ["gas"], lb: "Gas cylinder", cam: [-24, -6, 84, 40, 0.4, 0.1], fr: [[0.7, { gcr: 0.8 }], [1.1, { gc: [-26, 0, 0] }], [0.6, { gc: [-34, 3.5, 0] }]], src: c("1-6f") },
    { t: "Remove the bipod", d: "With the gas cylinder out, pull the bipod away from the receiver.", hl: ["bipod"], lb: "Bipod", cam: [-14, -11, 74, 42, 0.4, 0.08], fr: [[0.9, { bi: [-6, -2, 0] }]], src: c("1-6g") },
    { t: "Lay out all groups, return to standing", d: "Eight groups: operating rod, barrel, handguard, buttstock and buffer, trigger mechanism, gas cylinder, bipod and receiver. Put each part on its label.", tip: "2022 standard: 3:00, clear included.", hl: [], cam: lay, fr: [[0.6, {}]], src: "ESB Guide, W2 (2022 standard)" },
  ];
  const ASM = [
    { t: "Install the bipod", d: "Set the bipod on the front of the receiver, legs open and pointing down.", hl: ["bipod"], lb: "Bipod", cam: [-14, -11, 74, 42, 0.4, 0.08], fr: [[0.9, { bi: Z }]], src: c("1-9a") },
    { t: "Install the gas cylinder", d: "Slide the cylinder through the bipod yoke into the receiver, push it back against the locking spring and turn it until the spring clicks into its recess.", hl: ["gas"], lb: "Gas cylinder", cam: [-24, -6, 84, 40, 0.4, 0.1], fr: [[0.6, { gc: [-26, 0, 0] }], [1.1, { gc: Z }], [0.7, { gcr: 0 }]], src: c("1-9b") },
    { t: "Install the trigger mechanism", d: "Line it up with the slot on the bottom of the receiver and hold it there for the next step.", hl: ["trigger", "safety", "lever"], lb: "Trigger mechanism", cam: [24, -13, 58, 40, 0.45, 0.05], fr: [[0.6, { tg: [1, -6, 0] }], [0.7, { tg: Z }]], src: c("1-9c") },
    { t: "Install the buttstock, lower pin", d: "Line up the lower hole of the buttstock with the rear hole of the trigger mechanism and push the lower pin to the right.", hl: ["stock", "lpin"], lb: "Lower retaining pin", cam: [38, -6, 78, 46, 0.45, 0.12], fr: [[0.8, { st: [7, 0, 0], str: -1.35 }], [0.7, { st: Z }], [0.6, { lp: 0 }]], src: c("1-9d") },
    { t: "Install the handguard", d: "Fit it from below, push it to the rear until it stops, and push the handguard pin to the right. Push down on it to make sure it is locked.", hl: ["handguard", "hpin"], lb: "Handguard", cam: [-14, -9, 66, 38, 0.4, 0.05], fr: [[0.8, { hg: [0, -7, 0] }], [0.7, { hg: Z }], [0.6, { hpn: 0 }]], src: c("1-9e") },
    { t: "Assemble the barrel", d: "Regulator into the gas block with the notches lined up, then the collar: push it on and turn it until it locks. Hook the heat shield under the front sight post and press it down until the clamps lock.", hl: ["regulator", "collar", "shield"], lb: "Barrel", cam: [-36, 16, 62, 32, 0.45, 0.12], fr: [[0.5, { rg: [-4.5, 0, 0] }], [0.6, { rg: Z }], [0.5, { co: [-5, 0, 0] }], [0.6, { co: Z }], [0.8, { hs: Z }]], src: c("1-9f") },
    { t: "Install the barrel", d: "Press the locking lever to the rear, pull the barrel back and down so the regulator lines up with the gas cylinder, and release the lever. Pull on the carrying handle to check that it is locked.", hl: ["barrel", "lock"], lb: "Barrel", cam: [-12, 5, 96, 48, 0.35, 0.18], fr: [[0.9, { ba: [-7, 0, 0], la: 1 }], [0.9, { ba: Z }], [0.4, { la: 0 }], [0.7, { hd: RIGHT }]], src: c("1-9f") },
    { t: "Join piston, slide and bolt", d: "Set the slide on the rear of the piston and push its pin to the right. Put the spring on the firing pin, press the bolt on against the spring and turn it to hook the driving lug into the slide.", hl: ["bolt", "slide", "fpspring"], lb: "Bolt", cam: [24, 26, 62, 26, 0.45, 0.25], fr: [[0.5, { sd: [3, 5, 0] }], [0.7, { sd: Z }], [0.6, { fs: Z }], [0.7, { blt: Z }], [0.5, { bltr: 0 }]], src: c("1-9g(1)-(2)") },
    { t: "Install the moving parts", d: "Open the cover. Piston first into the receiver, bolt lugs on the receiver rails. Pull the trigger and push everything forward until the bolt seats in the chamber.", hl: ["piston", "slide", "bolt"], lb: "Piston, slide, bolt", cam: [26, 5, 112, 62, 0.4, 0.18], x: IN, fr: [[0.6, { cov: 1.3 }], [0.7, { pi: [54, 27, 0] }], [0.7, { pi: [54, 0, 0] }], [1, { pi: [14, 0, 0] }], [0.4, { trg: 1 }], [0.7, { pi: Z }], [0.3, { trg: 0 }]], src: c("1-9g(2)") },
    { t: "Install the operating rod and spring", d: "Rod tip into the spring, then both into the rear of the piston. Press the rear of the assembly until the two lugs sit in the receiver grooves.", hl: ["rod", "spring"], lb: "Operating rod and spring", cam: [28, 1, 92, 52, 0.4, 0.2], x: IN, fr: [[0.6, { od: [30, 17, 0], osp: [30, 17, 0] }], [0.6, { od: [30, 0.9, 0], osp: [30, 0.9, 0] }], [1.1, { od: [-0.8, 0.9, 0], osp: [-0.8, 0.9, 0], sl: 21.2 }], [0.4, { od: Z, osp: Z, sl: 22 }]], src: c("1-9g(3)") },
    { t: "Raise the buttstock, upper pin", d: "Swing the buttstock up into place and push the upper retaining pin to the right. Close the cover.", tip: "Go straight into the function check: the clock is still running.", hl: ["upin", "stock"], lb: "Upper retaining pin", cam: [34, -4, 72, 50, 0.45, 0.12], fr: [[1, { str: 0 }], [0.6, { up: 0 }], [0.7, { cov: 0 }]], src: c("1-9g(4)") },
  ];
  const FC = [
    { t: "Pull the bolt to the rear", d: "Safety on FIRE. Palm up, pull the cocking handle back until the bolt locks to the rear, and hold it.", hl: ["handle", "piston", "slide", "bolt"], lb: "Cocking handle", cam: right, fr: [[0.3, { saf: 1 }], REAR, W], src: c("1-10a") },
    { t: "Place the safety on SAFE", d: "While you hold the cocking handle back, use your left hand to push the safety to SAFE.", hl: ["safety"], lb: "Safety: SAFE", cam: trigR, fr: [[0.5, { saf: 0 }], W], src: c("1-10b") },
    { t: "Return the cocking handle forward", d: "Push the cocking handle forward until it locks. The bolt stays back.", hl: ["handle"], lb: "Cocking handle", cam: right, fr: [FWDH, W], src: c("1-10c") },
    { t: "SAFE: pull the trigger", d: "Pull the trigger: the weapon must not fire, so the bolt must not move.", hl: ["lever", "safety"], lb: "Bolt must not move", cam: trigR, fr: [W, [0.4, { trg: 0.3 }], W, [0.3, { trg: 0 }]], src: c("1-10d") },
    { t: "Cocking handle back, safety on FIRE", d: "Palm up, pull the cocking handle back and hold it. Move the safety to FIRE.", hl: ["handle", "safety"], lb: "Hold it back", cam: right, fr: [[0.7, { ch: X }], [0.5, { saf: 1 }], W], src: c("1-10e-f") },
    { t: "FIRE: ease the bolt forward", d: "Still holding the cocking handle, pull the trigger with your left hand and ride the bolt forward. Do not let it slam.", tip: "2022 standard: 3:00, assembly included. Stand up to stop the time.", hl: ["handle", "lever"], lb: "Bolt goes forward", cam: right, fr: [...EASE, W], src: c("1-10g") },
  ];

  return {
    title: "M249 Light Machine Gun",
    BASE, apply, hud, full, lay,
    phases: () => [["Clear", CLR], ["Disassemble", DIS], ["Assemble", ASM], ["Functions check", FC.map((s) => ({ ...s, x: true }))]],
    shell: ["receiver", "magwell", "cover", "tray", "stock"],
    noTint: ["receiver"],
    spread: (s) => s.pi[1] > 1 || s.ba[1] > 1 || s.str < -0.5,
    limits: [180, 180],
    standard: "2022 standard.",
    notes: [
      "Order from FM 3-22.68 (January 2003, approved for public release), chapter 1, paraphrased. The ESB Guide splits the same groups further (bolt carrier, gas regulator, collar) and starts with the driving spring rod, like this drill.",
      NOTE_2026,
    ],
  };
}
