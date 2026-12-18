/**
 * kit.js — shared procedural-modelling and PBR material helpers for weapon models.
 * Axes: +X = muzzle, +Y = up, +Z = weapon's right side. Metres. `A` = bore axis height.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries as mergeRaw } from "three/addons/utils/BufferGeometryUtils.js";

/** Rounded boxes are non-indexed while cylinders are indexed; merging needs them uniform. */
export const merge = (list) => mergeRaw(list.map((g) => (g.index ? g.toNonIndexed() : g)));

/** Deterministic PRNG so surface grain looks consistent across reloads. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Multi-scale mottled texture for parkerized steel or stippled polymer.
 * Combines coarse oil/mottle variation with fine micro-grain.
 */
function mottleTexture({ size = 256, base = 155, fine = 28, coarse = 26, repeat = 3, seed = 11 }) {
  const rand = mulberry32(seed);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");

  // Coarse mottled layer (blurred smudges like manganese phosphate / CLP oil)
  const low = document.createElement("canvas");
  low.width = low.height = 32;
  const lg = low.getContext("2d");
  const limg = lg.createImageData(32, 32);
  for (let i = 0; i < limg.data.length; i += 4) {
    const v = Math.max(0, Math.min(255, base + (rand() - 0.5) * 2 * coarse));
    limg.data[i] = limg.data[i + 1] = limg.data[i + 2] = v;
    limg.data[i + 3] = 255;
  }
  lg.putImageData(limg, 0, 0);
  g.imageSmoothingEnabled = true;
  g.drawImage(low, 0, 0, size, size);

  // Fine crystalline / stippled micro-grain
  const img = g.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const d = (rand() - 0.5) * 2 * fine;
    const v = Math.max(0, Math.min(255, img.data[i] + d));
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
  }
  g.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}

/** Directional brushed / machined steel texture (subtle horizontal lathe/mill streaks). */
function brushedTexture({ size = 256, base = 165, streak = 34, fine = 12, repeatX = 2, repeatY = 4, seed = 29 }) {
  const rand = mulberry32(seed);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const rowBias = (rand() - 0.5) * 2 * streak;
    let drift = 0;
    for (let x = 0; x < size; x++) {
      drift = drift * 0.88 + (rand() - 0.5) * 10;
      const v = Math.max(0, Math.min(255, base + rowBias + drift + (rand() - 0.5) * 2 * fine));
      const idx = (y * size + x) * 4;
      img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 4;
  return t;
}

/** Subtle ribbed rubber texture for recoil pads / grips. */
function ribbedTexture({ size = 128, repeat = 4 }) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.fillStyle = "#888";
  g.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 8) {
    g.fillStyle = "#d0d0d0";
    g.fillRect(0, y, size, 3);
    g.fillStyle = "#505050";
    g.fillRect(0, y + 3, size, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}

export function kit(A) {
  const parkTex = mottleTexture({ size: 256, base: 155, fine: 24, coarse: 32, repeat: 3, seed: 101 });
  const brushedTex = brushedTexture({ size: 256, base: 165, streak: 30, fine: 10, repeatX: 2, repeatY: 5, seed: 202 });
  const polyTex = mottleTexture({ size: 256, base: 160, fine: 46, coarse: 16, repeat: 6, seed: 303 });
  const ribTex = ribbedTexture({ size: 128, repeat: 4 });

  const metal = (color, rough, met, { tex = parkTex, bump = 0.0014, coat = 0.14, coatRough = 0.55 } = {}) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: rough,
      metalness: met,
      roughnessMap: tex,
      bumpMap: tex,
      bumpScale: bump,
      clearcoat: coat,
      clearcoatRoughness: coatRough,
      envMapIntensity: 1.05,
    });

  const M = {
    // Manganese phosphate / parkerized receiver steel (matte charcoal-olive gunmetal + CLP sheen)
    park: metal(0x3f4745, 0.56, 0.72, { tex: parkTex, bump: 0.0016, coat: 0.12, coatRough: 0.68 }),
    // Black oxide / anodized covers, rails, trigger guard
    black: metal(0x202427, 0.44, 0.78, { tex: brushedTex, bump: 0.001, coat: 0.2, coatRough: 0.48 }),
    // Blued / heat-treated heavy barrel steel
    barrel: metal(0x2d3439, 0.34, 0.86, { tex: brushedTex, bump: 0.0008, coat: 0.24, coatRough: 0.38 }),
    // Machined bright steel (bolt carrier, pins, springs, guide rod)
    steel: metal(0xbfc7cd, 0.24, 0.94, { tex: brushedTex, bump: 0.0006, coat: 0.16, coatRough: 0.25 }),
    // Worn / polished working steel (feed tray, operating rod, buffer)
    wear: metal(0x78828a, 0.33, 0.88, { tex: brushedTex, bump: 0.001, coat: 0.15, coatRough: 0.4 }),
    // Brass / bronze accent (gas regulator / extractor detail)
    brass: metal(0xa88d52, 0.36, 0.85, { tex: brushedTex, bump: 0.0008, coat: 0.15, coatRough: 0.35 }),
    // Military black molded polymer (buttstock, pistol grip, carry handle grip)
    poly: new THREE.MeshPhysicalMaterial({
      color: 0x26292b,
      roughness: 0.78,
      metalness: 0.03,
      roughnessMap: polyTex,
      bumpMap: polyTex,
      bumpScale: 0.0018,
      clearcoat: 0.06,
      clearcoatRoughness: 0.75,
      envMapIntensity: 0.75,
    }),
    // OD green military polymer (M249 forearm)
    od: new THREE.MeshPhysicalMaterial({
      color: 0x3f4e34,
      roughness: 0.76,
      metalness: 0.03,
      roughnessMap: polyTex,
      bumpMap: polyTex,
      bumpScale: 0.0016,
      clearcoat: 0.06,
      clearcoatRoughness: 0.75,
      envMapIntensity: 0.75,
    }),
    // Coyote Tan / FDE polymer (M17 grip module)
    tanPoly: new THREE.MeshPhysicalMaterial({
      color: 0x8f7651,
      roughness: 0.78,
      metalness: 0.03,
      roughnessMap: polyTex,
      bumpMap: polyTex,
      bumpScale: 0.0016,
      clearcoat: 0.05,
      clearcoatRoughness: 0.78,
      envMapIntensity: 0.75,
    }),
    // Coyote Tan PVD coated slide metal (M17 slide)
    tanMetal: metal(0x9b8259, 0.42, 0.76, { tex: brushedTex, bump: 0.0009, coat: 0.22, coatRough: 0.45 }),
    // Ribbed recoil pad / bipod feet rubber
    rubber: new THREE.MeshStandardMaterial({
      color: 0x151617,
      roughness: 0.93,
      metalness: 0.0,
      bumpMap: ribTex,
      bumpScale: 0.0016,
      envMapIntensity: 0.4,
    }),
    // Deep recessed bore / port openings
    hole: new THREE.MeshStandardMaterial({ color: 0x050606, roughness: 0.96, metalness: 0, envMapIntensity: 0.1 }),
    // Safety red ring ("F" fire indicator on crossbolt safety)
    safetyRed: new THREE.MeshStandardMaterial({ color: 0xb82824, roughness: 0.45, metalness: 0.1, envMapIntensity: 0.7 }),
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
  const cylY = (r0, r1, len, x, y, z, seg = 16) => {
    const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1);
    return g.translate(x, y, z);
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
    const g = new THREE.CylinderGeometry(r, r, d.length(), 14);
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
  return { THREE, M, T, rbox, cylX, cylY, cylZ, rail, profile, coil, strut, mesh, makePart, merge };
}
