/**
 * m4.js — procedural M4 Carbine model (original geometry, no third-party asset).
 * Groups follow ESB W1 / TM 9-1005-319-23&P operator field strip.
 * Axes: +X = muzzle, +Y = up, +Z = weapon's right side. Metres. Bore axis height = A.
 */
import { kit } from "./kit.js";

const A = 0.24; // bore axis height above ground (clears 30-rd mag)

export function build() {
  const { THREE, M, T, rbox, cylX, cylY, cylZ, rail, profile, coil, mesh, makePart, merge } = kit(A);
  const root = new THREE.Group();
  root.name = "m4";

  /* ===== LOWER RECEIVER + BUFFER TUBE + COLLAPSIBLE STOCK (base) ===== */
  {
    const lower = [
      rbox(0.195, 0.046, 0.036, -0.02, A - 0.034, 0, 0.004), // main lower body
      rbox(0.068, 0.068, 0.038, 0.044, A - 0.064, 0, 0.004), // magwell
      rbox(0.072, 0.01, 0.042, 0.044, A - 0.098, 0, 0.003), // flared magwell lip
      rbox(0.032, 0.036, 0.036, -0.105, A - 0.014, 0, 0.004), // buffer tower
      cylX(-0.31, 0.0165, -0.115, 0.0165, A - 0.002, 0, 24), // receiver extension (buffer tube)
      rbox(0.18, 0.012, 0.012, -0.22, A - 0.022, 0, 0.002), // 6-pos rail under buffer tube
    ];
    // Controls: takedown & pivot pins, safety selector, bolt catch, mag release, trigger guard & trigger
    const controls = [
      cylZ(0.004, 0.042, -0.095, A - 0.022, 0, 12), // rear takedown pin
      cylZ(0.004, 0.042, 0.068, A - 0.022, 0, 12), // front pivot pin
      rbox(0.022, 0.008, 0.006, -0.075, A - 0.042, -0.021, 0.002, 0, 0, 0.25), // safety lever (left)
      rbox(0.012, 0.024, 0.005, 0.012, A - 0.026, -0.021, 0.0015), // bolt catch paddle (left)
      rbox(0.014, 0.01, 0.005, 0.03, A - 0.052, 0.021, 0.002), // mag catch button (right)
      rbox(0.058, 0.005, 0.014, -0.02, A - 0.088, 0, 0.0015), // trigger guard floor
      rbox(0.005, 0.028, 0.008, -0.034, A - 0.068, 0, 0.0015, 0, 0, 0.24), // curved trigger
    ];
    // A2 Pistol grip
    const gs = new THREE.Shape();
    gs.moveTo(0, 0);
    gs.lineTo(0.046, 0);
    gs.lineTo(0.022, -0.105);
    gs.lineTo(-0.016, -0.108);
    gs.lineTo(-0.026, -0.088);
    gs.lineTo(0, 0);
    const grip = new THREE.ExtrudeGeometry(gs, {
      depth: 0.026,
      bevelEnabled: true,
      bevelSize: 0.005,
      bevelThickness: 0.005,
      bevelSegments: 3,
    });
    grip.translate(-0.095, A - 0.056, -0.013);

    // M4 Collapsible buttstock
    const stock = profile(
      [
        [-0.17, 0.022],
        [-0.34, 0.025],
        [-0.36, 0.02],
        [-0.36, -0.105],
        [-0.325, -0.105],
        [-0.255, -0.042],
        [-0.17, -0.032],
      ],
      0.032,
      0.006
    );
    const stockLatch = rbox(0.075, 0.018, 0.02, -0.26, A - 0.044, 0, 0.004);
    const buttpad = rbox(0.014, 0.125, 0.044, -0.37, A - 0.042, 0, 0.005);

    root.add(
      makePart("part_lower", [-0.05, A - 0.04, 0], [
        mesh(merge(lower), M.black),
        mesh(merge(controls), M.wear),
        mesh(merge([grip, stock, stockLatch]), M.poly),
        mesh(buttpad, M.rubber),
      ])
    );
  }

  /* ===== 30-ROUND STANAG MAGAZINE ===== */
  {
    const mag = [
      rbox(0.06, 0.09, 0.024, 0.044, A - 0.122, 0, 0.003),
      rbox(0.06, 0.088, 0.024, 0.053, A - 0.194, 0, 0.003, 0, 0, 0.16),
      rbox(0.064, 0.008, 0.028, 0.06, A - 0.236, 0, 0.002, 0, 0, 0.16), // floorplate
    ];
    root.add(makePart("part_mag", [0.045, A - 0.15, 0], [mesh(merge(mag), M.park)]));
  }

  /* ===== UPPER RECEIVER + QUAD RAIL + 14.5" BARREL ===== */
  {
    const upper = [
      rbox(0.196, 0.044, 0.036, -0.018, A + 0.012, 0, 0.005), // upper receiver body
      rbox(0.018, 0.022, 0.016, -0.025, A + 0.004, 0.022, 0.004), // brass deflector
      cylX(-0.08, 0.007, -0.035, 0.007, A + 0.002, 0.022, 14), // forward assist housing
      cylX(0.08, 0.021, 0.105, 0.024, A + 0.004, 0, 22), // delta ring
      // Rear backup iron sight
      rbox(0.028, 0.024, 0.028, -0.085, A + 0.048, 0, 0.003),
    ];
    const topRail = rail(-0.11, 0.078, A + 0.034, 0.021);
    const handguard = [
      rbox(0.185, 0.046, 0.046, 0.198, A + 0.004, 0, 0.006), // KAC quad rail body
      rail(0.11, 0.288, A + 0.028, 0.021),
    ];
    // 14.5" M4 barrel with M203 step cut + birdcage flash hider
    const barrel = [
      cylX(0.08, 0.011, 0.295, 0.01, A + 0.004, 0, 22),
      cylX(0.295, 0.0095, 0.36, 0.0095, A + 0.004, 0, 22),
      cylX(0.36, 0.0078, 0.405, 0.0078, A + 0.004, 0, 20), // M203 notch
      cylX(0.405, 0.0095, 0.465, 0.0095, A + 0.004, 0, 22),
      cylX(0.465, 0.0112, 0.51, 0.0112, A + 0.004, 0, 20), // A2 birdcage flash hider
    ];
    // Iconic A-frame front sight base + bayonet lug
    const fsb = [
      cylX(0.292, 0.014, 0.348, 0.014, A + 0.004, 0, 18),
      rbox(0.012, 0.048, 0.014, 0.304, A + 0.034, 0, 0.002, 0, 0, -0.18),
      rbox(0.012, 0.048, 0.014, 0.336, A + 0.034, 0, 0.002, 0, 0, 0.18),
      rbox(0.032, 0.014, 0.016, 0.32, A + 0.056, 0, 0.002), // sight tower ears
      rbox(0.02, 0.014, 0.012, 0.32, A - 0.015, 0, 0.002), // bayonet lug
    ];
    // Ejection port + muzzle bore + rail vents
    const holes = [
      rbox(0.068, 0.018, 0.004, 0.022, A + 0.006, 0.0182, 0.001),
      new THREE.CircleGeometry(0.0055, 16).rotateY(Math.PI / 2).translate(0.5105, A + 0.004, 0),
    ];
    for (let i = 0; i < 6; i++) {
      holes.push(rbox(0.016, 0.008, 0.003, 0.125 + i * 0.028, A + 0.004, 0.0235, 0.001));
      holes.push(rbox(0.016, 0.008, 0.003, 0.125 + i * 0.028, A + 0.004, -0.0235, 0.001));
    }

    root.add(
      makePart("part_upper", [0.068, A - 0.022, 0], [
        mesh(merge([...upper, topRail]), M.black),
        mesh(merge(handguard), M.park),
        mesh(merge([...barrel, ...fsb]), M.barrel),
        mesh(merge(holes), M.hole),
      ])
    );
  }

  /* ===== CHARGING HANDLE ===== */
  {
    const ch = [
      rbox(0.165, 0.007, 0.014, -0.022, A + 0.024, 0, 0.0015), // shaft
      rbox(0.018, 0.014, 0.056, -0.114, A + 0.022, 0, 0.003), // T-latch handle
    ];
    root.add(makePart("part_ch", [-0.04, A + 0.024, 0], [mesh(merge(ch), M.wear)]));
  }

  /* ===== BOLT CARRIER ===== */
  {
    const carrier = [
      cylX(-0.095, 0.0115, 0.052, 0.0115, A + 0.004, 0, 22), // carrier tube
      rbox(0.052, 0.011, 0.012, 0.012, A + 0.017, 0, 0.002), // carrier gas key
    ];
    root.add(makePart("part_carrier", [-0.02, A + 0.004, 0], [mesh(merge(carrier), M.park)]));
  }

  /* ===== BOLT ASSEMBLY (with locking lugs & extractor) ===== */
  {
    const bolt = [
      cylX(0.025, 0.0075, 0.078, 0.0075, A + 0.004, 0, 18), // bolt tail & body
      cylX(0.068, 0.0105, 0.086, 0.0105, A + 0.004, 0, 14), // locking lugs head
      rbox(0.024, 0.006, 0.007, 0.068, A + 0.008, 0.009, 0.0015), // extractor
    ];
    root.add(makePart("part_bolt", [0.06, A + 0.004, 0], [mesh(merge(bolt), M.steel)]));
  }

  /* ===== BOLT CAM PIN ===== */
  {
    const cam = [
      cylY(0.004, 0.004, 0.02, 0.032, A + 0.008, 0, 12),
      rbox(0.01, 0.005, 0.007, 0.032, A + 0.018, 0, 0.0015), // rectangular head
    ];
    root.add(makePart("part_campin", [0.032, A + 0.01, 0], [mesh(merge(cam), M.brass)]));
  }

  /* ===== FIRING PIN & RETAINING PIN ===== */
  {
    const fp = [
      cylX(-0.088, 0.0022, 0.048, 0.0018, A + 0.004, 0, 10), // firing pin shaft
      cylX(-0.095, 0.0055, -0.088, 0.0055, A + 0.004, 0, 12), // firing pin flange
      cylZ(0.0018, 0.026, -0.065, A + 0.004, 0, 8), // cotter retaining pin
    ];
    root.add(makePart("part_firingpin", [-0.04, A + 0.004, 0], [mesh(merge(fp), M.steel)]));
  }

  /* ===== BUFFER & ACTION SPRING ===== */
  {
    const buf = [
      cylX(-0.195, 0.012, -0.118, 0.012, A - 0.002, 0, 20), // carbine H-buffer
      cylX(-0.118, 0.013, -0.11, 0.013, A - 0.002, 0, 20), // buffer face
    ];
    const spring = coil(-0.3, -0.192, 0.011, 14, 0.0015, A - 0.002);
    root.add(
      makePart("part_buffer", [-0.21, A - 0.002, 0], [
        mesh(merge(buf), M.wear),
        mesh(spring, M.steel),
      ])
    );
  }

  return { root };
}
