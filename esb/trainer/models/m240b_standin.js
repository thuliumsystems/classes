/**
 * m240b_standin.js — procedural STAND-IN for a machine gun on a tripod.
 *
 * Purpose: drive the 3D engine (select, tween out/in, tray, Study/Test) with
 * named, separable groups before the real model exists. It is generic geometry,
 * NOT a faithful reproduction of any weapon, and carries no third-party license.
 *
 * MODEL CONTRACT (what a real GLB must match to replace this file):
 *   - top-level nodes named "part_*" are the operator-level groups;
 *   - each part's node origin is its pivot (so rotate/hinge works);
 *   - everything else (tripod, etc.) is static scenery.
 *
 * Axes: +X = muzzle direction, +Y = up, +Z = toward the default camera. Metres.
 */
import * as THREE from "three";

const Y0 = 0.62; // bore axis height above ground

const mat = (color, rough = 0.5, metal = 0.8) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

const STEEL = () => mat(0x3d444a, 0.45, 0.85);
const DARK = () => mat(0x23282c, 0.55, 0.7);
const OD = () => mat(0x4b5a38, 0.85, 0.05);
const LIGHT = () => mat(0x59636a, 0.4, 0.85);

function box(w, h, d, m, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  return mesh;
}

/** Cylinder whose axis is x, y or z. */
function cyl(r, len, m, x, y, z, axis = "x", seg = 20) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m);
  if (axis === "x") mesh.rotation.z = Math.PI / 2;
  else if (axis === "z") mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x, y, z);
  return mesh;
}

/** Cylinder from point a to point b. */
function strut(a, b, r, m) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 12), m);
  mesh.position.copy(va).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

/**
 * A part group whose origin (pivot) is `pivot` in world coordinates.
 * Meshes are authored in world coordinates and re-based onto the pivot.
 */
function makePart(name, pivot, meshes) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...pivot);
  for (const m of meshes) {
    m.position.sub(g.position);
    g.add(m);
  }
  return g;
}

export function build() {
  const root = new THREE.Group();
  root.name = "m240b_standin";

  /* ---------- receiver: open channel the bolt rides in (stays on the tripod) ---------- */
  const receiver = makePart("part_receiver", [0, Y0, 0], [
    box(0.56, 0.012, 0.09, STEEL(), -0.05, Y0 - 0.049, 0), // floor
    box(0.56, 0.04, 0.012, STEEL(), -0.05, Y0 - 0.028, 0.039), // right wall
    box(0.56, 0.04, 0.012, STEEL(), -0.05, Y0 - 0.028, -0.039), // left wall
    box(0.07, 0.1, 0.095, DARK(), 0.215, Y0, 0), // front block (barrel socket)
    box(0.04, 0.1, 0.095, DARK(), -0.31, Y0, 0), // rear block
    box(0.05, 0.02, 0.03, DARK(), -0.13, Y0 + 0.004, -0.039), // rear sight base
  ]);

  /* ---------- cover & feed tray: hinged at the front edge, opens upward ---------- */
  const cover = makePart("part_cover", [0.12, Y0 + 0.03, 0], [
    box(0.26, 0.03, 0.115, LIGHT(), -0.01, Y0 + 0.045, 0), // top plate
    box(0.26, 0.032, 0.008, LIGHT(), -0.01, Y0 + 0.014, 0.0535), // right skirt
    box(0.26, 0.032, 0.008, LIGHT(), -0.01, Y0 + 0.014, -0.0535), // left skirt
    box(0.03, 0.018, 0.05, DARK(), 0.095, Y0 + 0.07, 0), // latch
  ]);

  /* ---------- barrel assembly: forward ---------- */
  const barrel = makePart("part_barrel", [0.5, Y0, 0], [
    cyl(0.017, 0.58, STEEL(), 0.49, Y0, 0), // tube
    cyl(0.03, 0.18, DARK(), 0.34, Y0, 0), // heat shield
    cyl(0.024, 0.07, DARK(), 0.775, Y0, 0), // flash hider
    box(0.14, 0.012, 0.02, STEEL(), 0.37, Y0 + 0.07, 0), // carrying handle bar
    box(0.012, 0.04, 0.02, STEEL(), 0.3, Y0 + 0.05, 0), // handle post
    box(0.012, 0.04, 0.02, STEEL(), 0.44, Y0 + 0.05, 0), // handle post
    cyl(0.012, 0.2, DARK(), 0.45, Y0 - 0.034, 0), // gas cylinder
    box(0.008, 0.03, 0.008, DARK(), 0.7, Y0 + 0.03, 0), // front sight
  ]);

  /* ---------- buttstock & buffer: rearward ---------- */
  const stock = makePart("part_stock", [-0.52, Y0, 0], [
    cyl(0.02, 0.08, DARK(), -0.37, Y0, 0), // buffer tube
    box(0.28, 0.1, 0.065, OD(), -0.55, Y0 - 0.005, 0), // stock body
    box(0.03, 0.14, 0.075, DARK(), -0.705, Y0 - 0.01, 0), // butt pad
  ]);

  /* ---------- bolt & operating rod: rides in the channel, exits rearward ---------- */
  const bolt = makePart("part_bolt", [-0.08, Y0 - 0.005, 0], [
    box(0.4, 0.05, 0.05, LIGHT(), -0.08, Y0 - 0.005, 0), // bolt body
    cyl(0.01, 0.5, STEEL(), -0.07, Y0 - 0.03, 0), // operating rod
    cyl(0.006, 0.05, DARK(), -0.12, Y0, 0.05, "z"), // charging handle rod
    box(0.025, 0.02, 0.03, DARK(), -0.12, Y0, 0.082), // charging handle knob
  ]);

  /* ---------- trigger housing & grip: downward ---------- */
  const grip = box(0.04, 0.12, 0.045, OD(), -0.19, Y0 - 0.145, 0);
  grip.rotation.z = 0.2;
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.004, 8, 20), DARK());
  guard.position.set(-0.09, Y0 - 0.115, 0);
  const trigger = makePart("part_trigger", [-0.12, Y0 - 0.09, 0], [
    box(0.22, 0.05, 0.075, DARK(), -0.12, Y0 - 0.078, 0), // housing
    grip,
    guard,
    box(0.006, 0.03, 0.01, STEEL(), -0.1, Y0 - 0.115, 0), // trigger
  ]);

  /* ---------- tripod: static scenery (not part of the strip) ---------- */
  const tripod = new THREE.Group();
  tripod.name = "tripod";
  const tm = OD();
  const hub = [0.1, 0.28, 0];
  tripod.add(
    box(0.16, 0.05, 0.12, tm, 0.1, Y0 - 0.08, 0), // head under the receiver
    cyl(0.03, Y0 - 0.105 - 0.3, tm, 0.1, (Y0 - 0.105 + 0.3) / 2, 0, "y"), // column
    cyl(0.045, 0.05, STEEL(), ...hub, "y"), // hub
    strut(hub, [0.78, 0.0, 0], 0.018, tm),
    strut(hub, [-0.28, 0.0, 0.62], 0.018, tm),
    strut(hub, [-0.28, 0.0, -0.62], 0.018, tm),
    box(0.07, 0.015, 0.05, DARK(), 0.78, 0.0075, 0), // feet
    box(0.05, 0.015, 0.07, DARK(), -0.28, 0.0075, 0.62),
    box(0.05, 0.015, 0.07, DARK(), -0.28, 0.0075, -0.62)
  );

  root.add(tripod, receiver, cover, barrel, stock, bolt, trigger);
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return { root };
}
