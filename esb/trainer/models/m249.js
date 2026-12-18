/**
 * m249.js — procedural M249 SAW-style model (original geometry, no third-party asset).
 * Groups follow the eight major groups used in FM 3-22.68 general disassembly.
 * Contract: top-level `part_*` nodes are the groups; origin = pivot; the rest is scenery.
 */
import { kit } from "./kit.js";

const A = 0.27;

export function build() {
  const { THREE, M, T, rbox, cylX, cylZ, rail, profile, coil, strut, mesh, makePart, merge } = kit(A);
  const root = new THREE.Group();
  root.name = "m249";

  /* ===== RECEIVER (stays on bipod) ===== */
  {
    const body = [
      rbox(0.52, 0.012, 0.084, -0.02, A - 0.05, 0, 0.004),
      rbox(0.52, 0.07, 0.01, -0.02, A - 0.012, -0.037, 0.003),
      rbox(0.22, 0.07, 0.01, -0.17, A - 0.012, 0.037, 0.003),
      rbox(0.2, 0.07, 0.01, 0.12, A - 0.012, 0.037, 0.003),
      rbox(0.08, 0.02, 0.01, -0.03, A - 0.04, 0.037, 0.003),
      rbox(0.13, 0.012, 0.09, -0.225, A + 0.029, 0, 0.003), // rear deck
      rbox(0.075, 0.115, 0.09, 0.2025, A - 0.0035, 0, 0.006), // barrel socket block
      rbox(0.04, 0.085, 0.02, -0.3, A - 0.005, 0.035, 0.004), // rear frame
      rbox(0.04, 0.085, 0.02, -0.3, A - 0.005, -0.035, 0.004),
      rbox(0.04, 0.026, 0.09, -0.3, A + 0.038, 0, 0.004),
      rbox(0.04, 0.022, 0.09, -0.3, A - 0.0475, 0, 0.004),
      rbox(0.1, 0.07, 0.07, 0.06, A - 0.09, 0, 0.005), // box-mag feed well below
      // Signature angled STANAG magazine well on left side
      rbox(0.07, 0.065, 0.038, 0.06, A - 0.05, -0.052, 0.004, 0.45, 0, 0),
      // Rear sight base + windage drum + protective ears
      rbox(0.038, 0.016, 0.044, -0.27, A + 0.052, 0, 0.002),
      rbox(0.022, 0.024, 0.004, -0.275, A + 0.068, 0.019, 0.0015),
      rbox(0.022, 0.024, 0.004, -0.275, A + 0.068, -0.019, 0.0015),
      rbox(0.004, 0.03, 0.028, -0.275, A + 0.075, 0, 0.0015, 0, 0, -0.28),
      // Barrel lock lever (left side)
      rbox(0.022, 0.014, 0.016, 0.235, A - 0.018, -0.049, 0.003),
    ];

    const rivets = [];
    for (const z of [0.0425, -0.0425]) {
      for (let i = 0; i < 6; i++) {
        const x = -0.24 + i * 0.078;
        rivets.push(cylZ(0.003, 0.0028, x, A - 0.042, z, 10));
        rivets.push(cylZ(0.003, 0.0028, x, A + 0.014, z, 10));
      }
    }
    const gas = [
      cylX(0.24, 0.011, 0.5, 0.011, A + 0.036, 0, 20),
      cylX(0.5, 0.016, 0.53, 0.016, A + 0.036, 0, 20),
      cylX(0.24, 0.028, 0.275, 0.028, A),
      // Non-reciprocating cocking handle on right receiver rail
      cylZ(0.0048, 0.054, 0.06, A + 0.004, 0.044, 12),
      rbox(0.022, 0.015, 0.018, 0.06, A + 0.004, 0.073, 0.004),
    ];
    const socket = new THREE.CircleGeometry(0.02, 24).rotateY(Math.PI / 2).translate(0.2755, A, 0);
    const holes = [
      rbox(0.24, 0.007, 0.003, -0.04, A + 0.004, 0.0424, 0.001), // cocking handle slot
      rbox(0.07, 0.012, 0.002, 0.07, A - 0.012, 0.0422, 0.001),
    ];
    for (let i = 0; i < 5; i++) holes.push(cylZ(0.005, 0.002, -0.25 + i * 0.03, A - 0.006, 0.0425, 12));

    root.add(
      makePart("part_receiver", [0, A, 0], [
        mesh(merge(body), M.park),
        mesh(merge(rivets), M.wear),
        mesh(merge(gas), M.black),
        mesh(merge(holes), M.hole),
        mesh(socket, M.hole),
        mesh(rbox(0.1, 0.004, 0.07, 0.06, A - 0.126, 0, 0.001), M.hole),
      ])
    );
  }

  /* ===== BIPOD (scenery) ===== */
  {
    const g = new THREE.Group();
    g.name = "bipod";
    const hx = 0.52;
    const legs = [];
    const collars = [];
    const feet = [];
    for (const s of [1, -1]) {
      const top = [hx, A - 0.045, s * 0.03];
      const bot = [hx + 0.1, 0.014, s * 0.19];
      const mid = top.map((v, i) => (v + bot[i]) / 2);
      legs.push(strut(top, mid, 0.0085), strut(mid, bot, 0.007));
      collars.push(strut(mid.map((v, i) => v - (bot[i] - top[i]) * 0.05), mid.map((v, i) => v + (bot[i] - top[i]) * 0.05), 0.011));
      feet.push(rbox(0.038, 0.016, 0.028, bot[0] + 0.005, 0.008, bot[2], 0.005));
    }
    g.add(
      mesh(merge([rbox(0.048, 0.026, 0.062, hx, A - 0.042, 0, 0.004), ...legs]), M.park),
      mesh(merge(collars), M.black),
      mesh(merge(feet), M.rubber)
    );
    root.add(g);
  }

  /* ===== STOCK ===== */
  {
    const body = profile(
      [[-0.36, 0.045], [-0.55, 0.05], [-0.65, 0.058], [-0.665, -0.095], [-0.55, -0.07], [-0.36, -0.045]],
      0.04, 0.008
    );
    const latchHole = cylZ(0.005, 0.003, -0.4, A - 0.025, 0.0285, 10);
    root.add(
      makePart("part_stock", [-0.52, A, 0], [
        mesh(body, M.poly),
        mesh(rbox(0.02, 0.15, 0.07, -0.676, A - 0.018, 0, 0.006), M.rubber),
        mesh(rbox(0.11, 0.012, 0.072, -0.52, A - 0.082, 0, 0.004), M.black), // folding shoulder rest
        mesh(merge([cylX(-0.365, 0.02, -0.33, 0.02, A, 0, 24), cylX(-0.37, 0.026, -0.36, 0.026, A, 0, 24)]), M.steel),
        mesh(latchHole, M.hole),
      ])
    );
  }

  /* ===== BUFFER + DRIVING SPRING + GUIDE ROD ===== */
  {
    root.add(
      makePart("part_buffer", [-0.18, A, 0], [
        mesh(cylX(-0.33, 0.02, -0.22, 0.02, A, 0, 24), M.wear),
        mesh(merge([cylX(-0.22, 0.006, -0.02, 0.006, A, 0, 14), rbox(0.02, 0.04, 0.02, -0.215, A + 0.02, 0, 0.003)]), M.steel),
        mesh(coil(-0.21, -0.04, 0.012, 12), M.steel),
      ])
    );
  }

  /* ===== BOLT + OPERATING ROD (unit) ===== */
  {
    const carrier = [
      rbox(0.21, 0.031, 0.04, 0.065, A - 0.008, 0, 0.004),
      rbox(0.054, 0.02, 0.03, 0.025, A + 0.012, 0, 0.003),
      cylX(0.17, 0.015, 0.198, 0.0135, A - 0.008, 0, 22),
      rbox(0.035, 0.009, 0.012, 0.16, A - 0.004, 0.015, 0.002), // extractor
      cylX(0.504, 0.0132, 0.508, 0.0132, A + 0.036, 0, 18), // piston ring 1
      cylX(0.514, 0.0132, 0.518, 0.0132, A + 0.036, 0, 18), // piston ring 2
    ];
    const rod = [
      rbox(0.018, 0.056, 0.022, 0.175, A + 0.018, 0, 0.003),
      cylX(0.17, 0.008, 0.5, 0.008, A + 0.036, 0, 16),
      cylX(0.5, 0.0122, 0.526, 0.0122, A + 0.036, 0, 20),
    ];
    root.add(
      makePart("part_bolt", [0.15, A, 0], [
        mesh(merge(carrier), M.steel),
        mesh(merge(rod), M.wear),
      ])
    );
  }

  /* ===== COVER (hinged at front x=0.142) ===== */
  {
    const hood = [
      rbox(0.3, 0.012, 0.094, -0.01, A + 0.052, 0, 0.004),
      rbox(0.3, 0.03, 0.008, -0.01, A + 0.037, 0.0455, 0.003),
      rbox(0.3, 0.03, 0.008, -0.01, A + 0.037, -0.0455, 0.003),
      rbox(0.012, 0.03, 0.094, 0.14, A + 0.037, 0, 0.003),
      cylZ(0.006, 0.098, 0.142, A + 0.05, 0, 14), // hinge knuckle
    ];
    const latches = [
      rbox(0.028, 0.02, 0.01, -0.14, A + 0.04, 0.051, 0.003),
      rbox(0.028, 0.02, 0.01, -0.14, A + 0.04, -0.051, 0.003),
      cylZ(0.0032, 0.106, 0.142, A + 0.05, 0, 12), // hinge pin
    ];
    root.add(
      makePart("part_cover", [0.142, A + 0.05, 0], [
        mesh(merge(hood), M.black),
        mesh(rail(-0.15, 0.13, A + 0.058), M.black),
        mesh(merge(latches), M.steel),
      ])
    );
  }

  /* ===== FEED TRAY + HANGER (hinged at front x=0.138) ===== */
  {
    const tray = [
      rbox(0.2, 0.005, 0.072, 0.04, A + 0.0215, 0, 0.002),
      rbox(0.2, 0.014, 0.004, 0.04, A + 0.0165, 0.034, 0.001),
      rbox(0.2, 0.014, 0.004, 0.04, A + 0.0165, -0.034, 0.001),
      rbox(0.16, 0.007, 0.014, 0.04, A + 0.0275, -0.016, 0.002),
      rbox(0.05, 0.008, 0.02, -0.03, A + 0.027, 0.02, 0.002),
      rbox(0.02, 0.01, 0.072, 0.125, A + 0.0265, 0, 0.002),
    ];
    root.add(makePart("part_feedtray", [0.138, A + 0.022, 0], [mesh(merge(tray), M.wear)]));
  }

  /* ===== BARREL (quick-change, carrying handle, heat shield, flash hider) ===== */
  {
    const tube = [
      cylX(0.255, 0.017, 0.32, 0.017),
      cylX(0.32, 0.0205, 0.36, 0.0205),
      cylX(0.36, 0.0125, 0.76, 0.0105, A, 0, 26),
      rbox(0.052, 0.026, 0.026, 0.43, A + 0.018, 0, 0.003), // gas regulator block
    ];
    const flash = [
      cylX(0.76, 0.0155, 0.775, 0.017, A, 0, 24),
      cylX(0.775, 0.017, 0.83, 0.017, A, 0, 24),
      cylX(0.83, 0.017, 0.835, 0.0145, A, 0, 24),
    ];
    // Top ventilated heat shield over barrel
    const shield = rbox(0.24, 0.018, 0.042, 0.48, A + 0.02, 0, 0.005);
    const slots = [];
    for (let i = 0; i < 7; i++) {
      slots.push(rbox(0.018, 0.004, 0.016, 0.39 + i * 0.03, A + 0.0294, 0, 0.001));
    }
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      slots.push(rbox(0.04, 0.0032, 0.0055, 0.802, A + Math.cos(a) * 0.0173, Math.sin(a) * 0.0173, 0.001, a, 0, 0));
    }
    const handle = [
      rbox(0.012, 0.045, 0.012, 0.36, A + 0.048, 0.02, 0.003),
      rbox(0.012, 0.045, 0.012, 0.36, A + 0.048, -0.02, 0.003),
      rbox(0.012, 0.045, 0.012, 0.56, A + 0.048, 0.02, 0.003),
      rbox(0.012, 0.045, 0.012, 0.56, A + 0.048, -0.02, 0.003),
      rbox(0.2, 0.008, 0.044, 0.46, A + 0.073, 0, 0.003),
    ];
    const handleGrip = rbox(0.095, 0.015, 0.026, 0.46, A + 0.074, 0, 0.005);
    const sight = [
      rbox(0.026, 0.012, 0.02, 0.68, A + 0.017, 0, 0.002),
      rbox(0.004, 0.026, 0.005, 0.68, A + 0.035, 0, 0.001),
      rbox(0.006, 0.026, 0.003, 0.68, A + 0.031, 0.011, 0.001),
      rbox(0.006, 0.026, 0.003, 0.68, A + 0.031, -0.011, 0.001),
    ];
    root.add(
      makePart("part_barrel", [0.55, A, 0], [
        mesh(merge(tube), M.barrel),
        mesh(merge(flash), M.black),
        mesh(shield, M.black),
        mesh(merge(slots), M.hole),
        mesh(new THREE.CircleGeometry(0.0065, 16).rotateY(Math.PI / 2).translate(0.8355, A, 0), M.hole),
        mesh(merge(handle), M.steel),
        mesh(handleGrip, M.poly),
        mesh(merge(sight), M.park),
      ])
    );
  }

  /* ===== TRIGGER MECHANISM + PISTOL GRIP ===== */
  {
    const gs = new THREE.Shape();
    gs.moveTo(0, 0); gs.lineTo(0.05, 0); gs.lineTo(0.03, -0.115); gs.lineTo(-0.014, -0.12); gs.lineTo(-0.026, -0.098); gs.lineTo(0, 0);
    const grip = new THREE.ExtrudeGeometry(gs, { depth: 0.028, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3 });
    grip.translate(-0.2, A - 0.09, -0.014);
    const guard = new THREE.TorusGeometry(0.03, 0.0035, 8, 24, Math.PI).rotateZ(Math.PI).translate(-0.09, A - 0.092, 0);
    // Crossbolt safety with red "F" ring
    const safetyBtn = cylZ(0.0052, 0.08, -0.135, A - 0.082, 0, 14);
    const safetyRing = cylZ(0.0056, 0.004, -0.135, A - 0.082, 0.037, 14);

    root.add(
      makePart("part_trigger", [-0.11, A - 0.075, 0], [
        mesh(merge([rbox(0.19, 0.04, 0.07, -0.105, A - 0.074, 0, 0.005), rbox(0.04, 0.016, 0.06, -0.19, A - 0.05, 0, 0.003)]), M.park),
        mesh(grip, M.poly),
        mesh(merge([guard, rbox(0.006, 0.028, 0.012, -0.095, A - 0.106, 0, 0.002, 0, 0, 0.25)]), M.black),
        mesh(merge([cylZ(0.0032, 0.08, -0.02, A - 0.072, 0, 10), safetyBtn]), M.steel),
        mesh(safetyRing, M.safetyRed),
      ])
    );
  }

  /* ===== FOREARM (lower handguard) ===== */
  {
    const fa = [
      rbox(0.3, 0.036, 0.08, 0.35, A - 0.042, 0, 0.006),
      rbox(0.3, 0.05, 0.008, 0.35, A - 0.016, 0.036, 0.003),
      rbox(0.3, 0.05, 0.008, 0.35, A - 0.016, -0.036, 0.003),
    ];
    const vents = [];
    for (let i = 0; i < 8; i++) {
      vents.push(rbox(0.016, 0.014, 0.002, 0.24 + i * 0.033, A - 0.016, 0.0404, 0.001));
      vents.push(rbox(0.016, 0.014, 0.002, 0.24 + i * 0.033, A - 0.016, -0.0404, 0.001));
    }
    root.add(
      makePart("part_forearm", [0.35, A - 0.03, 0], [
        mesh(merge(fa), M.od),
        mesh(merge(vents), M.hole),
        mesh(cylZ(0.0055, 0.002, 0.215, A - 0.045, 0.0405, 12), M.hole),
      ])
    );
  }

  return { root };
}
