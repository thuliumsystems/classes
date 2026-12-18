/**
 * m240b_standin.js — procedural M240B-style model (original geometry, no third-party asset).
 *
 * Follows the weapon's real layout and operator-level groups for FM 3-22.68 field strip.
 * Replace with a scanned/authored GLB at any time (see models/README.md).
 *
 * Axes: +X = muzzle direction, +Y = up, +Z = weapon's right side. Metres. Bore axis height = A.
 */
import { kit } from "./kit.js";

const A = 0.3; // bore axis height above the ground (bipod extended)

export function build() {
  const { THREE, M, T, rbox, cylX, cylY, cylZ, rail, profile, coil, strut, mesh, makePart, merge } = kit(A);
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
      // reinforcement side rails along receiver walls
      rbox(0.46, 0.012, 0.004, -0.04, A - 0.044, 0.044, 0.0015),
      rbox(0.46, 0.012, 0.004, -0.04, A - 0.044, -0.044, 0.0015),
      // top deck behind the cover
      rbox(0.125, 0.012, 0.092, -0.2325, A + 0.0295, 0, 0.003),
      // front block (barrel socket / trunnion)
      rbox(0.075, 0.115, 0.095, 0.2025, A - 0.0035, 0, 0.006),
      // rear back-plate frame (opening for the buffer / bolt)
      rbox(0.04, 0.085, 0.02, -0.315, A - 0.005, 0.0375, 0.004),
      rbox(0.04, 0.085, 0.02, -0.315, A - 0.005, -0.0375, 0.004),
      rbox(0.04, 0.028, 0.095, -0.315, A + 0.0395, 0, 0.004),
      rbox(0.04, 0.022, 0.095, -0.315, A - 0.0475, 0, 0.004),
      // rear sight base + protective ears + leaf
      rbox(0.038, 0.016, 0.044, -0.285, A + 0.052, 0, 0.002),
      rbox(0.024, 0.024, 0.004, -0.286, A + 0.068, 0.02, 0.0015),
      rbox(0.024, 0.024, 0.004, -0.286, A + 0.068, -0.02, 0.0015),
      rbox(0.004, 0.03, 0.03, -0.29, A + 0.075, 0, 0.0015, 0, 0, -0.32),
      // sling lug + ejection port dust cover lip
      rbox(0.02, 0.014, 0.012, -0.24, A - 0.052, 0.052, 0.003),
      rbox(0.082, 0.008, 0.008, -0.03, A - 0.052, 0.045, 0.002),
    ];

    // Signature M240B receiver rivets along both side walls
    const rivets = [];
    for (const z of [0.0435, -0.0435]) {
      for (let i = 0; i < 6; i++) {
        const x = -0.25 + i * 0.078;
        rivets.push(cylZ(0.0032, 0.003, x, A - 0.044, z, 10));
        rivets.push(cylZ(0.0032, 0.003, x, A + 0.016, z, 10));
      }
      // trunnion rivets
      rivets.push(cylZ(0.004, 0.003, 0.19, A + 0.022, z * 1.1, 10));
      rivets.push(cylZ(0.004, 0.003, 0.19, A - 0.028, z * 1.1, 10));
    }
    // Back plate latch under rear receiver
    rivets.push(rbox(0.022, 0.012, 0.028, -0.32, A - 0.058, 0, 0.003));
    // Barrel locking latch on left side of trunnion
    rivets.push(rbox(0.024, 0.018, 0.012, 0.215, A - 0.012, -0.052, 0.003));

    // Barrel socket collar and gas cylinder under the barrel
    const tubes = [
      cylX(0.24, 0.031, 0.275, 0.031, A),
      cylX(0.24, 0.0135, 0.495, 0.0135, A - 0.047, 0, 20),
      cylX(0.495, 0.018, 0.535, 0.0175, A - 0.047, 0, 20), // regulator collar
      cylX(0.535, 0.014, 0.548, 0.013, A - 0.047, 0, 16), // gas plug tip
    ];
    // Lower forward handguard / heat shield under gas tube
    const lowerGuard = [
      rbox(0.18, 0.022, 0.052, 0.34, A - 0.068, 0, 0.006),
      rbox(0.18, 0.024, 0.007, 0.34, A - 0.054, 0.024, 0.002),
      rbox(0.18, 0.024, 0.007, 0.34, A - 0.054, -0.024, 0.002),
    ];

    // Row of vent holes + charging handle track slot on the right wall
    const holes = [
      rbox(0.26, 0.007, 0.003, -0.05, A + 0.004, 0.0434, 0.001), // cocking handle track
      rbox(0.072, 0.012, 0.002, 0.07, A - 0.012, 0.0434, 0.001), // ejection-side recess
    ];
    for (let i = 0; i < 6; i++) holes.push(cylZ(0.005, 0.002, -0.27 + i * 0.03, A - 0.008, 0.0435, 12));
    const socket = new THREE.CircleGeometry(0.021, 24).rotateY(Math.PI / 2).translate(0.2755, A, 0);

    // Barrel-locking latch bracket, forward rail, and non-reciprocating cocking handle on receiver track
    const small = [
      rbox(0.03, 0.016, 0.03, 0.245, A - 0.0725, 0, 0.003),
      rail(0.17, 0.235, A + 0.057),
      cylZ(0.0048, 0.054, 0.03, A + 0.004, 0.045, 12),
      rbox(0.022, 0.016, 0.018, 0.03, A + 0.004, 0.074, 0.004),
    ];

    // Gas regulator brass indicator band
    const regBand = cylX(0.505, 0.0185, 0.514, 0.0185, A - 0.047, 0, 20);

    root.add(
      makePart("part_receiver", [0, A, 0], [
        mesh(merge(body), M.park),
        mesh(merge(rivets), M.wear),
        mesh(merge(tubes), M.black),
        mesh(merge(lowerGuard), M.poly),
        mesh(merge(holes), M.hole),
        mesh(socket, M.hole),
        mesh(merge(small), M.black),
        mesh(regBand, M.brass),
      ])
    );
  }

  /* ======================= BIPOD (static scenery) ======================= */
  {
    const bipod = new THREE.Group();
    bipod.name = "bipod";
    const hingeX = 0.46;
    const mount = [
      rbox(0.052, 0.028, 0.064, hingeX, A - 0.074, 0, 0.004),
      cylZ(0.007, 0.072, hingeX, A - 0.078, 0, 12),
    ];
    const legs = [];
    const collars = [];
    const feet = [];
    for (const s of [1, -1]) {
      const top = [hingeX, A - 0.078, s * 0.032];
      const bot = [hingeX + 0.1, 0.014, s * 0.2];
      const mid = top.map((v, i) => (v + bot[i]) / 2);
      legs.push(strut(top, mid, 0.0095), strut(mid, bot, 0.0075));
      collars.push(strut(mid.map((v, i) => v - (bot[i] - top[i]) * 0.05), mid.map((v, i) => v + (bot[i] - top[i]) * 0.05), 0.012));
      feet.push(rbox(0.044, 0.016, 0.032, bot[0] + 0.005, 0.008, bot[2], 0.005));
    }
    bipod.add(
      mesh(merge([...mount, ...legs]), M.park),
      mesh(merge(collars), M.black),
      mesh(merge(feet), M.rubber)
    );
    root.add(bipod);
  }

  /* ======================= BARREL ASSEMBLY (barrel + heat shield + carrying handle) ======================= */
  {
    const bore = [
      cylX(0.255, 0.0185, 0.33, 0.0185), // breech end (enters the socket)
      cylX(0.33, 0.0225, 0.378, 0.0225), // chamber shoulder
      cylX(0.378, 0.014, 0.62, 0.013, A, 0, 28), // heavy mid barrel
      cylX(0.62, 0.013, 0.8, 0.0115, A, 0, 24), // tapered forward barrel
      cylX(0.602, 0.024, 0.616, 0.022, A, 0, 24), // front heat shield collar
    ];
    const flash = [
      cylX(0.8, 0.0165, 0.815, 0.0185, A, 0, 24),
      cylX(0.815, 0.0185, 0.868, 0.0185, A, 0, 24),
      cylX(0.868, 0.0185, 0.874, 0.0155, A, 0, 24),
    ];
    // Heat shield: perforated shroud + stiffening ribs
    const shield = [
      cylX(0.38, 0.0275, 0.602, 0.0275, A, 0, 32),
      cylX(0.38, 0.0295, 0.39, 0.0295, A, 0, 28),
      cylX(0.592, 0.0295, 0.602, 0.0295, A, 0, 28),
    ];
    const slots = [];
    for (let i = 0; i < 9; i++) {
      const x = 0.404 + i * 0.022;
      for (const phi of [0, 0.65, -0.65, 1.3, -1.3]) {
        const r = 0.0279;
        slots.push(rbox(0.013, 0.0032, 0.0065, x, A + Math.cos(phi) * r, Math.sin(phi) * r, 0.001, phi, 0, 0));
      }
    }
    // Flash-hider milled slots
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      slots.push(rbox(0.042, 0.0032, 0.0055, 0.84, A + Math.cos(a) * 0.0188, Math.sin(a) * 0.0188, 0.001, a, 0, 0));
    }
    const muzzle = new THREE.CircleGeometry(0.0078, 18).rotateY(Math.PI / 2).translate(0.8745, A, 0);

    // Carrying handle (folded along top-right)
    const handle = [
      rbox(0.012, 0.026, 0.018, 0.43, A + 0.0405, 0, 0.003),
      rbox(0.012, 0.026, 0.018, 0.57, A + 0.0405, 0, 0.003),
      rbox(0.16, 0.009, 0.018, 0.5, A + 0.056, 0, 0.004),
    ];
    const gripParts = [rbox(0.088, 0.016, 0.024, 0.5, A + 0.057, 0, 0.006)];
    for (let i = 0; i < 5; i++) gripParts.push(rbox(0.005, 0.0175, 0.0255, 0.472 + i * 0.014, A + 0.057, 0, 0.001));

    // Front sight block + hooded protective ears + post
    const sight = [
      rbox(0.032, 0.014, 0.022, 0.72, A + 0.0185, 0, 0.002),
      rbox(0.004, 0.026, 0.0045, 0.72, A + 0.037, 0, 0.001),
      rbox(0.007, 0.028, 0.003, 0.72, A + 0.034, 0.012, 0.001),
      rbox(0.007, 0.028, 0.003, 0.72, A + 0.034, -0.012, 0.001),
    ];

    root.add(
      makePart("part_barrel", [0.56, A, 0], [
        mesh(merge(bore), M.barrel),
        mesh(merge(flash), M.black),
        mesh(merge(shield), M.black),
        mesh(merge(slots), M.hole),
        mesh(muzzle, M.hole),
        mesh(merge(handle), M.steel),
        mesh(merge(gripParts), M.poly),
        mesh(merge(sight), M.park),
      ])
    );
  }

  /* ======================= TRIGGER HOUSING + PISTOL GRIP ======================= */
  {
    const housing = [
      rbox(0.2, 0.042, 0.072, -0.12, A - 0.079, 0, 0.005),
      rbox(0.05, 0.018, 0.06, -0.19, A - 0.055, 0, 0.003),
    ];
    // Pistol grip: raked side profile, extruded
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
    // Grip side texture ribs
    const gripRibs = [];
    for (let i = 0; i < 4; i++) {
      for (const s of [1, -1]) {
        gripRibs.push(rbox(0.028, 0.005, 0.003, -0.186 - i * 0.004, A - 0.13 - i * 0.016, s * 0.02, 0.001, 0, 0, 0.2));
      }
    }
    // Trigger guard (half torus) + curved trigger
    const guard = new THREE.TorusGeometry(0.03, 0.0035, 8, 24, Math.PI).rotateZ(Math.PI);
    guard.translate(-0.095, A - 0.101, 0);
    const trig = rbox(0.006, 0.028, 0.012, -0.1, A - 0.115, 0, 0.002, 0, 0, 0.25);
    // Retention spring pin + crossbolt safety selector with red "F" ring
    const pin = cylZ(0.0035, 0.086, -0.045, A - 0.078, 0, 12);
    const safetyBtn = cylZ(0.0055, 0.082, -0.148, A - 0.086, 0, 14);
    const safetyRing = cylZ(0.0058, 0.004, -0.148, A - 0.086, 0.038, 14);

    root.add(
      makePart("part_trigger", [-0.12, A - 0.08, 0], [
        mesh(merge(housing), M.park),
        mesh(merge([grip, ...gripRibs]), M.poly),
        mesh(merge([guard, trig]), M.black),
        mesh(merge([pin, safetyBtn]), M.steel),
        mesh(safetyRing, M.safetyRed),
      ])
    );
  }

  /* ======================= BUTTSTOCK + BUFFER ASSEMBLY ======================= */
  {
    const body = profile(
      [
        [-0.4, 0.04],
        [-0.56, 0.048],
        [-0.62, 0.062],
        [-0.7, 0.07],
        [-0.7, -0.115],
        [-0.62, -0.082],
        [-0.5, -0.052],
        [-0.4, -0.04],
      ],
      0.05,
      0.01
    );
    const pad = rbox(0.022, 0.19, 0.074, -0.714, A - 0.0225, 0, 0.007);
    const buffer = [
      cylX(-0.402, 0.021, -0.335, 0.021, A, 0, 24),
      cylX(-0.41, 0.027, -0.4, 0.027, A, 0, 24),
      rbox(0.016, 0.014, 0.03, -0.62, A - 0.092, 0, 0.003), // rear sling swivel mount
    ];
    const ribs = [];
    for (let i = 0; i < 4; i++) {
      for (const s of [1, -1]) ribs.push(rbox(0.012, 0.045, 0.004, -0.46 - i * 0.04, A, s * 0.0352, 0.001));
    }
    // Hydraulic shoulder rest bar on top
    const restBar = rbox(0.095, 0.008, 0.068, -0.64, A + 0.072, 0, 0.003);

    root.add(
      makePart("part_stock", [-0.54, A, 0], [
        mesh(merge([body, ...ribs]), M.poly),
        mesh(pad, M.rubber),
        mesh(merge(buffer), M.steel),
        mesh(restBar, M.black),
      ])
    );
  }

  /* ======================= DRIVING SPRING ROD ASSEMBLY ======================= */
  {
    const rod = cylX(-0.385, 0.006, -0.05, 0.006, A, 0, 14);
    const cap = cylX(-0.39, 0.02, -0.375, 0.02, A, 0, 24);
    const guide = cylX(-0.1, 0.016, -0.085, 0.016, A, 0, 20);
    const springCoil = coil(-0.37, -0.105, 0.0135, 15, 0.0018, A);
    root.add(
      makePart("part_spring", [-0.22, A, 0], [
        mesh(merge([rod, guide]), M.steel),
        mesh(cap, M.wear),
        mesh(springCoil, M.steel),
      ])
    );
  }

  /* ======================= BOLT + OPERATING ROD ASSEMBLY ======================= */
  {
    const carrier = [
      rbox(0.21, 0.032, 0.042, 0.055, A - 0.011, 0, 0.004), // main bolt carrier body
      rbox(0.055, 0.022, 0.032, 0.015, A + 0.011, 0, 0.003), // top feed cam roller lug
      cylY(0.006, 0.006, 0.014, 0.015, A + 0.025, 0, 12), // feed cam roller
      cylX(0.16, 0.0155, 0.195, 0.014, A - 0.011, 0, 22), // bolt head
      rbox(0.038, 0.009, 0.012, 0.155, A - 0.006, 0.016, 0.002), // extractor
      rbox(0.052, 0.014, 0.032, -0.02, A - 0.028, 0, 0.003), // sear notch block
    ];
    const camslot = rbox(0.095, 0.007, 0.003, 0.065, A - 0.011, 0.0215, 0.001);
    const orod = [
      cylX(0.155, 0.008, 0.495, 0.008, A - 0.047, 0, 16), // operating rod to gas piston
      rbox(0.02, 0.052, 0.022, 0.168, A - 0.029, 0, 0.003), // operating rod yoke/link
      cylX(0.495, 0.013, 0.528, 0.013, A - 0.047, 0, 20), // gas piston head
    ];
    // Bright machined piston rings + guide collar on operating rod
    const rings = [
      cylX(0.501, 0.0142, 0.505, 0.0142, A - 0.047, 0, 20),
      cylX(0.511, 0.0142, 0.515, 0.0142, A - 0.047, 0, 20),
      cylX(0.521, 0.0142, 0.525, 0.0142, A - 0.047, 0, 20),
      cylX(0.28, 0.011, 0.295, 0.011, A - 0.047, 0, 16),
    ];
    root.add(
      makePart("part_bolt", [0.15, A - 0.012, 0], [
        mesh(merge([...carrier, ...rings]), M.steel),
        mesh(camslot, M.hole),
        mesh(merge(orod), M.wear),
      ])
    );
  }

  /* ======================= COVER ASSEMBLY (hinged at front x=0.148) ======================= */
  {
    const hood = [
      rbox(0.31, 0.012, 0.096, -0.015, A + 0.052, 0, 0.004), // top plate
      rbox(0.31, 0.03, 0.008, -0.015, A + 0.0375, 0.0465, 0.003),
      rbox(0.31, 0.03, 0.008, -0.015, A + 0.0375, -0.0465, 0.003),
      rbox(0.012, 0.03, 0.096, 0.145, A + 0.0375, 0, 0.003), // front lip
      cylZ(0.0065, 0.102, 0.148, A + 0.05, 0, 14), // hinge knuckle
    ];
    const latches = [
      rbox(0.03, 0.022, 0.011, -0.15, A + 0.04, 0.0525, 0.003),
      rbox(0.03, 0.022, 0.011, -0.15, A + 0.04, -0.0525, 0.003),
      cylZ(0.0035, 0.11, 0.148, A + 0.05, 0, 12), // hinge pin
    ];
    // Pivot at front hinge so cover swings up realistically during Clear / 4-point check!
    root.add(
      makePart("part_cover", [0.148, A + 0.05, 0], [
        mesh(merge(hood), M.black),
        mesh(rail(-0.16, 0.13, A + 0.058), M.black),
        mesh(merge(latches), M.steel),
      ])
    );
  }

  /* ======================= FEED TRAY (hinged at front x=0.14) ======================= */
  {
    const tray = [
      rbox(0.2, 0.005, 0.074, 0.045, A + 0.0215, 0, 0.002),
      rbox(0.2, 0.014, 0.004, 0.045, A + 0.0165, 0.035, 0.001),
      rbox(0.2, 0.014, 0.004, 0.045, A + 0.0165, -0.035, 0.001),
      rbox(0.18, 0.007, 0.014, 0.045, A + 0.0275, -0.018, 0.002), // cartridge guide rib
      rbox(0.05, 0.008, 0.02, -0.03, A + 0.027, 0.02, 0.002), // pawl
      rbox(0.02, 0.01, 0.074, 0.13, A + 0.0265, 0, 0.002), // front stop
    ];
    root.add(makePart("part_feedtray", [0.14, A + 0.022, 0], [mesh(merge(tray), M.wear)]));
  }

  return { root };
}
