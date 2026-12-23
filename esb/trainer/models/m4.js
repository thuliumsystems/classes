/**
 * m4.js — M4 / M4A1 carbine: model, pose function and drill steps.
 * Units cm, muzzle toward -X, left side toward +Z (see kit.js).
 */
import { Z } from "./kit.js";

const SRC = "STP 21-1-SMCT; NCO Academy Hawaii ESB prep book";

export function build(k) {
  const { T, P, M, mk, add, box, lat, cylZ, plate, arc, many, coil, shp, cut } = k;

  /* ===== lower receiver ===== */
  const lo = mk("lower"), mA = M.alu(), mP = M.poly(), mS = M.steel();
  const side = [[0.1, -1.35], [0.1, -2.9], [0.8, -3.7], [0.7, -7.8], [7.9, -7.4], [8, -4.8], [17.6, -4.8], [18.8, -3.9], [20.4, -2], [20.4, -1.35]];
  plate(lo, mA, side, 0.92, 1.2);
  plate(lo, mA, side, -1.2, -0.92);
  box(lo, mA, 0.2, 0.6, -2.9, -1.5, -1, 1);
  box(lo, mA, 0.75, 1.1, -7.6, -2.9, -1, 1);
  box(lo, mA, 7.5, 7.9, -7.3, -1.7, -1, 1);
  box(lo, mA, 7.9, 17.6, -4.8, -4.5, -1, 1);
  box(lo, mA, 18.2, 20.4, -2.7, -1.5, -1, 1);
  const flare = [[0.5, -7.5], [7.95, -7.1], [7.95, -7.9], [0.5, -8.3]];
  plate(lo, mA, flare, 1.0, 1.38);
  plate(lo, mA, flare, -1.38, -1.0);
  lat(lo, mA, [[19.9, 1.36], [19.9, 1.78], [22, 1.78], [22, 1.36], [19.9, 1.36]]);
  plate(lo, mA, [[19.9, -1], [19.9, -2.4], [21.9, -1.6], [21.9, -1]], -0.9, 0.9);
  // trigger guard and pistol grip
  plate(lo, mA, [[7.8, -7.1], [12.9, -7.1], [13.6, -4.8], [13.1, -4.8], [12.5, -6.8], [7.8, -6.8]], -0.45, 0.45, 0.04);
  plate(lo, mP, [[13.3, -4.8], [17.3, -4.8], [17.9, -6], [17.7, -6.8], [20.6, -13.2], [17.1, -14], [15.6, -10.6], [15.3, -9.9], [14.6, -8.3], [14.1, -6.6]], -1.25, 1.25, 0.4);
  // receiver extension, castle nut, stock
  lat(lo, mS, [[22, 1.35], [22, 1.5], [40, 1.5], [40, 1.2], [39.6, 0]]);
  lat(lo, mS, [[22.2, 1.5], [22.2, 1.95], [23.4, 1.95], [23.4, 1.5]], 0, 0, 12);
  const stk = cut(shp([[28.5, 2], [42.6, 2], [44.4, 2.4], [44.4, -10], [42.9, -10.2], [41.5, -6], [33, -2.6], [28.5, -2.1]]), [[35.5, -2.6], [41.8, -2.6], [41.8, -5]]);
  plate(lo, mP, stk, -1.95, 1.95, 0.35);
  box(lo, mP, 44.4, 44.9, -10, 2.4, -1.9, 1.9);
  plate(lo, mP, [[30, -2.6], [35, -3], [35, -3.7], [30, -3.2]], -0.6, 0.6, 0.1);
  // magazine release (right), bolt catch (left), buffer retainer
  cylZ(lo, mS, 7.2, -3, -1.6, -1.1, 0.5);
  const bc = mk("catch", lo), mB = M.steel();
  bc.position.set(7.4, -2, 1.2);
  box(bc, mB, -0.5, 0.5, 0, 1.1, 0, 0.35);
  box(bc, mB, -0.3, 0.3, -1.2, 0, 0, 0.25);
  const br = mk("retainer", lo);
  add(br, new T.CylinderGeometry(0.24, 0.24, 1.1, 16), M.bright(), 19.5, -1.2, 0);

  /* ===== pins, selector, trigger, hammer ===== */
  const pin = (n, x) => {
    const g = mk(n), m = M.bright();
    cylZ(g, m, x, -2.1, -1.42, 1.42, 0.3);
    cylZ(g, m, x, -2.1, -1.5, -1.38, 0.42);
  };
  pin("takedown", 17.4);
  pin("pivot", 1.2);
  const sel = mk("selector", lo);
  sel.position.set(15.2, -3.1, 1.2);
  {
    const m = M.phos();
    cylZ(sel, m, 0, 0, 0, 0.35, 0.5);
    box(sel, m, -1.9, 0, -0.26, 0.26, 0.12, 0.45);
  }
  const tr = mk("trigger", lo);
  tr.position.set(13.2, -3.9, 0);
  {
    const m = M.phos();
    plate(tr, m, [[-1.9, 0.25], [0.9, 0.35], [0.9, -0.2], [-0.1, -0.4], [-0.5, -1.5], [-1.1, -2.4], [-1.45, -2.3], [-1, -1.4], [-0.8, -0.4], [-1.9, -0.1]], -0.32, 0.32, 0.06);
    cylZ(tr, m, 0, 0, -1.25, 1.25, 0.18);
  }
  const ha = mk("hammer", lo);
  ha.position.set(11.2, -3.1, 0);
  {
    const m = M.phos();
    plate(ha, m, [[-0.5, -0.4], [0.4, -0.5], [0.55, 0.4], [0.5, 1.8], [1.2, 2.3], [1, 3.1], [-0.35, 3.2], [-0.35, 2.2], [-0.2, 1], [-0.6, 0.3]], -0.4, 0.4, 0.06);
    cylZ(ha, m, 0, 0, -1.25, 1.25, 0.18);
  }

  /* ===== magazine ===== */
  const mg = mk("mag"), mM = M.mag();
  {
    const s = new T.Shape();
    s.moveTo(1.25, -2);
    s.lineTo(1.3, -9);
    s.quadraticCurveTo(1.0, -14, -0.9, -18.4);
    s.lineTo(5.2, -20.3);
    s.quadraticCurveTo(7.2, -14.5, 7.3, -9);
    s.lineTo(7.3, -2);
    s.closePath();
    plate(mg, mM, s, -0.88, 0.88, 0.12);
    plate(mg, mM, [[-1.2, -18.3], [5.4, -20.4], [5.55, -20.9], [-1.1, -18.8]], -1.05, 1.05, 0.08);
    for (const x of [2.6, 4.2, 5.8]) for (const z of [0.88, -0.95]) box(mg, mM, x, x + 0.35, -13, -8.5, z, z + 0.07);
  }

  /* ===== upper receiver (rotates around the pivot pin) ===== */
  const up = mk("upper"), U = new T.Group();
  up.add(U);
  U.position.set(-1.2, 2.1, 0);
  const mU = M.alu();
  arc(U, mU, 0, 360, 1.3, 1.62, 0, 1.3);
  for (const [a, b] of [[1.3, 5.2], [11.6, 17.6]]) {
    arc(U, mU, -52, 62, 1.33, 1.62, a, b);
    arc(U, mU, 118, 232, 1.33, 1.62, a, b);
  }
  arc(U, mU, 118, 232, 1.33, 1.62, 5.2, 11.6);
  arc(U, mU, 46, 62, 1.33, 1.62, 5.2, 11.6);
  arc(U, mU, -52, -34, 1.33, 1.62, 5.2, 11.6);
  arc(U, mU, -90, 62, 1.33, 1.62, 17.6, 19.8);
  arc(U, mU, 118, 270, 1.33, 1.62, 17.6, 19.8);
  for (const z of [0.88, -1.2]) box(U, mU, 0.1, 19.8, -1.36, -1, z, z + 0.32);
  for (const z of [0.72, -1]) box(U, mU, 0, 19.8, 1.2, 2.2, z, z + 0.28);
  box(U, mU, 0, 19.8, 2.15, 2.4, -1, 1);
  for (let x = 0.3; x < 19.3; x += 1) box(U, mU, x, x + 0.52, 2.4, 2.72, -1.05, 1.05);
  cylZ(U, mU, 1.2, -2.1, -0.85, 0.85, 0.6);
  box(U, mU, 0.7, 1.7, -2, -1.1, -0.85, 0.85);
  cylZ(U, mU, 17.4, -2.1, -0.6, 0.6, 0.6);
  box(U, mU, 16.9, 17.9, -2, -1.3, -0.6, 0.6);
  {
    // forward assist (right side)
    const q = new T.Group();
    U.add(q);
    q.position.set(14.6, 0.1, -1.7);
    q.rotation.y = 0.38;
    lat(q, mU, [[-1.5, 0], [-1.5, 0.75], [1, 0.75], [1, 0.6], [1.6, 0.6], [1.6, 0]]);
  }
  plate(U, mU, [[11.7, -0.9], [11.7, 0.9], [13, 0.6], [13, -0.9]], -2.1, -1.4, 0.05);
  const dc = mk("dust", U);
  dc.position.set(0, -0.85, -1.55);
  box(dc, M.phos(), 5.3, 11.5, 0, 1.95, -0.14, 0);
  // rear sight
  box(U, mS, 16, 18.6, 2.7, 3.1, -0.9, 0.9);
  plate(U, mS, [[16.8, 3], [17.8, 3], [17.6, 5.2], [17, 5.2]], -0.45, 0.45, 0.05);
  // barrel, flash hider, handguard rails, front sight
  const mBr = M.steel();
  lat(U, mBr, [[0.6, 1.05], [0.6, 1.3], [-1.2, 1.3], [-1.2, 1.05], [-17.5, 0.95], [-17.5, 0.8], [-36.8, 0.8], [-36.8, 0.28], [0, 0.28]]);
  lat(U, mBr, [[-36.6, 0.8], [-36.8, 1.05], [-38.2, 1.1], [-41.2, 1.1], [-41.2, 0.55], [-37, 0.4]]);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI) / 4;
    add(U, new T.BoxGeometry(2.1, 0.12, 0.32), M.hole(), -39.6, Math.sin(a) * 1.08, Math.cos(a) * 1.08).rotation.x = -a + Math.PI / 2;
  }
  lat(U, mS, [[-1.3, 1.7], [-1.3, 2.5], [-1.9, 2.7], [-2.5, 2.3]]);
  lat(U, mS, [[-18.4, 2.2], [-18.9, 2.2], [-18.9, 1]]);
  lat(U, mS, [[-2.2, 2.05], [-18.4, 2.05]], 0, 0, 8);
  {
    const it = [];
    for (let s = 0; s < 4; s++) {
      const a = (s * Math.PI) / 2;
      for (let i = 0; i < 16; i++) it.push([-2.9 - i * 0.99, Math.cos(a) * 2.55, Math.sin(a) * 2.55, a]);
      const b = add(U, new T.BoxGeometry(16, 0.6, 1.6), mS);
      b.position.set(-10.3, Math.cos(a) * 2.1, Math.sin(a) * 2.1);
      b.rotation.x = a;
    }
    many(U, mS, new T.BoxGeometry(0.52, 0.42, 2.1), it);
  }
  plate(U, mBr, [[-18.9, -1], [-18.9, 1.9], [-20.6, 6.1], [-21.7, 6.1], [-23.4, 1], [-23.4, -1]], -0.55, 0.55, 0.1);
  plate(U, mBr, [[-19.8, -0.8], [-20, -2], [-20.9, -2], [-21, -0.8]], -0.4, 0.4, 0.05);
  cylZ(U, mBr, -21.15, 6.6, -0.09, 0.09, 0.09);
  box(U, mBr, -21.24, -21.06, 6, 6.7, -0.09, 0.09);

  /* ===== charging handle ===== */
  const ch = mk("ch", U);
  {
    const m = M.steel();
    box(ch, m, 3.4, 19.9, 1.92, 2.06, -0.55, 0.55);
    for (const z of [0.42, -0.55]) box(ch, m, 3.4, 19.9, 1.5, 1.95, z, z + 0.13);
    box(ch, m, 3.2, 3.6, 1.5, 2.06, -0.55, 0.55);
    box(ch, m, 4.6, 5.2, 1.75, 1.95, -0.68, 0.68);
    plate(ch, m, [[19.9, 1.45], [21.2, 1.45], [21.2, 2.15], [19.9, 2.15]], -2.1, 2.1, 0.12);
    plate(ch, m, [[19.5, 1.5], [20.4, 1.5], [20.4, 2.1], [19.5, 2.1]], 1.35, 2.5, 0.08);
  }

  /* ===== bolt carrier group ===== */
  const cr = mk("carrier", U);
  {
    const m = M.phos(), b = M.bright(), h = M.hole();
    lat(cr, m, [[1.6, 0.72], [1.6, 1.2], [1.8, 1.28], [8.8, 1.28], [9, 1.1], [10.4, 1.1], [10.6, 1.28], [12.4, 1.28], [12.6, 1.1], [17, 1.1], [17.2, 1.28], [19.3, 1.28], [19.4, 1.1], [19.4, 0.82], [9.4, 0.82], [9.2, 0.35], [7.4, 0.35], [7.3, 0.72], [1.6, 0.72]]);
    plate(cr, m, [[6, 1.15], [9.6, 1.15], [9.4, 1.72], [6, 1.8]], -0.36, 0.36, 0.05);
    lat(cr, m, [[3.3, 0.2], [3.3, 0.32], [6.2, 0.32]], 1.58);
    for (const x of [7, 8.6]) add(cr, new T.CylinderGeometry(0.2, 0.2, 0.12, 12), b, x, 1.82, 0);
    box(cr, h, 3.7, 5.6, 1.05, 1.3, -0.38, 0.38);
    cylZ(cr, h, 8.3, 0, 1.2, 1.3, 0.17);
    for (let x = 2.6; x < 4.2; x += 0.6) box(cr, h, x + 9.9, x + 10.05, -0.6, 0.6, -1.3, -1.08);
    box(cr, h, 10.2, 17.5, -1.3, -1.02, -0.5, 0.5);
  }
  const bo = mk("bolt", cr);
  {
    const m = M.bright(), e = M.steel(), h = M.hole();
    lat(bo, m, [[0, 0.32], [0, 0.62], [0.1, 0.66], [3, 0.66], [3.1, 0.6], [5, 0.6], [5, 0.7], [5.45, 0.7], [5.45, 0.55], [5.7, 0.34], [7.2, 0.34], [7.2, 0.14]]);
    for (let i = 0; i < 8; i++) {
      const q = new T.Group();
      q.rotation.x = (i * Math.PI) / 4;
      bo.add(q);
      if (i !== 6) box(q, m, 0.05, 0.85, 0.5, 0.98, -0.2, 0.2);
    }
    box(bo, e, 0, 3, -0.28, 0.28, -0.84, -0.6); // extractor
    for (const x of [5.12, 5.32]) lat(bo, e, [[x, 0.72], [x + 0.05, 0.72]]); // gas rings
    add(bo, new T.CylinderGeometry(0.33, 0.33, 1.24, 20), h, 4.5, 0, 0);
    add(bo, new T.CircleGeometry(0.12, 16).rotateY(-Math.PI / 2), h, -0.01, 0, 0);
  }
  const ca = mk("cam", cr);
  {
    const m = M.bright();
    add(ca, new T.CylinderGeometry(0.31, 0.31, 1.9, 24), m, 0, 0.15, 0);
    box(ca, m, -0.5, 0.5, 1.05, 1.42, -0.33, 0.33);
    add(ca, new T.CylinderGeometry(0.13, 0.13, 0.66, 16).rotateX(Math.PI / 2), M.hole());
  }
  const fp = mk("fp", cr);
  lat(fp, M.bright(), [[0.15, 0], [0.25, 0.07], [1.1, 0.08], [1.3, 0.13], [7, 0.13], [7.2, 0.2], [7.5, 0.2], [7.55, 0.32], [7.95, 0.32], [8, 0.16], [8.7, 0.16], [8.75, 0.27], [9.1, 0.27], [9.1, 0]]);
  const rp = mk("rp", cr);
  {
    const m = M.bright();
    for (const y of [0.05, -0.05]) cylZ(rp, m, 8.3, y, -1, 1.2, 0.05, 10);
    add(rp, new T.TorusGeometry(0.2, 0.06, 10, 24), m, 8.3, 0, 1.38);
  }

  /* ===== buffer and action spring ===== */
  const bf = mk("buffer");
  lat(bf, k.mat(0x8f7a4a, 0.45, 0.6), [[19.6, 0], [19.6, 1.15], [19.75, 1.22], [20.2, 1.22], [20.3, 0.82], [21, 0.82], [21.1, 0.86], [27, 0.86], [27, 0]]);
  lat(bf, k.mat(0x16181a, 0.9, 0), [[27, 0.8], [28.1, 0.65], [28.1, 0]]);
  const sp = mk("spring"), setSpring = coil(sp, M.bright(), 1.08, 0.1, 30);

  /* ===== sling: a ribbon between the front swivel and the stock ===== */
  const sl = mk("sling"), SN = 48, sg = new T.BufferGeometry();
  {
    const ix = [];
    for (let i = 0; i < SN; i++) {
      const a = i * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    sg.setIndex(ix);
    sg.setAttribute("position", new T.BufferAttribute(new Float32Array((SN + 1) * 6), 3));
    const m = new T.Mesh(sg, k.mat(0x6b6242, 0.95, 0));
    m.frustumCulled = false;
    sl.add(m);
  }
  const va = new T.Vector3(), vb = new T.Vector3(43, -9, 0), vm = new T.Vector3(), vk = new T.Vector3();
  function sling() {
    up.updateMatrixWorld(true);
    va.set(-20.4, -1.9, 0);
    U.localToWorld(va);
    const d = va.distanceTo(vb), sag = Math.sqrt(Math.max(80, 92 * 92 - d * d)) * 0.42;
    vm.set((va.x + vb.x) / 2, Math.min(va.y, vb.y) - sag, -11);
    const A = sg.attributes.position;
    for (let i = 0; i <= SN; i++) {
      const t = i / SN, q = 1 - t;
      vk.set(0, 0, 0).addScaledVector(va, q * q).addScaledVector(vm, 2 * q * t).addScaledVector(vb, t * t);
      A.setXYZ(i * 2, vk.x, vk.y + 1.1, vk.z + 0.7);
      A.setXYZ(i * 2 + 1, vk.x, vk.y - 1.1, vk.z - 0.7);
    }
    A.needsUpdate = true;
    sg.computeVertexNormals();
  }

  /* ===== state → pose ===== */
  const BASE = { mag: Z, td: 0, pv: 0, up: Z, ur: 0, ch: Z, cr: Z, bolt: Z, camr: 0, cam: Z, fp: Z, rp: Z, bf: Z, sp: Z, sl: 18.2, sel: 0, ham: 1, trg: 0, dc: 0, bc: 0, ret: 0 };
  function apply(s) {
    P.mag.position.set(...s.mag);
    P.takedown.position.z = s.td;
    P.pivot.position.z = s.pv;
    up.position.set(1.2 + s.up[0], -2.1 + s.up[1], s.up[2]);
    up.rotation.z = s.ur;
    ch.position.set(...s.ch);
    cr.position.set(...s.cr);
    bo.position.set(...s.bolt);
    ca.position.set(4.5 + s.cam[0], s.cam[1], s.cam[2]);
    ca.rotation.y = s.camr;
    fp.position.set(...s.fp);
    rp.position.set(...s.rp);
    bf.position.set(...s.bf);
    sp.position.set(20.3 + s.sp[0], s.sp[1], s.sp[2]);
    setSpring(s.sl);
    sel.rotation.z = (s.sel * Math.PI) / 2;
    ha.rotation.z = -s.ham * 1.42;
    tr.rotation.z = s.trg * 0.2;
    dc.rotation.x = -s.dc * 2.6;
    bc.rotation.x = s.bc * 0.25;
    br.position.y = -s.ret * 0.5;
    sling();
  }
  const hud = (s, v) => [
    `Selector: ${["SAFE", "SEMI", v === "a" ? "AUTO" : "BURST"][Math.round(s.sel)]}`,
    `Hammer: ${s.ham > 0.6 ? "cocked" : "forward"}`,
  ];

  /* ===== steps ===== */
  const X = 9.4;
  const BK = { ch: [X, 0, 0], cr: [X, 0, 0], bf: [X, 0, 0], sp: [X, 0, 0], sl: 18.2 - X, dc: 1 };
  const BO = { cr: Z, bf: Z, sp: Z, sl: 18.2 };
  const FW = { ch: Z, ...BO };
  const chg = (h = 1) => [[0.55, { ...BK, ham: 1 }], [0.3, { ...FW, ham: h }]];
  const pull = (f) => [[0.35, { trg: 1 }], [0.12, { ham: f }]];
  const W = [0.45, {}], rel = [0.7, { trg: 0 }];
  const full = [1, -5, 92, 36, 0.3, 0.16], lay = [1, 3, 94, 44, 0.12, 0.12];
  const fc = [12, -2, 30, 17, 0.35, 0.12], bolt3 = [25, 7, 42, 18, 0.5, 0.3];

  const CLR = [
    { t: "Point in a safe direction, check SAFE", d: "Point the muzzle in a safe direction and confirm the selector is on SAFE. The drill starts with an empty magazine inserted, the bolt forward and the sling attached.", tip: "Finger off the trigger.", hl: ["selector"], lb: "Selector lever", cam: full, fr: [[0.6, {}]] },
    { t: "Remove the magazine", d: "Press the magazine release on the right side and pull the magazine straight down.", hl: ["mag"], lb: "Magazine", cam: [6, -8, 50, 32, 0.4, 0.1], fr: [[0.9, { mag: [0, -14, 0] }], [0.6, { mag: [-16, -14, 6] }]] },
    { t: "Lock the bolt open", d: "Pull the charging handle all the way back, press the bottom of the bolt catch and let the bolt lock to the rear.", hl: ["ch", "catch"], lb: "Charging handle", cam: [12, 0, 40, 20, 0.55, 0.35], fr: [[0.8, BK], [0.4, { bc: 1 }]] },
    { t: "Return the charging handle forward", d: "Push the charging handle forward until it latches. The bolt stays back.", tip: "Easy to forget: the charging handle goes forward before you inspect.", hl: ["ch"], lb: "Charging handle", cam: [12, 0, 40, 20, 0.55, 0.35], fr: [[0.7, { ch: Z }]] },
    { t: "Check the receiver and chamber", d: "Look through the ejection port: receiver and chamber must be free of ammunition.", hl: ["dust"], lb: "Ejection port", cam: [7, 0, 24, 12, 2.6, 0.3], fr: [[1, {}]] },
    { t: "Release the bolt forward", d: "Press the top of the bolt catch. The bolt goes forward and the hammer stays cocked.", tip: "Keep it on SAFE.", hl: ["catch"], lb: "Bolt catch", cam: [10, -2, 34, 18, 0.45, 0.15], fr: [[0.4, { bc: 0 }], [0.25, BO]] },
  ];
  const DIS = [
    { t: "Push the takedown pin", d: "Push the rear pin from left to right until it stops. It stays captive in the receiver. This view is from the right side, where the pin comes out.", hl: ["takedown"], lb: "Takedown pin", cam: [15, -2, 26, 14, 2.5, 0.2], fr: [[0.8, { td: -1.9 }]] },
    { t: "Pivot the upper receiver", d: "Swing the upper receiver open around the pivot pin, like a hinge.", hl: ["upper"], lb: "Upper receiver", cam: [2, 0, 96, 44, 0.25, 0.12], fr: [[1.1, { ur: 0.62 }]] },
    { t: "Push the pivot pin, separate the receivers", d: "Push the front pin and lift the upper away from the lower. The sling still connects the two halves.", tip: "Leave the sling and the optic on.", hl: ["pivot", "upper"], lb: "Pivot pin", cam: lay, fr: [[0.7, { pv: -1.9 }], [0.9, { up: [0, 9, 0] }], [0.8, { up: [0, 14, 0], ur: 0 }]] },
    { t: "Remove the bolt carrier group", d: "Pull the charging handle back a few centimetres, grip the bolt carrier and pull the whole group out of the rear.", hl: ["carrier"], lb: "Bolt carrier group", cam: [22, 12, 58, 26, 0.35, 0.2], fr: [[0.7, { ch: [6, 0, 0], cr: [6, 0, 0], dc: 1 }], [1, { cr: [24, 0, 0] }], [0.5, { cr: [24, -5, 0] }]] },
    { t: "Remove the charging handle", d: "Pull it back until its lugs line up with the cutouts in the upper, lower it, then pull it out of the rear.", hl: ["ch"], lb: "Charging handle", cam: [24, 14, 54, 24, 0.35, 0.2], fr: [[0.5, { ch: [7, 0, 0] }], [0.4, { ch: [7, -0.7, 0] }], [0.9, { ch: [25, -0.7, 0] }], [0.5, { ch: [25, 2.5, 0] }]] },
    { t: "Remove the firing pin retaining pin", d: "Pull the thin pin out of the left side of the bolt carrier.", tip: "Do not spread its legs. It is the easiest part to lose: put it down on the poncho.", hl: ["rp"], lb: "Firing pin retaining pin", cam: bolt3, fr: [[0.8, { rp: [0, 0, 5] }], [0.8, { rp: [-13.3, -4, 2] }]] },
    { t: "Remove the firing pin", d: "Tip the carrier rear-end down and let the firing pin slide out of the back.", hl: ["fp"], lb: "Firing pin", cam: [28, 7, 46, 18, 0.35, 0.22], fr: [[0.9, { fp: [13, 0, 0] }], [0.4, { fp: [13, -4, 3] }], [0.8, { fp: [-16, -4, 0] }]] },
    { t: "Rotate and remove the bolt cam pin", d: "Push the bolt into the carrier, turn the cam pin a quarter turn and lift it out.", tip: "Without the quarter turn it hits the carrier key.", hl: ["cam"], lb: "Bolt cam pin", cam: [27, 9, 26, 13, 0.6, 0.45], fr: [[0.7, { camr: Math.PI / 2 }], [0.7, { cam: [0, 3, 0] }], [0.4, { cam: [-9, 3, 0] }], [0.4, { cam: [-9.5, -2.2, 0] }]] },
    { t: "Remove the bolt", d: "Pull the bolt out of the front of the carrier. For the ESB you stop here: the extractor is not on the list of separated parts.", hl: ["bolt"], lb: "Bolt", cam: bolt3, fr: [[0.8, { bolt: [-9, 0, 0] }], [0.6, { bolt: [-16, -1, 0] }]] },
    { t: "Remove the buffer and action spring", d: "On the lower: push the buffer back slightly, press the buffer retainer down and ease both parts out of the front.", tip: "Control them with your hand: the spring is under tension.", hl: ["buffer", "retainer"], lb: "Buffer", cam: [8, -1, 60, 24, 0.4, 0.3], fr: [[0.4, { bf: [1, 0, 0], sp: [1, 0, 0], sl: 17.2 }], [0.4, { ret: 1 }], [1, { bf: [-14, 0.6, 0], sp: [-14, 0.6, 0], sl: 24 }], [0.3, { ret: 0 }], [0.7, { bf: [-42.3, 4, 0], sp: [-42.3, 4, 0] }]] },
    { t: "Separate the buffer and spring", d: "Pull the buffer out of the action spring.", hl: ["buffer", "spring"], lb: "Buffer", cam: [-15, 4, 52, 20, 0.25, 0.15], fr: [[0.9, { bf: [-53.5, 4, 0] }]] },
    { t: "Lay out all parts, return to standing", d: "Check: upper and lower (joined by the sling), charging handle, bolt carrier, bolt, firing pin, cam pin, retaining pin, buffer and spring. Time stops when you are standing with everything on the surface.", tip: "2022 standard: 2:30, clear included.", hl: [], cam: lay, fr: [[0.6, {}]] },
  ];
  const ASM = [
    { t: "Install the action spring and buffer", d: "Fit the spring on the buffer, slide both into the tube and push until the buffer passes the retainer.", tip: "The retainer must pop up and hold the buffer.", hl: ["buffer", "spring"], lb: "Buffer + spring", cam: [4, 0, 72, 26, 0.35, 0.25], fr: [[0.8, { bf: [-42.3, 4, 0] }], [0.8, { bf: [-14, 0.6, 0], sp: [-14, 0.6, 0] }], [0.3, { ret: 1 }], [1, { bf: [1, 0, 0], sp: [1, 0, 0], sl: 17.2 }], [0.3, { ret: 0 }], [0.2, { bf: Z, sp: Z, sl: 18.2 }]] },
    { t: "Insert the bolt into the carrier", d: "It goes in from the front, extractor on the right side, with the cam pin hole lined up with the slot in the carrier.", hl: ["bolt"], lb: "Bolt", cam: bolt3, fr: [[0.7, { bolt: [-9, 0, 0] }], [0.8, { bolt: Z }]] },
    { t: "Install the bolt cam pin, rotate 1/4 turn", d: "Drop the cam pin in from the top and turn it a quarter turn to open the path for the firing pin.", tip: "DANGER: never assemble without the cam pin. The rifle can explode when fired.", hl: ["cam"], lb: "Bolt cam pin", cam: [27, 9, 26, 13, 0.6, 0.45], fr: [[0.4, { cam: [-9, 3, 0] }], [0.4, { cam: [0, 3, 0] }], [0.7, { cam: Z }], [0.7, { camr: 0 }]] },
    { t: "Install the firing pin", d: "Insert it from the rear of the carrier and seat it fully.", hl: ["fp"], lb: "Firing pin", cam: [28, 7, 46, 18, 0.35, 0.22], fr: [[0.8, { fp: [13, -4, 3] }], [0.4, { fp: [13, 0, 0] }], [0.9, { fp: Z }]] },
    { t: "Install the retaining pin", d: "Insert it from the left so it passes behind the firing pin collar.", tip: "Test it: turn the bolt face up. The firing pin must not fall out.", hl: ["rp"], lb: "Firing pin retaining pin", cam: bolt3, fr: [[0.8, { rp: [0, 0, 5] }], [0.8, { rp: Z }]] },
    { t: "Pull the bolt forward", d: "Extend the bolt before the carrier goes into the upper.", tip: "With the bolt retracted the group will not go in.", hl: ["bolt"], lb: "Bolt extended", cam: bolt3, fr: [[0.7, { bolt: [-0.9, 0, 0], cam: [-0.9, 0, 0] }]] },
    { t: "Install the charging handle", d: "Insert it from the rear, raise it until its lugs enter the cutouts, and push it part of the way forward.", hl: ["ch"], lb: "Charging handle", cam: [24, 14, 54, 24, 0.35, 0.2], fr: [[0.4, { ch: [25, -0.7, 0] }], [0.9, { ch: [7, -0.7, 0] }], [0.4, { ch: [7, 0, 0] }]] },
    { t: "Install the bolt carrier group", d: "The carrier key rides in the channel under the charging handle. Push both in together, all the way.", hl: ["carrier", "ch"], lb: "Bolt carrier group", cam: [22, 12, 58, 26, 0.35, 0.2], fr: [[0.5, { cr: [24, 0, 0] }], [0.9, { cr: [7, 0, 0] }], [0.8, { ch: Z, cr: Z, bolt: Z, cam: Z }]] },
    { t: "Join the receivers, push in the pivot pin", d: "Line up the front of the upper with the lower and push the pivot pin back in.", hl: ["pivot", "upper"], lb: "Pivot pin", cam: lay, fr: [[0.8, { up: [0, 9, 0], ur: 0.62 }], [0.9, { up: Z }], [0.7, { pv: 0 }]] },
    { t: "Close the upper, push in the takedown pin", d: "Hammer cocked and selector on SAFE. Close the upper and push the takedown pin until it is flush.", tip: "Go straight into the functions check: the clock is still running.", hl: ["takedown"], lb: "Takedown pin", cam: [8, -1, 52, 26, 0.45, 0.18], fr: [[1, { ur: 0 }], [0.7, { td: 0 }]] },
  ];
  const FC = (v) => [
    { t: "SAFE: charge, pull the trigger", d: "Selector on SAFE. Pull the charging handle and let it go. Pull the trigger: the hammer must not fall.", hl: ["trigger", "selector"], lb: "Must not fall", cam: fc, fr: [...chg(), W, [0.5, { trg: 0.25 }], W, [0.3, { trg: 0 }]] },
    { t: "SEMI: pull the trigger", d: "Move to SEMI and pull the trigger. The hammer must fall. Do not release the trigger.", hl: ["hammer", "selector"], lb: "Falls", cam: fc, fr: [[0.5, { sel: 1 }], W, ...pull(0), W] },
    { t: "Hold the trigger, charge the weapon", d: "With the trigger still held to the rear, pull the charging handle and let it go.", hl: ["ch", "trigger"], lb: "Trigger held back", cam: [13, -1, 36, 20, 0.35, 0.15], fr: [...chg(), W] },
    { t: "Slowly release the trigger, hear the click", d: "Let the trigger all the way forward slowly. You must hear the click of the reset.", hl: ["trigger"], lb: "Click", cam: fc, fr: [[1.4, { trg: 0 }]] },
    { t: "Pull the trigger again", d: "The hammer must fall again. That completes the SEMI check.", hl: ["hammer"], lb: "Falls", cam: fc, fr: [...pull(0), W, rel] },
    ...(v === "a"
      ? [
          { t: "AUTO: charge, squeeze the trigger", d: "Charge the weapon, move to AUTO and squeeze the trigger: the hammer must fall. Hold it.", hl: ["hammer", "selector"], lb: "Falls", cam: fc, fr: [...chg(), [0.6, { sel: 2 }], W, ...pull(0), W] },
          { t: "Hold, recock, release, squeeze", d: "With the trigger back, pull and release the charging handle. Let the trigger all the way out and squeeze again: this time the hammer must NOT fall.", tip: "On AUTO the hammer already went down with the bolt, so it does not fall again.", hl: ["hammer"], lb: "Does not fall again", cam: fc, fr: [...chg(0), W, rel, W, [0.4, { trg: 1 }], W, rel] },
        ]
      : [
          { t: "BURST: charge, squeeze the trigger", d: "Charge the weapon, move to BURST and squeeze the trigger: the hammer must fall. Hold it.", hl: ["hammer", "selector"], lb: "Falls", cam: fc, fr: [...chg(), [0.6, { sel: 2 }], W, ...pull(0), W] },
          { t: "Hold the trigger, charge three times", d: "Keep the trigger back the whole time. Pull and release the charging handle three times.", tip: "It is three. Count out loud.", hl: ["ch", "trigger"], lb: "3 times", cam: [13, -1, 36, 20, 0.35, 0.15], fr: [...chg(0), W, ...chg(0), W, ...chg(1), W] },
          { t: "Release, squeeze again", d: "Let the trigger all the way out and squeeze again. The hammer must fall.", hl: ["hammer"], lb: "Falls", cam: fc, fr: [rel, W, ...pull(0), W, rel] },
        ]),
    { t: "Charge, place on SAFE, close the dust cover", d: "Pull and release the charging handle, place the selector on SAFE and close the dust cover on the right side.", tip: "The dust cover is the last item. 2022 standard: 2:30, assembly included.", hl: ["dust", "selector"], lb: "Dust cover", cam: [9, -1, 40, 20, 2.6, 0.2], fr: [...chg(), [0.5, { sel: 0 }], W, [0.6, { dc: 0 }]] },
  ];
  const src = (l) => l.map((s) => ({ src: SRC, ...s }));

  return {
    title: "M4 / M4A1 Carbine",
    variants: [["a", "M4A1 (AUTO)"], ["b", "M4 (BURST)"]],
    BASE, apply, hud, full, lay,
    phases: (v) => [
      ["Clear", src(CLR)],
      ["Disassemble", src(DIS)],
      ["Assemble", src(ASM)],
      ["Functions check", src(FC(v)).map((s) => ({ ...s, x: true }))],
    ],
    shell: ["lower", "upper"],
    deep: ["carrier"],
    spread: (s) => s.up[1] > 1,
    limits: [150, 150],
    standard: "2022 standard.",
    notes: [NOTE_2026],
  };
}

export const NOTE_2026 =
  'The ESB standard changed on 1 OCT 2026 (USAARMS Pam 672-9) and its GO/NO-GO measures are CUI, so they are not shown here. According to the <a href="https://esbguide.com/changes-2026" rel="noopener">ESB Guide</a>, the 12-mile foot march is now the final event, with nothing required after it. Confirm steps and times with your test board. Simplified model, not to exact scale.';
