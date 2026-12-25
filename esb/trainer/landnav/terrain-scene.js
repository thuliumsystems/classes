/**
 * terrain-scene.js — the training area in 3D: a map sheet that rises into ground.
 *
 * State: m   0 flat map … 1 full relief          g  0 map skin … 1 real ground
 *        cut n coordinate of the front face (0 = whole block)
 *        w   water level in meters, wa water opacity        ar arrows and soldier 0…1       mk strength of the red marks
 */
import * as T from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { SIZE, FLOOR, INTERVAL, INDEX, FEATURES, height, step as walk, noise } from "./ground.js";
import { G, makeGrid, gridAt, slopeAt, contours, paintMap, paintGround, isWood, sheet } from "./contours.js";

export const VE = 1.5; // heights are drawn 1.5 times taller so relief reads on a phone
const U = 0.1; // 1 scene unit = 10 m
const HALF = SIZE / 2;
export const X = (x) => (x - HALF) * U, Z = (n) => (HALF - n) * U, Y = (h) => (h - FLOOR) * U;
const HIGH = 0xf07a1c, LOW = 0x1f7fe0;

export const BASE = { m: 1, g: 0, cut: 0, w: FLOOR, wa: 0, ar: 0, mk: 1 };

export function makeTerrain({ R, S }) {
  const z = makeGrid(), lines = contours(z);
  const at = (x, n) => gridAt(z, x, n);
  const W = G + 1, cell = SIZE / G;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const junk = [];
  const keep = (o) => (junk.push(o), o);
  R.localClippingEnabled = true;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false;

  const hemi = new T.HemisphereLight(0xe8f0ff, 0x8a7a5c, 1.7), sun = new T.DirectionalLight(0xfff0d6, 2.6);
  sun.position.set(-150, 135, 95);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 10, far: 420 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.5;
  S.add(hemi, sun);

  const group = new T.Group(); // scaled in Y to raise or flatten everything at once
  S.add(group);
  const plane = new T.Plane(new T.Vector3(0, 0, -1), Z(0));

  /* ---------- ground ---------- */
  const geo = keep(new T.BufferGeometry()), pos = new Float32Array(W * W * 3), uv = new Float32Array(W * W * 2), idx = new Uint32Array(G * G * 6);
  for (let j = 0, k = 0; j < W; j++)
    for (let i = 0; i < W; i++, k++) {
      pos.set([X(i * cell), Y(z[k]), Z(j * cell)], k * 3);
      uv.set([i / G, j / G], k * 2);
    }
  for (let j = 0, o = 0; j < G; j++)
    for (let i = 0; i < G; i++, o += 6) {
      const a = j * W + i;
      idx.set([a, a + 1, a + W + 1, a, a + W + 1, a + W], o);
    }
  geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
  geo.setIndex(new T.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const tex = (c) => {
    const t = keep(new T.CanvasTexture(c));
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
    return t;
  };
  const px = Math.min(small ? 2048 : 3072, R.capabilities.maxTextureSize);
  const mapTex = tex(paintMap(z, lines, px)), groundTex = tex(paintGround(z, 1024));
  const mark = sheet(2048), markTex = tex(mark.c);
  const uni = { tGround: { value: groundTex }, tMark: { value: markTex }, uG: { value: 0 }, uMark: { value: 0 } };
  const mat = keep(new T.MeshStandardMaterial({ map: mapTex, roughness: 1, metalness: 0, clippingPlanes: [plane] }));
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tGround, tMark; uniform float uG, uMark;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(tGround, vMapUv).rgb, uG);
        vec4 mk = texture2D(tMark, vMapUv);
        diffuseColor.rgb = mix(diffuseColor.rgb, mk.rgb, mk.a * uMark);`);
  };
  const land = new T.Mesh(geo, mat);
  land.castShadow = land.receiveShadow = true;
  group.add(land);

  /* ---------- sides of the block, with one line per contour interval ---------- */
  const strata = document.createElement("canvas");
  strata.width = 8; strata.height = 1024;
  {
    const g = strata.getContext("2d"), top = 300, y = (h) => 1024 - ((h - FLOOR) / (top - FLOOR)) * 1024;
    const gr = g.createLinearGradient(0, 0, 0, 1024);
    gr.addColorStop(0, "#b08c5e"); gr.addColorStop(0.55, "#94724a"); gr.addColorStop(1, "#6d5238");
    g.fillStyle = gr; g.fillRect(0, 0, 8, 1024);
    for (let h = FLOOR; h <= top; h += INTERVAL) { g.fillStyle = h % INDEX ? "rgba(255,240,210,.45)" : "rgba(255,246,226,.95)"; const t = h % INDEX ? 2 : 5; g.fillRect(0, y(h) - t / 2, 8, t); }
  }
  const sideMat = keep(new T.MeshStandardMaterial({ map: tex(strata), roughness: 1, side: T.DoubleSide, clippingPlanes: [plane] }));
  const frontMat = keep(new T.MeshStandardMaterial({ map: sideMat.map, roughness: 1, side: T.DoubleSide }));
  const wall = (path, material) => {
    const g = keep(new T.BufferGeometry()), p = new Float32Array(path.length * 6), t = new Float32Array(path.length * 4), id = [];
    g.setAttribute("position", new T.BufferAttribute(p, 3));
    g.setAttribute("uv", new T.BufferAttribute(t, 2));
    for (let i = 0; i < path.length - 1; i++) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(id);
    const fill = (pts) => {
      pts.forEach(([x, n], i) => {
        const h = at(x, n);
        p.set([X(x), 0, Z(n), X(x), Y(h), Z(n)], i * 6);
        t.set([0, 0, 0, (h - FLOOR) / (300 - FLOOR)], i * 4);
      });
      g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
    };
    fill(path);
    const mesh = new T.Mesh(g, material);
    group.add(mesh);
    return fill;
  };
  const edge = (f) => Array.from({ length: W }, (_, i) => f(i * cell));
  wall(edge((v) => [v, SIZE]), sideMat); wall(edge((v) => [0, v]), sideMat); wall(edge((v) => [SIZE, v]), sideMat);
  const front = wall(edge((v) => [v, 0]), frontMat);

  /* ---------- trees ---------- */
  const spots = [];
  for (let i = 0; i < 9000 && spots.length < (small ? 1300 : 2000); i++) {
    const r = (a) => { const s = Math.sin(i * 12.9898 + a * 78.233) * 43758.5453; return s - Math.floor(s); };
    const x = r(1) * SIZE, n = r(2) * SIZE;
    if (isWood(z, x, n)) spots.push([x, n, r(3), r(4)]);
  }
  const ball = new T.IcosahedronGeometry(1, 3);
  ball.deleteAttribute("normal"); ball.deleteAttribute("uv");
  const crown = keep(mergeVertices(ball, 1e-3)), cp = crown.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(cp, i), k = 0.78 + 0.42 * noise(v.x * 2.6 + 9, v.y * 2.6 + v.z * 3.3 + 9);
    cp.setXYZ(i, v.x * k * 0.62, v.y * k * 0.72 + 0.95, v.z * k * 0.62);
  }
  crown.computeVertexNormals();
  const uGrow = { value: 0 };
  const treeMat = keep(new T.MeshStandardMaterial({ roughness: 1, clippingPlanes: [plane] }));
  treeMat.onBeforeCompile = (s) => {
    s.uniforms.uGrow = uGrow;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uGrow;").replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed *= uGrow;");
  };
  const trees = new T.InstancedMesh(crown, treeMat, spots.length);
  {
    const o = new T.Object3D(), c = new T.Color();
    spots.forEach(([x, n, a, b], i) => {
      o.position.set(X(x), Y(at(x, n)) - 0.08, Z(n));
      o.rotation.y = a * 6.28;
      o.scale.set(1.15 + b * 0.7, (1.2 + a * 0.8) / VE * 1.15, 1.15 + b * 0.7);
      o.updateMatrix();
      trees.setMatrixAt(i, o.matrix);
      trees.setColorAt(i, c.setHSL(0.21 + a * 0.06, 0.32 + b * 0.12, 0.2 + b * 0.1));
    });
  }
  trees.castShadow = true;
  trees.frustumCulled = false;
  group.add(trees);

  /* ---------- water, used to trace one elevation ---------- */
  const waterMat = keep(new T.MeshStandardMaterial({ color: 0x3f8fc4, roughness: 0.15, transparent: true, opacity: 0, depthWrite: false, clippingPlanes: [plane] }));
  const water = new T.Mesh(keep(new T.PlaneGeometry(SIZE * U - 0.1, SIZE * U - 0.1).rotateX(-Math.PI / 2)), waterMat);
  water.renderOrder = 2;
  group.add(water);

  /* ---------- soldier and arrows ---------- */
  const man = new T.Group();
  {
    const cloth = keep(new T.MeshStandardMaterial({ color: 0x5b6140, roughness: 1 })), dark = keep(new T.MeshStandardMaterial({ color: 0x3b3f2b, roughness: 1 })), skin = keep(new T.MeshStandardMaterial({ color: 0xb98a63, roughness: 1 }));
    const add = (g, m, x, y, zz, rx = 0, rz = 0) => { const o = new T.Mesh(keep(g), m); o.position.set(x, y, zz); o.rotation.set(rx, 0, rz); o.castShadow = true; man.add(o); };
    add(new T.CapsuleGeometry(0.085, 0.62, 4, 10), cloth, -0.1, 0.42, 0); add(new T.CapsuleGeometry(0.085, 0.62, 4, 10), cloth, 0.1, 0.42, 0);
    add(new T.CapsuleGeometry(0.19, 0.38, 6, 14), cloth, 0, 1.12, 0);
    add(new T.CapsuleGeometry(0.06, 0.4, 4, 8), cloth, -0.27, 1.12, -0.08, 0.5, -0.12); add(new T.CapsuleGeometry(0.06, 0.4, 4, 8), cloth, 0.27, 1.12, -0.08, 0.5, 0.12);
    add(new T.SphereGeometry(0.115, 16, 12), skin, 0, 1.58, 0);
    add(new T.SphereGeometry(0.155, 18, 10, 0, 6.3, 0, 1.75), dark, 0, 1.6, 0);
    add(new T.BoxGeometry(0.36, 0.5, 0.2), dark, 0, 1.18, 0.24);
  }
  man.visible = false;
  S.add(man);
  const arrowMat = { up: keep(new T.MeshBasicMaterial({ color: HIGH, side: T.DoubleSide, transparent: true })), down: keep(new T.MeshBasicMaterial({ color: LOW, side: T.DoubleSide, transparent: true })) };
  const arrows = new T.Group();
  group.add(arrows);
  /** A flat arrow that lies on the ground from (x, n) along azimuth az. */
  function arrow([x, n], az, len, kind) {
    const N = 26, from = Math.min(len * 0.16, 20), p = [], id = [], half = Math.min(11, len * 0.1), head = Math.min(34, len * 0.3), sideAz = az + 90;
    for (let i = 0; i <= N; i++) {
      const d = from + ((len - from) * i) / N, rest = len - d, w = rest < head ? (rest / head) * half * 2.3 : half;
      for (const s of [-1, 0, 1]) {
        const q = walk(...walk(x, n, az, d), sideAz, w * s);
        p.push(X(q[0]), Y(Math.max(at(...q), at(...walk(x, n, az, d)) - 3)) + 0.42, Z(q[1]));
      }
      if (i < N) { const a = i * 3; id.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setIndex(id);
    const o = new T.Mesh(g, arrowMat[kind]);
    o.renderOrder = 3;
    o.userData.count = id.length;
    arrows.add(o);
  }

  /* ---------- marks painted over map and ground alike ---------- */
  function paintMark(list) {
    const { g, X: mx, Y: my, k, trace } = mark;
    g.clearRect(0, 0, mark.c.width, mark.c.width);
    for (const q of list) {
      g.save();
      if (q.area) {
        const [x, n, a, b, az] = q.area;
        g.beginPath();
        g.ellipse(mx(x), my(n), a * k, b * k, ((az - 90) * Math.PI) / 180, 0, 7);
        if (q.ring) { g.strokeStyle = "#fff"; g.lineWidth = 15 * k; g.stroke(); g.strokeStyle = "#d8290e"; g.lineWidth = 9 * k; g.stroke(); }
        else {
          g.fillStyle = q.fill ?? "rgba(255,96,30,.26)"; g.fill(); g.clip();
          g.lineCap = g.lineJoin = "round";
          for (const l of lines) { g.strokeStyle = q.line ?? "#c3200a"; g.lineWidth = (l.index ? 8 : 5) * (q.thin ? 0.4 : 1) * k; trace(l.pts, l.closed); g.stroke(); }
        }
      }
      if (q.levels) for (const l of lines) if (q.levels(l)) { g.strokeStyle = q.line ?? "#d8290e"; g.lineWidth = (q.width ?? 9) * k; g.lineCap = g.lineJoin = "round"; trace(l.pts, l.closed); g.stroke(); }
      if (q.path) { g.strokeStyle = "#fff"; g.lineCap = g.lineJoin = "round"; g.lineWidth = 17 * k; trace(q.path); g.stroke(); g.strokeStyle = q.line ?? "#d8290e"; g.lineWidth = 11 * k; trace(q.path); g.stroke(); }
      if (q.dot) { g.beginPath(); g.arc(mx(q.dot[0]), my(q.dot[1]), 17 * k, 0, 7); g.fillStyle = "#fff"; g.fill(); g.beginPath(); g.arc(mx(q.dot[0]), my(q.dot[1]), 12 * k, 0, 7); g.fillStyle = q.line ?? "#d8290e"; g.fill(); }
      g.restore();
    }
    markTex.needsUpdate = true;
  }
  let power = 0; // fade of the current marks, multiplied by the state's mk
  let want = [], shown = [], stand = null, cur = { ...BASE };
  /** What to point at: marks = list for paintMark, stand = { at, up, down, reach } or null. */
  function point(marks = [], st = null) {
    want = marks;
    stand = st;
    arrows.children.forEach((o) => o.geometry.dispose());
    arrows.clear();
    if (st) { for (const a of st.up) arrow(st.at, a, st.reach, "up"); for (const a of st.down) arrow(st.at, a, st.reach, "down"); }
    apply(cur);
  }
  /** Fades marks in and out. Returns true while something is still changing. */
  function tick(dt) {
    if (want !== shown) {
      power = Math.max(power - dt * 6, 0);
      if (!power || !shown.length) { shown = want; paintMark(shown); power = 0; }
      uni.uMark.value = power * cur.mk;
      return true;
    }
    if (!shown.length || power >= 1) return false;
    power = Math.min(power + dt * 3, 1);
    uni.uMark.value = power * cur.mk;
    return true;
  }

  let lastCut = -1;
  function apply(s) {
    const lift = cur.m !== s.m || cur.cut !== s.cut || cur.g !== s.g;
    cur = s;
    const sy = Math.max(s.m, 0.004) * VE;
    group.scale.y = sy;
    uni.uG.value = s.g;
    uni.uMark.value = power * s.mk;
    if (s.cut !== lastCut) {
      lastCut = s.cut;
      front(edge((v) => [v, s.cut]));
    }
    plane.constant = Z(s.cut) + 0.01;
    uGrow.value = s.g * Math.min(s.m * 1.4, 1);
    trees.visible = uGrow.value > 0.01;
    water.visible = s.wa > 0.01;
    water.position.y = Y(s.w);
    waterMat.opacity = s.wa * 0.72;
    arrows.visible = s.ar > 0.01;
    arrows.children.forEach((o) => o.geometry.setDrawRange(0, Math.ceil((o.userData.count / 12) * Math.min(s.ar, 1)) * 12));
    man.visible = !!stand && s.ar > 0.01;
    if (lift) R.shadowMap.needsUpdate = true;
  }
  /** Point on the ground in scene space for state s. */
  const spot = (x, n, up = 0, s = cur) => new T.Vector3(X(x), (Y(at(x, n)) + 0) * Math.max(s.m, 0.004) * VE + up, Z(n));
  function frame(C) {
    if (!man.visible) return;
    man.position.copy(spot(...stand.at));
    man.scale.setScalar(Math.min(C.position.distanceTo(man.position) * 0.034, 7) * Math.min(cur.ar, 1));
    man.rotation.y = Math.atan2(C.position.x - man.position.x, C.position.z - man.position.z) + 0.5;
  }

  const ray = new T.Raycaster();
  /** Map coordinates under a screen point, or null. */
  function pick(ndc, C) {
    ray.setFromCamera(ndc, C);
    const hit = ray.intersectObject(land)[0];
    return hit ? [hit.point.x / U + HALF, HALF - hit.point.z / U] : null;
  }

  /** Camera: { at: [x, n], w, h (meters that must fit), look: azimuth you face, el: degrees above the ground } or { eye, look }. */
  function view(c, s, C) {
    if (c.eye) {
      const p = spot(...c.eye, 3, s), far = walk(...c.eye, c.look, 150), t = spot(Math.min(Math.max(far[0], 0), SIZE), Math.min(Math.max(far[1], 0), SIZE), 1, s);
      t.y = p.y + Math.min(Math.max(t.y - p.y, -5), 5);
      return { t, p };
    }
    const f = Math.tan((C.fov * Math.PI) / 360), el = (c.el * Math.PI) / 180, w = c.w * U, h = (c.h ?? c.w * 0.62) * U;
    const r = Math.max(h / 2 / f, w / 2 / (f * C.aspect)) * 1.04 + 2, a = (-c.look * Math.PI) / 180, t = spot(...c.at, 0, s);
    return { t, p: new T.Vector3(t.x + r * Math.sin(a) * Math.cos(el), t.y + r * Math.sin(el), t.z + r * Math.cos(a) * Math.cos(el)) };
  }
  const floorAt = (p) => (Math.abs(p.x) < HALF * U && Math.abs(p.z) < HALF * U ? spot(p.x / U + HALF, HALF - p.z / U).y : 0) + 1.2;

  return {
    z, lines, at, height, group, apply, tick, frame, point, pick, view, spot, floorAt,
    slope: (x, n, d) => slopeAt(z, x, n, d),
    dispose() {
      arrows.children.forEach((o) => o.geometry.dispose());
      trees.dispose();
      sun.dispose();
      junk.forEach((o) => o.dispose());
    },
  };
}
/** Arrows and marks for one of the ten features. */
export const showFeature = (id) => ({ marks: [{ area: [...FEATURES[id].at, ...FEATURES[id].r], thin: id === "cliff" }], stand: FEATURES[id] });
