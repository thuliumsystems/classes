/**
 * kit.js — shared building blocks for the procedural weapon models.
 *
 * Units: centimetres. Barrel axis = X, muzzle toward -X, the weapon's LEFT side toward +Z, up = +Y.
 * Every model works with the bore axis at y = 0, z = 0.
 *
 * A model declares named parts with mk(name, parent). A mesh belongs to its nearest named part;
 * drill.js uses that ownership for highlighting, x-ray and the floating label.
 */
import * as T from "three";

export const D = Math.PI / 180;
export const Z = [0, 0, 0];

export function makeKit() {
  const S = new T.Group();
  const P = {};

  /* ---------- materials ---------- */
  const mat = (color, roughness, metalness) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide });
  const M = {
    alu: () => mat(0x34363a, 0.62, 0.35), // anodized aluminium
    steel: () => mat(0x25272a, 0.45, 0.6), // parkerized / black steel
    poly: () => mat(0x1d1f20, 0.85, 0), // black polymer
    phos: () => mat(0x5b5f64, 0.4, 0.7), // phosphated moving parts
    bright: () => mat(0xc4c7ca, 0.28, 0.9), // bare steel
    hole: () => mat(0x08090a, 1, 0), // openings and shadows
    mag: () => mat(0x4b4f50, 0.5, 0.5),
    red: () => mat(0xb3240f, 0.5, 0.1),
    tan: () => mat(0x59462b, 0.82, 0), // coyote polymer
    tanDark: () => mat(0x463620, 0.95, 0),
    tanMetal: () => mat(0x5a4729, 0.5, 0.25), // coyote PVD slide
  };

  /* ---------- parts and primitives ---------- */
  const mk = (name, parent = S) => {
    const g = new T.Group();
    g.name = name;
    P[name] = g;
    parent.add(g);
    return g;
  };
  const add = (g, geo, m, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };
  const box = (g, m, x0, x1, y0, y1, z0, z1) =>
    add(g, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  /** Same box on the left and right sides: z0..z1 is given for the left (+Z). */
  const box2 = (g, m, x0, x1, y0, y1, z0, z1) => [box(g, m, x0, x1, y0, y1, z0, z1), box(g, m, x0, x1, y0, y1, -z1, -z0)];
  /** Lathe around the X axis from [x, radius] points. */
  const lat = (g, m, pts, y = 0, z = 0, seg = 40) =>
    add(g, new T.LatheGeometry(pts.map(([x, r]) => new T.Vector2(r, x)), seg).rotateZ(-Math.PI / 2), m, 0, y, z);
  const cylZ = (g, m, x, y, z0, z1, r, s = 24) =>
    add(g, new T.CylinderGeometry(r, r, z1 - z0, s).rotateX(Math.PI / 2), m, x, y, (z0 + z1) / 2);
  const cylY = (g, m, x, z, y0, y1, r, s = 24) => add(g, new T.CylinderGeometry(r, r, y1 - y0, s), m, x, (y0 + y1) / 2, z);
  const shp = (p) => new T.Shape(p.map((a) => new T.Vector2(...a)));
  const cut = (shape, p) => {
    shape.holes.push(new T.Path(p.map((a) => new T.Vector2(...a))));
    return shape;
  };
  /** Side-profile plate (x, y outline) extruded from z0 to z1 with a small bevel. */
  const plate = (g, m, p, z0, z1, b = 0.08) =>
    add(
      g,
      new T.ExtrudeGeometry(p instanceof T.Shape ? p : shp(p), {
        depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 16,
      }),
      m, 0, 0, z0 + b
    );
  const plate2 = (g, m, p, z0, z1, b) => [plate(g, m, p, z0, z1, b), plate(g, m, p, -z1, -z0, b)];
  /** Cross-section (z, y outline, seen from the front) extruded along X. */
  const sect = (g, m, p, x0, x1, b = 0) => {
    const s = p instanceof T.Shape ? p : shp(p.map(([z, y]) => [-z, y]));
    const geo = new T.ExtrudeGeometry(s, {
      depth: x1 - x0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 20,
    });
    return add(g, geo.rotateY(Math.PI / 2), m, x0 + b);
  };
  /** Ring segment around X. 90° = top, 0° = right side, 180° = left side. */
  const arc = (g, m, a0, a1, r0, r1, x0, x1) => {
    const s = new T.Shape();
    s.absarc(0, 0, r1, a0 * D, a1 * D, false);
    s.absarc(0, 0, r0, a1 * D, a0 * D, true);
    return add(g, new T.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false, curveSegments: 20 }).rotateY(Math.PI / 2), m, x0);
  };
  /** Round bar between two points. */
  const bar = (g, m, a, b, r0, r1 = r0, s = 18) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
    const o = add(g, new T.CylinderGeometry(r1, r0, d.length(), s), m);
    o.position.copy(A).addScaledVector(d, 0.5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return o;
  };
  /** Many copies of one box (rail teeth, rivets, serrations). items: [x, y, z, rotX?, rotZ?]. */
  const many = (g, m, geo, items) => {
    const im = new T.InstancedMesh(geo, m, items.length), o = new T.Object3D();
    items.forEach(([x, y, z, rx = 0, rz = 0], i) => {
      o.position.set(x, y, z);
      o.rotation.set(rx, 0, rz);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    g.add(im);
    return im;
  };
  /** Picatinny rail on top of y, centred on z = 0. */
  const rail = (g, m, x0, x1, y, w = 2.1) => {
    box(g, m, x0, x1, y, y + 0.28, -w * 0.4, w * 0.4);
    const it = [];
    for (let x = x0 + 0.26; x < x1 - 0.2; x += 1) it.push([x, y + 0.42, 0]);
    many(g, m, new T.BoxGeometry(0.52, 0.32, w), it);
  };
  const rivets = (g, m, list, z, r = 0.22) => {
    const geo = new T.SphereGeometry(r, 12, 8).scale(1, 1, 0.5);
    many(g, m, geo, list.flatMap(([x, y]) => [[x, y, z], [x, y, -z]]));
  };
  /**
   * Coil spring along +X starting at the group origin. Returns set(length), so a spring can be
   * compressed during the animation.
   */
  const coil = (g, m, radius, wire, turns) => {
    const N = 16, K = 6, n = turns * N, geo = new T.BufferGeometry(), idx = [];
    for (let i = 0; i < n; i++)
      for (let k = 0; k < K; k++) {
        const a = i * K + k, b = i * K + ((k + 1) % K);
        idx.push(a, b, a + K, b, b + K, a + K);
      }
    const A = new T.BufferAttribute(new Float32Array((n + 1) * K * 3), 3);
    geo.setAttribute("position", A);
    geo.setIndex(idx);
    g.add(new T.Mesh(geo, m));
    let last = null;
    return (L) => {
      if (L === last) return;
      last = L;
      let j = 0;
      for (let i = 0; i <= n; i++) {
        const a = (i / N) * 2 * Math.PI;
        for (let k = 0; k < K; k++) {
          const b = (k / K) * 2 * Math.PI, r = radius + Math.cos(b) * wire;
          A.setXYZ(j++, (i / n) * L + Math.sin(b) * wire, Math.sin(a) * r, Math.cos(a) * r);
        }
      }
      A.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      geo.computeBoundingBox();
    };
  };

  return { T, S, P, M, mat, mk, add, box, box2, lat, cylZ, cylY, shp, cut, plate, plate2, sect, arc, bar, many, rail, rivets, coil };
}
