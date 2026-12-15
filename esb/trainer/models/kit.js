/**
 * kit.js — shared procedural-modelling helpers for the weapon models.
 * Axes: +X = muzzle, +Y = up, +Z = weapon's right side. Metres. `A` = bore axis height.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries as mergeRaw } from "three/addons/utils/BufferGeometryUtils.js";

/** Rounded boxes are non-indexed while cylinders are indexed; merging needs them uniform. */
export const merge = (list) => mergeRaw(list.map((g) => (g.index ? g.toNonIndexed() : g)));

function grain(size, contrast, repeat) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const img = g.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 150 + (Math.random() - 0.5) * 2 * contrast;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}

export function kit(A) {
  const fine = grain(256, 70, 3);
  const polyG = grain(256, 110, 5);
  const metal = (color, rough, met, bump = 0.6) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: met, roughnessMap: fine, bumpMap: fine, bumpScale: bump });

  const M = {
    park: metal(0x4d5553, 0.55, 0.6),
    black: metal(0x2f3436, 0.45, 0.62),
    barrel: metal(0x40484b, 0.38, 0.75, 0.3),
    steel: metal(0xb4bbc1, 0.28, 0.9, 0.25),
    wear: metal(0x7d858b, 0.36, 0.85, 0.35),
    poly: new THREE.MeshStandardMaterial({ color: 0x34373a, roughness: 0.82, metalness: 0, roughnessMap: polyG, bumpMap: polyG, bumpScale: 1.4 }),
    od: new THREE.MeshStandardMaterial({ color: 0x4a5a3a, roughness: 0.8, metalness: 0, roughnessMap: polyG, bumpMap: polyG, bumpScale: 1.0 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x1a1b1c, roughness: 0.95, metalness: 0 }),
    hole: new THREE.MeshStandardMaterial({ color: 0x050606, roughness: 0.9, metalness: 0 }),
  };

  const T = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    return g.translate(x, y, z);
  };
  const rbox = (w, h, d, x, y, z, r = 0.003, rx = 0, ry = 0, rz = 0) =>
    T(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) * 0.45)), x, y, z, rx, ry, rz);
  const cylX = (x0, r0, x1, r1, y = A, z = 0, seg = 28) => {
    const len = x1 - x0;
    const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1);
    g.rotateZ(-Math.PI / 2);
    return g.translate(x0 + len / 2, y, z);
  };
  const cylZ = (r, len, x, y, z, seg = 16) => {
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
    g.rotateX(Math.PI / 2);
    return g.translate(x, y, z);
  };
  const rail = (x0, x1, y, w = 0.021) => {
    const parts = [rbox(x1 - x0, 0.006, w, (x0 + x1) / 2, y, 0, 0.0015)];
    for (let x = x0 + 0.005; x < x1 - 0.004; x += 0.0115) parts.push(rbox(0.006, 0.0045, w, x, y + 0.005, 0, 0.001));
    return merge(parts);
  };
  /** Extruded side profile (points in x,y relative to the bore axis), centred on z. */
  const profile = (pts, depth, bevel = 0.008) => {
    const s = new THREE.Shape();
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.lineTo(pts[0][0], pts[0][1]);
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
    return g.translate(0, A, -depth / 2);
  };
  /** Coil spring along X from x0 to x1. */
  const coil = (x0, x1, radius, turns, wire = 0.0018, y = A) => {
    class Helix extends THREE.Curve {
      getPoint(t, target = new THREE.Vector3()) {
        const a = t * Math.PI * 2 * turns;
        return target.set(x0 + t * (x1 - x0), y + Math.cos(a) * radius, Math.sin(a) * radius);
      }
    }
    return new THREE.TubeGeometry(new Helix(), Math.round(turns * 16), wire, 6, false);
  };
  /** Cylinder between two points. */
  const strut = (a, b, r) => {
    const va = new THREE.Vector3(...a);
    const d = new THREE.Vector3(...b).sub(va);
    const g = new THREE.CylinderGeometry(r, r, d.length(), 12);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    return g.translate(...va.clone().addScaledVector(d, 0.5).toArray());
  };
  const mesh = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const makePart = (name, pivot, meshes) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(...pivot);
    for (const m of meshes) {
      m.position.sub(g.position);
      g.add(m);
    }
    return g;
  };
  return { THREE, M, T, rbox, cylX, cylZ, rail, profile, coil, strut, mesh, makePart, merge };
}
