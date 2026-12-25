/**
 * compass-scene.js — a lensatic compass and the horizon around the person holding it.
 *
 * The compass stays put and faces -Z; turning your body turns the world and the floating dial.
 * State: hdg  azimuth you face       bez  luminous line on the bezel, degrees clockwise from the index line
 *        cov  cover, 0 closed … 90 up … 180 flat     eye  eyepiece, 0 folded … 90 upright
 *        nt   0 day … 1 night        ins  dial close-up in the corner
 */
import * as T from "three";
import { noise } from "./ground.js";

export const BASE = { hdg: 20, bez: 150, cov: 180, eye: 90, nt: 0, ins: 0 };
export const TARGETS = { tower: ["Water tower", 68], mast: ["Radio mast", 135], tree: ["Lone tree", 213], barn: ["Barn", 316] };
const RAD = Math.PI / 180, LUM = 0xb9ff8a;

function rounded(w, h, r, x = 0, y = 0) {
  const s = new T.Shape(), a = x - w / 2, b = y - h / 2;
  s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.absarc(a + w - r, b + r, r, -Math.PI / 2, 0);
  s.lineTo(a + w, b + h - r); s.absarc(a + w - r, b + h - r, r, 0, Math.PI / 2);
  s.lineTo(a + r, b + h); s.absarc(a + r, b + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(a, b + r); s.absarc(a + r, b + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

function dialCanvas(lum) {
  const c = document.createElement("canvas"), N = 1024;
  c.width = c.height = N;
  const g = c.getContext("2d"), m = N / 2;
  g.fillStyle = lum ? "#000" : "#efe9d6"; g.fillRect(0, 0, N, N);
  g.translate(m, m); g.textAlign = "center"; g.textBaseline = "middle";
  const at = (deg, r, f) => { g.save(); g.rotate(deg * RAD); g.translate(0, -r); f(); g.restore(); };
  if (!lum) {
    for (let k = 0; k < 320; k++) at((k * 360) / 320, 506, () => { g.fillStyle = "#1a1a1a"; const long = k % 10 === 0 ? 34 : k % 5 === 0 ? 24 : 15; g.fillRect(-1.6, 0, 3.2, long); });
    g.font = '600 30px "Public Sans", sans-serif';
    for (let k = 2; k <= 64; k += 2) at((k * 100 * 360) / 6400, 452, () => { g.fillStyle = "#1a1a1a"; g.fillText(k, 0, 0); });
    for (let d = 0; d < 360; d += 1) at(d, 424, () => { g.fillStyle = "#c01c0c"; const long = d % 10 === 0 ? 34 : d % 5 === 0 ? 26 : 13; g.fillRect(d % 5 ? -1 : -2.2, 0, d % 5 ? 2 : 4.4, long); });
    g.font = '700 44px "Public Sans", sans-serif';
    for (let d = 20; d < 360; d += 20) at(d, 358, () => { g.fillStyle = "#c01c0c"; g.fillText(d, 0, 0); });
  }
  g.fillStyle = lum ? "#fff" : "#8fae5d";
  at(0, 392, () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(58, 118); g.lineTo(-58, 118); g.closePath(); g.fill(); if (!lum) { g.strokeStyle = "#1a1a1a"; g.lineWidth = 5; g.stroke(); } });
  g.font = '700 112px "Saira Semi Condensed", "Arial Narrow", sans-serif';
  for (const [d, t] of [[90, "E"], [270, "W"]]) at(d, 252, () => { g.fillText(t, 0, 0); if (!lum) { g.strokeStyle = "#1a1a1a"; g.lineWidth = 3; g.strokeText(t, 0, 0); } });
  return c;
}

export function makeCompass({ R, S, env, stage }) {
  const junk = [], keep = (o) => (junk.push(o), o);
  const e = keep(env());
  S.environment = e.texture;
  const std = (o) => keep(new T.MeshStandardMaterial(o));
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;

  const sun = new T.DirectionalLight(0xfff0d8, 2.4), fill = new T.HemisphereLight(0xdbe8f4, 0x6b6447, 0.6), warm = new T.Color(0xdbe8f4), moon = new T.Color(0x4c6c9c);
  sun.position.set(-14, 30, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 5, far: 70 });
  sun.shadow.bias = -0.0008;
  S.add(sun, fill);
  const sky = new T.Color(), DAY = new T.Color(0xbdd3e2), NIGHT = new T.Color(0x0a1018);
  S.background = sky;
  S.fog = new T.Fog(sky, 380, 1500);

  /* ---------- compass: every part is a group whose meshes share a material of their own ---------- */
  const P = {}, looks = new Map(), body = new T.Group();
  S.add(body);
  const part = (name, parent = body) => { const g = new T.Group(); parent.add(g); P[name] = g; return g; };
  const put = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new T.Mesh(keep(geo), mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    m.castShadow = !mat.transparent; m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const olive = () => std({ color: 0x4c5236, roughness: 0.62, metalness: 0.15 }), black = () => std({ color: 0x1b1c1a, roughness: 0.55, metalness: 0.2 });
  const glow = std({ color: 0x9cbf6c, roughness: 0.5, emissive: LUM, emissiveIntensity: 0 });
  // extrude a flat outline (x, z) upward by h
  const slab = (shape, h, bevel = 0.07) => new T.ExtrudeGeometry(shape, { depth: h - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 28 }).rotateX(-Math.PI / 2).translate(0, bevel, 0);

  const base = part("base");
  {
    const s = rounded(5.7, 6.7, 1.1), h = new T.Path();
    h.absarc(0, 0, 2.28, 0, Math.PI * 2, true);
    s.holes.push(h);
    const m = olive();
    put(base, slab(s, 1.15), m);
    put(base, new T.CylinderGeometry(2.4, 2.4, 0.14, 48), black(), 0, 0.12, 0);
    // front hinge and the eyepiece hinge
    for (const x of [-1.9, 1.9]) put(base, new T.CylinderGeometry(0.26, 0.26, 1.2, 18).rotateZ(Math.PI / 2), m, x, 1.05, -3.4);
    for (const x of [-1.15, 1.15]) put(base, new T.BoxGeometry(0.35, 0.55, 0.6), m, x, 1.2, 3.05);
  }
  const dial = part("dial");
  const dialTex = keep(new T.CanvasTexture(dialCanvas(false))), lumTex = keep(new T.CanvasTexture(dialCanvas(true)));
  dialTex.colorSpace = lumTex.colorSpace = T.SRGBColorSpace;
  dialTex.anisotropy = 16;
  const dialMat = std({ map: dialTex, roughness: 0.75, emissive: LUM, emissiveMap: lumTex, emissiveIntensity: 0, envMapIntensity: 0.6 });
  put(dial, new T.CircleGeometry(2.12, 72).rotateX(-Math.PI / 2), dialMat, 0, 0.92, 0).castShadow = false;
  put(dial, new T.CylinderGeometry(0.11, 0.16, 0.16, 20), std({ color: 0xc9a75a, metalness: 0.9, roughness: 0.3 }), 0, 0.98, 0);

  const index = part("index");
  put(index, new T.BoxGeometry(0.055, 0.03, 0.56), std({ color: 0x050505, roughness: 0.6 }), 0, 1.13, -1.92).castShadow = false;
  const glassMat = std({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.09, depthWrite: false });
  put(body, new T.CircleGeometry(2.3, 64).rotateX(-Math.PI / 2), glassMat, 0, 1.2, 0);

  const bezel = part("bezel");
  {
    const s = new T.Shape(), h = new T.Path();
    for (let i = 0; i <= 480; i++) { const a = (i / 480) * Math.PI * 2, r = 2.68 + 0.045 * Math.sign(Math.sin(a * 60 + 0.01)); s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
    h.absarc(0, 0, 2.2, 0, Math.PI * 2, true);
    s.holes.push(h);
    put(bezel, slab(s, 0.42, 0.05), black(), 0, 1.12, 0);
  }
  const line = part("line", bezel);
  put(line, new T.BoxGeometry(0.13, 0.03, 0.8), glow, 0, 1.3, -1.75).castShadow = false;

  const cover = part("cover");
  cover.position.set(0, 1.05, -3.4);
  const wire = part("wire", cover), dots = part("dots", cover);
  {
    const s = rounded(5.5, 6.3, 1.1, 0, 3.45), slot = new T.Path(), w = 0.42;
    slot.moveTo(-w, 1.35); slot.lineTo(-w, 5.55); slot.lineTo(w, 5.55); slot.lineTo(w, 1.35); slot.closePath();
    s.holes.push(slot);
    put(cover, slab(s, 0.34, 0.06), olive(), 0, -0.17, 0);
    put(cover, new T.BoxGeometry(1.7, 0.3, 0.7), P.base.children[0].material, 0, 0, -0.25);
    put(wire, new T.CylinderGeometry(0.018, 0.018, 4.4, 10).rotateX(Math.PI / 2), std({ color: 0x0b0b0b, roughness: 0.4, metalness: 0.6 }), 0, 0, -3.45);
    for (const z of [-0.98, -5.95]) put(dots, new T.SphereGeometry(0.17, 20, 14), glow, 0, 0.13, z);
  }
  const edge = part("edge");
  {
    // graduated straightedge along the left side of cover and base
    const c = document.createElement("canvas"); c.width = 1024; c.height = 64;
    const g = c.getContext("2d"); g.fillStyle = "#d9d2b8"; g.fillRect(0, 0, 1024, 64); g.fillStyle = "#1c1c1c"; g.font = "600 26px sans-serif";
    for (let k = 0; k <= 60; k++) { g.fillRect(8 + k * 16.8, 0, 2.4, k % 10 ? (k % 5 ? 16 : 24) : 34); if (k % 10 === 0 && k < 60) g.fillText(k / 10, 14 + k * 16.8, 56); }
    const t = keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace;
    const m = std({ map: t, roughness: 0.7 });
    put(edge, new T.PlaneGeometry(5.2, 0.42).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), m, -2.6, 1.165, 0.1);
  }
  const eye = part("eyepiece");
  eye.position.set(0, 1.35, 3.05);
  {
    const s = rounded(1.9, 2.7, 0.55, 0, 1.3), lens = new T.Path(), notch = new T.Path();
    lens.absarc(0, 0.95, 0.56, 0, Math.PI * 2, true);
    notch.moveTo(-0.09, 1.85); notch.lineTo(-0.09, 2.5); notch.lineTo(0.09, 2.5); notch.lineTo(0.09, 1.85); notch.closePath();
    s.holes.push(lens, notch);
    const m = olive();
    put(eye, slab(s, 0.3, 0.05).rotateX(Math.PI / 2), m, 0, 0, -0.15);
    const ring = put(eye, new T.TorusGeometry(0.58, 0.09, 14, 40), black(), 0, 0.95, 0.02);
    ring.castShadow = false;
    put(eye, new T.SphereGeometry(0.75, 28, 14, 0, 6.3, 0, 0.85).rotateX(Math.PI / 2).translate(0, 0, -0.52).scale(1, 1, 0.6), std({ color: 0xcfe6f2, roughness: 0.03, transparent: true, opacity: 0.28, depthWrite: false }), 0, 0.95, 0.05);
    put(eye, new T.CylinderGeometry(0.16, 0.16, 2, 16).rotateZ(Math.PI / 2), m);
  }
  const loop = part("loop");
  put(loop, new T.TorusGeometry(1.15, 0.13, 12, 48).scale(1, 1.05, 1).rotateX(Math.PI / 2), std({ color: 0x9a9a92, metalness: 0.85, roughness: 0.35 }), 0, 0.35, 4.35);

  /* ---------- highlight ---------- */
  const HOT = new T.Color(0xff5a2a);
  for (const n of Object.keys(P)) P[n].traverse((o) => { if (o.isMesh && !looks.has(o.material)) looks.set(o.material, { color: o.material.color.clone(), k: 0, to: 0 }); });
  function mark(names) {
    for (const l of looks.values()) l.to = 0;
    for (const n of names) for (const o of P[n].children) if (o.isMesh) looks.get(o.material).to = 1;
  }
  function tick(dt) {
    let busy = false;
    for (const [m, l] of looks) {
      if (l.k === l.to) continue;
      l.k += Math.sign(l.to - l.k) * Math.min(dt * 4, Math.abs(l.to - l.k));
      m.color.copy(l.color).lerp(HOT, l.k * (m === dialMat ? 0.4 : 0.9));
      busy = true;
    }
    return busy;
  }

  /* ---------- the world around you ---------- */
  const world = new T.Group(), GROUND = -34;
  S.add(world);
  {
    const N = 512, c = document.createElement("canvas"); c.width = c.height = N;
    const g = c.getContext("2d"), im = g.createImageData(N, N);
    for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) { const a = noise(i / 60, j / 60), b = noise(i / 9, j / 9), q = noise(i / 2, j / 2) * 0.25 + 0.85; im.data.set([(104 + 34 * a + 14 * b) * q, (112 + 22 * a + 14 * b) * q, (66 + 14 * a + 8 * b) * q, 255], o); }
    g.putImageData(im, 0, 0);
    const t = keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(16, 16); t.anisotropy = 8;
    const field = new T.Mesh(keep(new T.CircleGeometry(1100, 64).rotateX(-Math.PI / 2)), std({ map: t, roughness: 1, envMapIntensity: 0.5 }));
    field.position.y = GROUND;
    world.add(field);
    for (const [r, h, color, seed] of [[640, 52, 0x4f5c3a, 3], [830, 96, 0x586a56, 11]]) {
      const K = 220, p = [], id = [];
      for (let i = 0; i <= K; i++) { const a = (i / K) * Math.PI * 2, u = i === K ? 0 : i, w = Math.min(u, K - u) / 26, y = h * (0.3 + 0.8 * noise(w * 1.7 + seed, seed) + 0.25 * noise(u / 3, seed + 4)); p.push(Math.sin(a) * r, GROUND - 4, -Math.cos(a) * r, Math.sin(a) * (r + h), GROUND + y, -Math.cos(a) * (r + h)); if (i < K) id.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
      const q = keep(new T.BufferGeometry()); q.setAttribute("position", new T.Float32BufferAttribute(p, 3)); q.setIndex(id); q.computeVertexNormals();
      world.add(new T.Mesh(q, std({ color, roughness: 1, side: T.DoubleSide, envMapIntensity: 0.5 })));
    }
    // scattered trees
    const crown = keep(new T.IcosahedronGeometry(1, 2)), leaf = std({ roughness: 1, envMapIntensity: 0.5 }), many = new T.InstancedMesh(crown, leaf, 420), o = new T.Object3D(), col = new T.Color();
    for (let i = 0; i < 420; i++) {
      const f = (k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
      let a = f(1) * 360;
      for (const [, az] of Object.values(TARGETS)) if (Math.abs(((a - az + 540) % 360) - 180) < 7) a += 16; // keep the targets clear
      const r = 420 + f(2) * 230, s = 6 + f(3) * 6;
      o.position.set(Math.sin(a * RAD) * r, GROUND + s * 0.8, -Math.cos(a * RAD) * r); o.scale.set(s, s * 1.15, s); o.rotation.y = f(4) * 6; o.updateMatrix();
      many.setMatrixAt(i, o.matrix); many.setColorAt(i, col.setHSL(0.24, 0.26, 0.2 + f(5) * 0.09));
    }
    world.add(many);
    junk.push(many);
  }
  const spots = {};
  {
    const D = 330, steel = std({ color: 0xc9ccc8, roughness: 0.6, metalness: 0.2 }), red = std({ color: 0xb3341f, roughness: 0.7 }), wood = std({ color: 0x7d3a28, roughness: 0.9 }), roof = std({ color: 0x54514b, roughness: 0.9 }), bark = std({ color: 0x5a4632, roughness: 1 }), leaf = std({ color: 0x41592c, roughness: 1 });
    const place = (id, top) => { const g = new T.Group(), a = TARGETS[id][1] * RAD; g.position.set(Math.sin(a) * D, GROUND, -Math.cos(a) * D); g.rotation.y = -a; world.add(g); spots[id] = [g, top]; return g; };
    const w = place("tower", 66);
    put(w, new T.SphereGeometry(10, 28, 18).scale(1, 0.78, 1), steel, 0, 52, 0);
    put(w, new T.CylinderGeometry(1.8, 2.4, 46, 16), steel, 0, 23, 0);
    for (const s of [-1, 1]) put(w, new T.CylinderGeometry(0.55, 0.55, 50, 10), steel, s * 9, 23, 0, 0, 0, s * 0.09);
    const m = place("mast", 84);
    for (let k = 0; k < 8; k++) put(m, new T.CylinderGeometry(3 - k * 0.22, 3.2 - k * 0.22, 10, 12), k % 2 ? steel : red, 0, 5 + k * 10, 0);
    for (const s of [-1, 1]) put(m, new T.CylinderGeometry(0.16, 0.16, 74, 6), steel, s * 12, 34, 0, 0, 0, s * 0.36);
    const t = place("tree", 54);
    put(t, new T.CylinderGeometry(1.6, 2.6, 22, 12), bark, 0, 11, 0);
    for (const [x, y, s] of [[0, 36, 13], [-8, 30, 9], [8, 31, 9.5], [2, 44, 8]]) put(t, new T.IcosahedronGeometry(s, 3), leaf, x, y, 0);
    const b = place("barn", 38);
    put(b, new T.BoxGeometry(30, 18, 18), wood, 0, 9, 0);
    put(b, new T.CylinderGeometry(0.01, 19.5, 11, 4, 1).rotateY(Math.PI / 4).scale(1.18, 1, 0.76), roof, 0, 23.4, 0);
    put(b, new T.BoxGeometry(7, 11, 0.6), roof, 0, 5.5, 9.2);
    world.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
  }

  let cur = BASE;
  function apply(s) {
    cur = s;
    dial.rotation.y = world.rotation.y = s.hdg * RAD;
    bezel.rotation.y = -s.bez * RAD;
    cover.rotation.x = (180 - s.cov) * RAD;
    eye.rotation.x = -(90 - s.eye) * RAD;
    sky.copy(DAY).lerp(NIGHT, s.nt);
    sun.intensity = 1.75 * (1 - s.nt);
    fill.intensity = 0.6 * (1 - s.nt) + 0.4 * s.nt;
    fill.color.copy(warm).lerp(moon, s.nt);
    fill.groundColor.setHex(0x6b6447).lerp(moon, s.nt * 0.8);
    S.environmentIntensity = 0.42 * (1 - s.nt) + 0.02;
    glow.emissiveIntensity = dialMat.emissiveIntensity = s.nt * 2.2;
  }

  /* ---------- dial close-up in a corner of the stage ---------- */
  const box = document.createElement("div");
  box.className = "nav-inset";
  box.hidden = true;
  stage.append(box);
  const IC = new T.OrthographicCamera(-1.35, 1.35, 1.35, -1.35, 0.1, 40);
  IC.position.set(0, 12, -1.2);
  IC.up.set(0, 0, -1);
  IC.lookAt(0, 0, -1.2);
  /** Second render: straight down on the dial, without cover, eyepiece or fog. */
  function after(s) {
    box.hidden = s.ins < 0.5;
    if (box.hidden) return;
    const W = stage.clientWidth, H = stage.clientHeight, d = box.clientWidth, x = box.offsetLeft + 3, y = H - box.offsetTop - box.offsetHeight + 3;
    cover.visible = eye.visible = world.visible = false;
    R.setScissorTest(true);
    R.setViewport(x, y, d, d);
    R.setScissor(x, y, d, d);
    R.render(S, IC);
    R.setScissorTest(false);
    R.setViewport(0, 0, W, H);
    cover.visible = eye.visible = world.visible = true;
  }

  /** Camera: { p: [x, y, z], t: [x, y, z], w } in centimeters; w = width that must fit at the target. */
  function view(c, s, C) {
    const t = new T.Vector3(...c.t), p = new T.Vector3(...c.p);
    if (c.w) {
      const f = Math.tan((C.fov * Math.PI) / 360), r = Math.max((c.h ?? c.w * 0.6) / 2 / f, c.w / 2 / (f * C.aspect));
      p.sub(t).setLength(r).add(t);
    }
    return { t, p };
  }
  const v = new T.Vector3();
  return {
    P, apply, tick, mark, after, view,
    partPos: (n, dy = 0.6) => { const b = new T.Box3().setFromObject(P[n]); b.getCenter(v); return v.set(v.x, b.max.y + dy, v.z).clone(); },
    targetPos: (id) => { const [g, top] = spots[id]; return g.localToWorld(new T.Vector3(0, top, 0)); },
    dispose() { box.remove(); sun.dispose(); S.environment = null; junk.forEach((o) => o.dispose()); },
  };
}
