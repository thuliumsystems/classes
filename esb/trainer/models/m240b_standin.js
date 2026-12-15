/**
 * m240b_standin.js — procedural M240B-style model (original geometry, no third-party asset).
 *
 * It follows the weapon's real layout and the operator-level groups used when
 * field stripping, but it is hand-modelled from primitives: proportions are
 * close, small details are simplified. Replace it with a scanned/authored GLB
 * when one is available.
 *
 * MODEL CONTRACT (what a GLB must match to replace this file):
 *   - top-level nodes named "part_*" are the operator-level groups;
 *   - each part's node origin is its pivot (so rotate/hinge works);
 *   - everything else (bipod, ...) is static scenery.
 *
 * Axes: +X = muzzle direction, +Y = up, +Z = the weapon's right side (toward the
 * default camera). Metres. Bore axis height = A.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries as mergeRaw } from "three/addons/utils/BufferGeometryUtils.js";

/** Rounded boxes are non-indexed while cylinders are indexed; merging needs them uniform. */
const mergeGeometries = (list) =>
  mergeRaw(list.map((g) => (g.index ? g.toNonIndexed() : g)));

const A = 0.3; // bore axis height above the ground (bipod extended)

/* ---------------- procedural surface finish ---------------- */

/** Fine mottled grain used as roughness + bump map, so metal doesn't look like plastic. */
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

export function build() {
  const fineGrain = grain(256, 70, 3);
  const polyGrain = grain(256, 110, 5);

  const metal = (color, rough, met, bump = 0.6) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: rough,
      metalness: met,
      roughnessMap: fineGrain,
      bumpMap: fineGrain,
      bumpScale: bump,
    });

  const M = {
    park: metal(0x4d5553, 0.55, 0.6), // parkerized steel (receiver)
    black: metal(0x2f3436, 0.45, 0.62), // black oxide (cover, barrel parts)
    barrel: metal(0x40484b, 0.38, 0.75, 0.3),
    steel: metal(0xb4bbc1, 0.28, 0.9, 0.25), // bright worked steel (bolt, springs, pins)
    wear: metal(0x7d858b, 0.36, 0.85, 0.35), // feed tray
    poly: new THREE.MeshStandardMaterial({
      color: 0x34373a,
      roughness: 0.82,
      metalness: 0.0,
      roughnessMap: polyGrain,
      bumpMap: polyGrain,
      bumpScale: 1.4,
    }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x1a1b1c, roughness: 0.95, metalness: 0 }),
    hole: new THREE.MeshStandardMaterial({ color: 0x050606, roughness: 0.9, metalness: 0 }),
  };

  /* ---------------- geometry helpers (world coordinates) ---------------- */

  /** Transform helper: rotate (rad) then translate. */
  const T = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    return g.translate(x, y, z);
  };

  /** Rounded box (radius clamped so small plates don't break). */
  const rbox = (w, h, d, x, y, z, r = 0.003, rx = 0, ry = 0, rz = 0) =>
    T(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) * 0.45)), x, y, z, rx, ry, rz);

  /** Cylinder / cone along +X from x0 (radius r0) to x1 (radius r1). */
  const cylX = (x0, r0, x1, r1, y = A, z = 0, seg = 28) => {
    const len = x1 - x0;
    const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1);
    g.rotateZ(-Math.PI / 2);
    return g.translate(x0 + len / 2, y, z);
  };

  /** Cylinder along Z (length len, centred at x,y,z). */
  const cylZ = (r, len, x, y, z, seg = 16) => {
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
    g.rotateX(Math.PI / 2);
    return g.translate(x, y, z);
  };

  /** Picatinny-style rail: slab + cross teeth, merged into one geometry. */
  const rail = (x0, x1, y, w = 0.021) => {
    const parts = [rbox(x1 - x0, 0.006, w, (x0 + x1) / 2, y, 0, 0.0015)];
    for (let x = x0 + 0.005; x < x1 - 0.004; x += 0.0115) parts.push(rbox(0.006, 0.0045, w, x, y + 0.005, 0, 0.001));
    return mergeGeometries(parts);
  };

  const mesh = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  /** A part group whose origin (pivot) is `pivot`; meshes are authored in world coords. */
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

  const root = new THREE.Group();
  root.name = "m240b";

  /* ======================= RECEIVER (stays on the bipod) ======================= */
  {
    const body = [
      rbox(0.5, 0.012, 0.086, -0.04, A - 0.052, 0, 0.004), // floor
      rbox(0.5, 0.075, 0.01, -0.04, A - 0.012, -0.038, 0.003), // left wall
      // right wall with the ejection-port window (x -0.07 .. 0.01)
      rbox(0.22, 0.075, 0.01, -0.18, A - 0.012, 0.038, 0.003),
      rbox(0.2, 0.075, 0.01, 0.11, A - 0.012, 0.038, 0.003),
      rbox(0.08, 0.02, 0.01, -0.03, A - 0.04, 0.038, 0.003),
      // top deck behind the cover
      rbox(0.125, 0.012, 0.092, -0.2325, A + 0.0295, 0, 0.003),
      // front block (barrel socket)
      rbox(0.075, 0.115, 0.095, 0.2025, A - 0.0035, 0, 0.006),
      // rear back-plate frame (opening for the buffer / bolt)
      rbox(0.04, 0.085, 0.02, -0.315, A - 0.005, 0.0375, 0.004),
      rbox(0.04, 0.085, 0.02, -0.315, A - 0.005, -0.0375, 0.004),
      rbox(0.04, 0.028, 0.095, -0.315, A + 0.0395, 0, 0.004),
      rbox(0.04, 0.022, 0.095, -0.315, A - 0.0475, 0, 0.004),
      // rear sight base + leaf
      rbox(0.035, 0.015, 0.04, -0.285, A + 0.0445 + 0.0075, 0, 0.002),
      rbox(0.004, 0.03, 0.032, -0.29, A + 0.075, 0, 0.0015, 0, 0, -0.35),
      // sling lugs
      rbox(0.02, 0.014, 0.012, -0.24, A - 0.052, 0.052, 0.003),
    ];
    // barrel socket collar and gas cylinder under the barrel
    const tubes = [
      cylX(0.24, 0.031, 0.275, 0.031, A),
      cylX(0.24, 0.0135, 0.5, 0.0135, A - 0.047, 0, 20),
      cylX(0.5, 0.0175, 0.535, 0.0175, A - 0.047, 0, 20), // regulator end
    ];
    // row of vent holes on the right wall, rendered as dark discs
    const holes = [];
    for (let i = 0; i < 6; i++) holes.push(cylZ(0.0055, 0.002, -0.27 + i * 0.03, A - 0.004, 0.0435, 12));
    holes.push(rbox(0.07, 0.012, 0.002, 0.07, A - 0.012, 0.0432, 0.001)); // ejection-side recess
    const socket = new THREE.CircleGeometry(0.021, 24).rotateY(Math.PI / 2).translate(0.2755, A, 0);
    // barrel-locking latch and forward rail
    const small = [rbox(0.03, 0.016, 0.03, 0.245, A - 0.0725, 0, 0.003), rail(0.17, 0.235, A + 0.057)];

    root.add(
      makePart("part_receiver", [0, A, 0], [
        mesh(mergeGeometries(body), M.park),
        mesh(mergeGeometries(tubes), M.black),
        mesh(mergeGeometries(holes), M.hole),
        mesh(socket, M.hole),
        mesh(mergeGeometries(small), M.black),
      ])
    );
  }

  /* ======================= BIPOD (static scenery) ======================= */
  {
    const bipod = new THREE.Group();
    bipod.name = "bipod";
    const hingeX = 0.46;
    const mount = rbox(0.05, 0.026, 0.06, hingeX, A - 0.074, 0, 0.004);
    const legs = [];
    const feet = [];
    for (const s of [1, -1]) {
      const top = new THREE.Vector3(hingeX, A - 0.078, s * 0.03);
      const bot = new THREE.Vector3(hingeX + 0.1, 0.014, s * 0.2);
      for (const [a, b, r] of [
        [top, top.clone().lerp(bot, 0.5), 0.0095],
        [top.clone().lerp(bot, 0.5), bot, 0.0075],
      ]) {
        const d = b.clone().sub(a);
        const g = new THREE.CylinderGeometry(r, r, d.length(), 12);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
        g.translate(...a.clone().addScaledVector(d, 0.5).toArray());
        legs.push(g);
      }
      feet.push(rbox(0.04, 0.016, 0.03, bot.x + 0.005, 0.008, bot.z, 0.005));
    }
    bipod.add(
      mesh(mergeGeometries([mount, ...legs]), M.park),
      mesh(mergeGeometries(feet), M.rubber)
    );
    root.add(bipod);
  }

  /* ======================= BARREL ASSEMBLY (barrel + heat shield + carrying handle) ======================= */
  {
    const bore = [
      cylX(0.255, 0.0185, 0.33, 0.0185), // breech end (enters the socket)
      cylX(0.33, 0.022, 0.375, 0.022), // shoulder
      cylX(0.375, 0.0135, 0.8, 0.0115, A, 0, 24), // tube, tapering
    ];
    const flash = [
      cylX(0.8, 0.0185, 0.868, 0.0185),
      cylX(0.868, 0.0185, 0.872, 0.016),
    ];
    // heat shield: tube plus rows of slots
    const shield = cylX(0.38, 0.0275, 0.6, 0.0275, A, 0, 32);
    const slots = [];
    for (let i = 0; i < 9; i++) {
      const x = 0.405 + i * 0.022;
      for (const phi of [0, 1.2, -1.2]) {
        const r = 0.0278;
        slots.push(rbox(0.014, 0.0035, 0.007, x, A + Math.cos(phi) * r, Math.sin(phi) * r, 0.001, phi, 0, 0));
      }
    }
    // flash-hider slots
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      slots.push(rbox(0.04, 0.0035, 0.006, 0.838, A + Math.cos(a) * 0.0188, Math.sin(a) * 0.0188, 0.001, a, 0, 0));
    }
    const muzzle = new THREE.CircleGeometry(0.0075, 16).rotateY(Math.PI / 2).translate(0.8725, A, 0);

    // carrying handle (folded along the top)
    const handle = [
      rbox(0.012, 0.026, 0.018, 0.43, A + 0.0405, 0, 0.003),
      rbox(0.012, 0.026, 0.018, 0.57, A + 0.0405, 0, 0.003),
      rbox(0.16, 0.009, 0.018, 0.5, A + 0.056, 0, 0.004),
    ];
    const grip = rbox(0.085, 0.015, 0.024, 0.5, A + 0.057, 0, 0.006);

    // front sight on the barrel
    const sight = [
      rbox(0.03, 0.012, 0.022, 0.72, A + 0.0185, 0, 0.002),
      rbox(0.004, 0.026, 0.005, 0.72, A + 0.037, 0, 0.001),
      rbox(0.006, 0.026, 0.003, 0.72, A + 0.033, 0.012, 0.001),
      rbox(0.006, 0.026, 0.003, 0.72, A + 0.033, -0.012, 0.001),
    ];

    root.add(
      makePart("part_barrel", [0.56, A, 0], [
        mesh(mergeGeometries(bore), M.barrel),
        mesh(mergeGeometries(flash), M.black),
        mesh(shield, M.black),
        mesh(mergeGeometries(slots), M.hole),
        mesh(muzzle, M.hole),
        mesh(mergeGeometries(handle), M.steel),
        mesh(grip, M.poly),
        mesh(mergeGeometries(sight), M.park),
      ])
    );
  }

  /* ======================= TRIGGER HOUSING + PISTOL GRIP ======================= */
  {
    const housing = [
      rbox(0.2, 0.042, 0.072, -0.12, A - 0.079, 0, 0.005),
      rbox(0.05, 0.018, 0.06, -0.19, A - 0.055, 0, 0.003),
    ];
    // pistol grip: raked side profile, extruded
    const gs = new THREE.Shape();
    gs.moveTo(0, 0);
    gs.lineTo(0.052, 0);
    gs.lineTo(0.03, -0.118);
    gs.lineTo(-0.014, -0.122);
    gs.lineTo(-0.026, -0.1);
    gs.lineTo(0, 0);
    const grip = new THREE.ExtrudeGeometry(gs, {
      depth: 0.028,
      bevelEnabled: true,
      bevelSize: 0.006,
      bevelThickness: 0.006,
      bevelSegments: 3,
    });
    grip.translate(-0.205, A - 0.099, -0.014);
    // trigger guard (half torus) + trigger
    const guard = new THREE.TorusGeometry(0.03, 0.0035, 8, 24, Math.PI).rotateZ(Math.PI);
    guard.translate(-0.095, A - 0.101, 0);
    const trig = rbox(0.006, 0.028, 0.012, -0.1, A - 0.115, 0, 0.002, 0, 0, 0.25);
    const pin = cylZ(0.0032, 0.084, -0.045, A - 0.078, 0, 10);
    root.add(
      makePart("part_trigger", [-0.12, A - 0.08, 0], [
        mesh(mergeGeometries(housing), M.park),
        mesh(grip, M.poly),
        mesh(mergeGeometries([guard, trig]), M.black),
        mesh(pin, M.steel),
      ])
    );
  }

  /* ======================= BUTTSTOCK + BUFFER ASSEMBLY ======================= */
  {
    const ss = new THREE.Shape();
    ss.moveTo(-0.4, 0.04);
    ss.lineTo(-0.56, 0.048);
    ss.lineTo(-0.62, 0.062);
    ss.lineTo(-0.7, 0.07);
    ss.lineTo(-0.7, -0.115);
    ss.lineTo(-0.62, -0.082);
    ss.lineTo(-0.5, -0.052);
    ss.lineTo(-0.4, -0.04);
    ss.lineTo(-0.4, 0.04);
    const body = new THREE.ExtrudeGeometry(ss, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSize: 0.01,
      bevelThickness: 0.01,
      bevelSegments: 4,
    });
    body.translate(0, A, -0.025);
    const pad = rbox(0.022, 0.19, 0.074, -0.714, A - 0.0225, 0, 0.007);
    const buffer = [cylX(-0.402, 0.021, -0.335, 0.021, A, 0, 24), cylX(-0.41, 0.027, -0.4, 0.027, A, 0, 24)];
    // finger ribs on the stock sides, for readability
    const ribs = [];
    for (let i = 0; i < 4; i++) for (const s of [1, -1]) ribs.push(rbox(0.012, 0.045, 0.004, -0.46 - i * 0.04, A, s * 0.0352, 0.001));
    root.add(
      makePart("part_stock", [-0.54, A, 0], [
        mesh(body, M.poly),
        mesh(pad, M.rubber),
        mesh(mergeGeometries(buffer), M.steel),
        mesh(mergeGeometries(ribs), M.poly),
      ])
    );
  }

  /* ======================= DRIVING SPRING ROD ASSEMBLY ======================= */
  {
    const rod = cylX(-0.385, 0.006, -0.05, 0.006, A, 0, 12);
    const cap = cylX(-0.39, 0.02, -0.375, 0.02, A, 0, 24);
    const guide = cylX(-0.1, 0.016, -0.085, 0.016, A, 0, 20);
    // coil spring: tube swept along a helix
    class Helix extends THREE.Curve {
      getPoint(t, target = new THREE.Vector3()) {
        const a = t * Math.PI * 2 * 15;
        return target.set(-0.37 + t * 0.265, A + Math.cos(a) * 0.0135, Math.sin(a) * 0.0135);
      }
    }
    const coil = new THREE.TubeGeometry(new Helix(), 240, 0.0018, 6, false);
    root.add(
      makePart("part_spring", [-0.22, A, 0], [
        mesh(mergeGeometries([rod, guide]), M.steel),
        mesh(cap, M.wear),
        mesh(coil, M.steel),
      ])
    );
  }

  /* ======================= BOLT + OPERATING ROD ASSEMBLY ======================= */
  {
    const carrier = [
      rbox(0.2, 0.032, 0.04, 0.06, A - 0.012, 0, 0.004),
      rbox(0.05, 0.02, 0.03, 0.02, A + 0.01, 0, 0.003),
    ];
    const head = cylX(0.16, 0.015, 0.19, 0.0135, A - 0.012, 0, 20);
    const camslot = rbox(0.09, 0.006, 0.002, 0.07, A - 0.012, 0.0205, 0.001);
    const orod = [
      cylX(0.16, 0.0075, 0.5, 0.0075, A - 0.047, 0, 12), // operating rod to the piston
      rbox(0.014, 0.05, 0.02, 0.17, A - 0.03, 0, 0.003), // link down to the rod
      cylX(0.5, 0.0125, 0.525, 0.0125, A - 0.047, 0, 16), // piston head
    ];
    // cocking handle through the right wall
    const handleStem = cylZ(0.004, 0.05, 0.03, A + 0.004, 0.044, 10);
    const handleKnob = rbox(0.018, 0.012, 0.014, 0.03, A + 0.004, 0.071, 0.004);
    root.add(
      makePart("part_bolt", [0.15, A - 0.012, 0], [
        mesh(mergeGeometries([...carrier, head]), M.steel),
        mesh(camslot, M.hole),
        mesh(mergeGeometries(orod), M.wear),
        mesh(mergeGeometries([handleStem, handleKnob]), M.black),
      ])
    );
  }

  /* ======================= COVER ASSEMBLY ======================= */
  {
    const hood = [
      rbox(0.31, 0.012, 0.096, -0.015, A + 0.052, 0, 0.004), // top plate
      rbox(0.31, 0.03, 0.008, -0.015, A + 0.0375, 0.0465, 0.003),
      rbox(0.31, 0.03, 0.008, -0.015, A + 0.0375, -0.0465, 0.003),
      rbox(0.012, 0.03, 0.096, 0.145, A + 0.0375, 0, 0.003), // front lip
      cylZ(0.0065, 0.1, 0.148, A + 0.05, 0, 12), // hinge knuckle
    ];
    const latches = [
      rbox(0.03, 0.02, 0.01, -0.15, A + 0.04, 0.0525, 0.003),
      rbox(0.03, 0.02, 0.01, -0.15, A + 0.04, -0.0525, 0.003),
    ];
    root.add(
      makePart("part_cover", [-0.015, A + 0.04, 0], [
        mesh(mergeGeometries(hood), M.black),
        mesh(rail(-0.16, 0.13, A + 0.058), M.black),
        mesh(mergeGeometries(latches), M.steel),
      ])
    );
  }

  /* ======================= FEED TRAY ======================= */
  {
    const tray = [
      rbox(0.2, 0.005, 0.074, 0.045, A + 0.0215, 0, 0.002),
      rbox(0.2, 0.014, 0.004, 0.045, A + 0.0165, 0.035, 0.001),
      rbox(0.2, 0.014, 0.004, 0.045, A + 0.0165, -0.035, 0.001),
      rbox(0.18, 0.007, 0.014, 0.045, A + 0.0275, -0.018, 0.002), // cartridge guide rib
      rbox(0.05, 0.008, 0.02, -0.03, A + 0.027, 0.02, 0.002), // pawl
      rbox(0.02, 0.01, 0.074, 0.13, A + 0.0265, 0, 0.002), // front stop
    ];
    root.add(makePart("part_feedtray", [0.045, A + 0.02, 0], [mesh(mergeGeometries(tray), M.wear)]));
  }

  return { root };
}
