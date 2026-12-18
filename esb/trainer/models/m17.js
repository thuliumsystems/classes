/**
 * m17.js — procedural M17 (SIG P320) Pistol model (original geometry, no third-party asset).
 * Groups follow ESB W6 operator field strip (30s Clear & Disassemble / 45s Assemble & Check).
 * Axes: +X = muzzle, +Y = up, +Z = weapon's right side. Metres. Bore axis height = A.
 */
import { kit } from "./kit.js";

const A = 0.135; // bore axis height above ground

export function build() {
  const { THREE, M, rbox, cylX, cylZ, rail, coil, mesh, makePart, merge } = kit(A);
  const root = new THREE.Group();
  root.name = "m17";

  /* ===== GRIP MODULE + FIRE CONTROL UNIT + CONTROLS (base) ===== */
  {
    // Grip frame & dust cover (Coyote Tan polymer)
    const gs = new THREE.Shape();
    gs.moveTo(-0.088, 0.008);
    gs.lineTo(-0.012, 0.008);
    gs.lineTo(-0.032, -0.105);
    gs.lineTo(-0.088, -0.098);
    gs.lineTo(-0.102, -0.042);
    gs.lineTo(-0.088, 0.008);
    const grip = new THREE.ExtrudeGeometry(gs, {
      depth: 0.028,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      bevelSegments: 3,
    });
    grip.translate(0, A - 0.015, -0.014);

    const dustCover = [
      rbox(0.165, 0.018, 0.028, -0.005, A - 0.02, 0, 0.003), // rail frame
      rbox(0.056, 0.005, 0.014, 0.004, A - 0.056, 0, 0.0015), // trigger guard bottom
      rbox(0.006, 0.032, 0.014, 0.032, A - 0.042, 0, 0.0015), // trigger guard front
      // Under-barrel accessory rail teeth
      rbox(0.048, 0.005, 0.022, 0.048, A - 0.031, 0, 0.001),
    ];
    // Black controls: takedown lever, slide stop, ambidextrous manual thumb safety, mag release, trigger
    const controls = [
      rbox(0.024, 0.008, 0.005, 0.012, A - 0.019, -0.017, 0.002), // takedown lever (left)
      cylZ(0.0045, 0.036, 0.004, A - 0.019, 0, 12), // takedown pin shaft
      rbox(0.026, 0.007, 0.004, -0.028, A - 0.014, -0.017, 0.0015), // slide catch lever (left)
      rbox(0.022, 0.007, 0.004, -0.028, A - 0.014, 0.017, 0.0015), // slide catch lever (right)
      rbox(0.018, 0.009, 0.006, -0.068, A - 0.009, -0.018, 0.002, 0, 0, 0.2), // thumb safety (left)
      rbox(0.018, 0.009, 0.006, -0.068, A - 0.009, 0.018, 0.002, 0, 0, 0.2), // thumb safety (right)
      rbox(0.01, 0.012, 0.005, -0.032, A - 0.044, -0.017, 0.002), // mag catch
      rbox(0.005, 0.024, 0.008, -0.002, A - 0.038, 0, 0.0015, 0, 0, 0.22), // trigger
    ];
    // Internal stainless steel FCU rails
    const fcu = [
      rbox(0.095, 0.008, 0.022, -0.02, A - 0.011, 0, 0.0015),
    ];

    root.add(
      makePart("part_frame", [-0.02, A - 0.04, 0], [
        mesh(merge([grip, ...dustCover]), M.tanPoly),
        mesh(merge(controls), M.black),
        mesh(merge(fcu), M.steel),
      ])
    );
  }

  /* ===== 17-ROUND MAGAZINE ===== */
  {
    const mag = [
      rbox(0.036, 0.105, 0.02, -0.062, A - 0.072, 0, 0.002, 0, 0, 0.2),
    ];
    const basepad = rbox(0.046, 0.012, 0.028, -0.076, A - 0.126, 0, 0.003);
    root.add(
      makePart("part_mag", [-0.065, A - 0.085, 0], [
        mesh(merge(mag), M.black),
        mesh(basepad, M.tanPoly),
      ])
    );
  }

  /* ===== SLIDE ASSEMBLY (Coyote Tan PVD + black sights & serrations) ===== */
  {
    const slide = [
      rbox(0.188, 0.026, 0.028, -0.006, A + 0.003, 0, 0.004), // main slide body
      rbox(0.045, 0.004, 0.022, -0.055, A + 0.017, 0, 0.001), // optics plate cover
    ];
    // Front & rear black steel night sights
    const sights = [
      rbox(0.012, 0.008, 0.005, 0.076, A + 0.019, 0, 0.001), // front sight
      rbox(0.014, 0.008, 0.02, -0.082, A + 0.019, 0, 0.001), // rear sight
    ];
    // Slide serrations & ejection port
    const details = [
      rbox(0.042, 0.014, 0.004, -0.008, A + 0.008, 0.0142, 0.001), // ejection port
    ];
    for (let i = 0; i < 6; i++) {
      for (const z of [0.0143, -0.0143]) {
        details.push(rbox(0.0025, 0.017, 0.0015, -0.086 + i * 0.006, A + 0.003, z, 0.0005, 0, 0, 0.18));
      }
    }
    for (let i = 0; i < 4; i++) {
      for (const z of [0.0143, -0.0143]) {
        details.push(rbox(0.0025, 0.015, 0.0015, 0.042 + i * 0.006, A + 0.003, z, 0.0005, 0, 0, 0.18));
      }
    }

    root.add(
      makePart("part_slide", [-0.006, A + 0.003, 0], [
        mesh(merge(slide), M.tanMetal),
        mesh(merge(sights), M.black),
        mesh(merge(details), M.hole),
      ])
    );
  }

  /* ===== BARREL (4.7" 9mm) ===== */
  {
    const barrel = [
      rbox(0.04, 0.018, 0.018, -0.008, A + 0.003, 0, 0.002), // chamber hood / locking block
      cylX(0.01, 0.0075, 0.092, 0.0075, A + 0.004, 0, 22), // barrel tube
    ];
    const muzzle = new THREE.CircleGeometry(0.0045, 16).rotateY(Math.PI / 2).translate(0.0925, A + 0.004, 0);
    root.add(
      makePart("part_barrel", [0.035, A + 0.004, 0], [
        mesh(merge(barrel), M.barrel),
        mesh(muzzle, M.hole),
      ])
    );
  }

  /* ===== RECOIL SPRING & GUIDE ROD ASSEMBLY ===== */
  {
    const guide = [
      cylX(-0.002, 0.0035, 0.082, 0.0035, A - 0.009, 0, 14), // guide rod
      cylX(-0.006, 0.007, -0.001, 0.007, A - 0.009, 0, 16), // rear lug flange
      cylX(0.08, 0.0055, 0.085, 0.0055, A - 0.009, 0, 14), // front cap
    ];
    const spring = coil(0.002, 0.078, 0.0058, 12, 0.0011, A - 0.009);
    root.add(
      makePart("part_recoil", [0.04, A - 0.009, 0], [
        mesh(merge(guide), M.wear),
        mesh(spring, M.steel),
      ])
    );
  }

  return { root };
}
