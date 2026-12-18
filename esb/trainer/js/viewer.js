/**
 * viewer.js — 3D weapon trainer (lazy-loaded: the only module that imports Three.js).
 *
 * Flow: Inspect (free 360°) → [Clear] → Disassembly (tap the right part) → Disassembled
 *       (parts on the mat, named) → Reassembly (tap from the mat) → [Function Check] → Done.
 *
 * Modes: Study = next part highlighted orange + step checklist + Check/Verify cues;
 *        Test  = no highlight, no checklist hints, errors + time counted.
 *
 * Rendering is ON DEMAND: no continuous loop. A frame is drawn only while the
 * camera moves, a tween runs, or something changed.
 *
 * Data contract (data/modules/*.json):
 *   {
 *     notice?,
 *     parts: { part_x: { name, desc } },
 *     clear?: [{ id, part, tag?, prompt, detail?, check?, anim?, resetParts?, source? }],
 *     disassembly: [{ id, part, prompt, detail?, move:[x,y,z], rotate?:[dx,dy,dz], durationMs?, ref?, source? }],
 *     functionCheck?: [{ id, part, tag?, prompt, detail?, check?, anim?, resetParts?, source? }]
 *   }
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

/** asset "procedural:<name>" → bundled model; anything else is loaded as a GLB. */
const PROCEDURAL = {
  m240b: () => import("../models/m240b_standin.js"),
  m249: () => import("../models/m249.js"),
  m4: () => import("../models/m4.js"),
  m17: () => import("../models/m17.js"),
};

const ORANGE = 0xff8a3d;
const RED = 0xe5484d;
const TAP_SLOP_PX = 5;

const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const asArray = (m) => (Array.isArray(m) ? m : [m]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const fmtTime = (ms) => {
  const t = Math.floor(ms / 100) / 10;
  const m = Math.floor(t / 60);
  return `${m}:${(t - m * 60).toFixed(1).padStart(4, "0")}`;
};

/* ---------------- procedural ground texture ---------------- */

function makeBenchTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(256, 256, 30, 256, 256, 256);
  grad.addColorStop(0, "#1c231f");
  grad.addColorStop(0.6, "#131815");
  grad.addColorStop(1, "#0b0f0d");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------------- validation ---------------- */

function validate(data) {
  const errs = [];
  if (!data || !Array.isArray(data.disassembly) || !data.disassembly.length) {
    throw new Error('Module data needs a non-empty "disassembly" array.');
  }
  const parts = data.parts ?? {};
  const used = new Set();
  data.disassembly.forEach((s, i) => {
    const w = `disassembly[${i}]`;
    if (!s.part) errs.push(`${w}: missing "part".`);
    else if (!parts[s.part]) errs.push(`${w}: part "${s.part}" is not described under "parts".`);
    else if (used.has(s.part)) errs.push(`${w}: part "${s.part}" is used twice.`);
    else used.add(s.part);
    if (!s.prompt) errs.push(`${w}: missing "prompt".`);
    if (!Array.isArray(s.move) || s.move.length !== 3) errs.push(`${w}: "move" must be [x, y, z].`);
    if (s.rotate && (!Array.isArray(s.rotate) || s.rotate.length !== 3)) errs.push(`${w}: "rotate" must be [x, y, z] degrees.`);
  });
  for (const key of ["clear", "functionCheck"]) {
    if (!data[key]) continue;
    if (!Array.isArray(data[key])) {
      errs.push(`"${key}" must be an array.`);
      continue;
    }
    data[key].forEach((s, i) => {
      const w = `${key}[${i}]`;
      if (!s.part) errs.push(`${w}: missing "part".`);
      else if (!parts[s.part]) errs.push(`${w}: part "${s.part}" is not described under "parts".`);
      if (!s.prompt) errs.push(`${w}: missing "prompt".`);
    });
  }
  if (errs.length) throw new Error(errs.join("\n"));
}

/* ---------------- model loading ---------------- */

async function loadModel(asset) {
  if (!asset) throw new Error('Catalog entry needs an "asset" (e.g. "procedural:m240b" or "models/x.glb").');
  if (asset.startsWith("procedural:")) {
    const key = asset.slice("procedural:".length);
    if (!PROCEDURAL[key]) throw new Error(`Unknown procedural model "${key}".`);
    return (await PROCEDURAL[key]()).build().root;
  }
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const gltf = await new GLTFLoader().loadAsync(asset);
  // Normalize shadows & environment reflections for drop-in GLB assets.
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    for (const m of asArray(o.material)) {
      if ("envMapIntensity" in m && m.envMapIntensity === 1) m.envMapIntensity = 1.05;
    }
  });
  return gltf.scene;
}

/** Top-most nodes named part_* (no part ancestor). */
function findPartNodes(root) {
  const found = [];
  const walk = (n, inside) => {
    const isPart = n.name?.startsWith("part_");
    if (isPart && !inside) found.push(n);
    n.children.forEach((c) => walk(c, inside || isPart));
  };
  root.children.forEach((c) => walk(c, false));
  return found;
}

function disposeObject(root) {
  root.traverse((o) => {
    o.geometry?.dispose?.();
    if (o.material) {
      for (const m of asArray(o.material)) {
        for (const k in m) if (m[k]?.isTexture) m[k].dispose();
        m.dispose();
      }
    }
  });
}

/* ================================================================ */

export async function mount(root, { module, data, progress, esc }) {
  validate(data);
  const debug = new URLSearchParams(location.search).get("debug") === "1";
  const clearSteps = data.clear ?? [];
  const steps = data.disassembly;
  const reSteps = [...steps].reverse();
  const checkSteps = data.functionCheck ?? [];
  const hasClear = clearSteps.length > 0;
  const hasCheck = checkSteps.length > 0;

  /* ---------- DOM ---------- */
  root.innerHTML = `
    <div class="stage-wrap">
      <div class="module-head module-head-compact">
        <div class="head-row">
          <h1>${esc(module.title)}</h1>
          <div class="phase-rail" data-rail></div>
        </div>
        ${data.notice ? `<p class="notice">${esc(data.notice)}</p>` : ""}
      </div>
      <div class="stage-hud">
        <div class="hud-prompt" data-prompt hidden></div>
        <div class="hud-stats" data-stats></div>
      </div>
      <div class="stage-grid">
        <div class="stage" data-stage>
          ${debug ? `<div class="debug-badge" data-debug></div>` : ""}
        </div>
        <aside class="parts-dock" data-dock aria-label="Removed parts tray"></aside>
      </div>
      <div class="stage-controls">
        <div class="mode-pills" role="group" aria-label="Mode">
          <button class="btn" type="button" data-mode="study">Study</button>
          <button class="btn" type="button" data-mode="test">Test</button>
        </div>
        <button class="btn btn-primary" type="button" data-act="primary"></button>
        <button class="btn" type="button" data-act="confirm" hidden>Confirm step ✓</button>
        <button class="btn" type="button" data-act="reset">Reset</button>
        <span class="spacer"></span>
        <button class="btn" type="button" data-act="speed" aria-pressed="false" title="Toggle animation speed (1× / 0.5× / 0.25× slow-mo)">1×</button>
        <button class="btn" type="button" data-act="xray" aria-pressed="false" title="Make receiver see-through to view internal parts">X-Ray</button>
        <button class="btn" type="button" data-act="labels" aria-pressed="false">Labels</button>
        <button class="btn" type="button" data-act="low" aria-pressed="false" title="No shadows, 1× pixel ratio">Low</button>
        <button class="btn" type="button" data-act="view">Reset view</button>
        <button class="btn" type="button" data-act="zoomout" aria-label="Zoom out">−</button>
        <button class="btn" type="button" data-act="zoomin" aria-label="Zoom in">+</button>
      </div>
      <div class="part-panel" data-panel></div>
    </div>`;

  const stage = root.querySelector("[data-stage]");
  const dockEl = root.querySelector("[data-dock]");
  const railEl = root.querySelector("[data-rail]");
  const promptEl = root.querySelector("[data-prompt]");
  const statsEl = root.querySelector("[data-stats]");
  const panelEl = root.querySelector("[data-panel]");
  const primaryBtn = root.querySelector('[data-act="primary"]');
  const confirmBtn = root.querySelector('[data-act="confirm"]');
  const debugEl = root.querySelector("[data-debug]");

  /* ---------- three.js setup ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.style.touchAction = "none";
  stage.prepend(canvas);

  const labelRenderer = new CSS2DRenderer();
  Object.assign(labelRenderer.domElement.style, { position: "absolute", inset: "0", pointerEvents: "none" });
  stage.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1.6, 0.05, 60);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  // Armory studio lighting: warm key + cool rim + soft front-low fill + hemisphere bounce
  const hemi = new THREE.HemisphereLight(0xdbe5de, 0x1a221d, 0.45);
  const sun = new THREE.DirectionalLight(0xfff6e8, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.003;

  const rim = new THREE.DirectionalLight(0x90b8ff, 1.35);
  const rimTarget = new THREE.Object3D();
  rim.target = rimTarget;

  const fill = new THREE.DirectionalLight(0xcdd8d1, 0.55);
  const fillTarget = new THREE.Object3D();
  fill.target = fillTarget;

  scene.add(hemi, sun, sun.target, rim, rimTarget, fill, fillTarget);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;

  /* ---------- on-demand render loop ---------- */
  const tweens = new Set();
  let raf = 0;
  let disposed = false;
  const fpsWindow = [];
  let lastFrame = 0;

  function requestRender() {
    if (!raf && !disposed) raf = requestAnimationFrame(frame);
  }

  function frame() {
    raf = 0;
    if (disposed) return;
    const now = performance.now();

    for (const t of [...tweens]) {
      const k = Math.min(1, (now - t.start) / t.ms);
      t.update(ease(k));
      if (k >= 1) {
        tweens.delete(t);
        t.resolve();
      }
    }
    controls.update();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);

    if (now - lastFrame > 250) fpsWindow.length = 0;
    fpsWindow.push(now);
    if (fpsWindow.length > 30) fpsWindow.shift();
    lastFrame = now;
    if (debugEl) {
      const fps = fpsWindow.length > 1 ? ((fpsWindow.length - 1) * 1000) / (now - fpsWindow[0]) : 0;
      const i = renderer.info;
      debugEl.textContent = `${fps.toFixed(0)} fps · geo ${i.memory.geometries} · tex ${i.memory.textures} · calls ${i.render.calls}`;
    }
    if (tweens.size) requestRender();
  }

  controls.addEventListener("change", requestRender);
  controls.addEventListener("end", requestRender);

  const animate = (ms, update) =>
    new Promise((resolve) => {
      tweens.add({ start: performance.now(), ms: Math.max(1, ms), update, resolve });
      requestRender();
    });

  /* ---------- model + parts ---------- */
  const model = await loadModel(module.asset);
  scene.add(model);
  model.updateMatrixWorld(true);

  const parts = new Map();
  for (const node of findPartNodes(model)) {
    const info = data.parts[node.name];
    parts.set(node.name, {
      id: node.name,
      obj: node,
      name: info?.name ?? node.name,
      desc: info?.desc ?? "",
      rest: { pos: node.position.clone(), rot: new THREE.Vector3(node.rotation.x, node.rotation.y, node.rotation.z) },
      tray: { pos: node.position.clone() },
      restBox: new THREE.Box3().setFromObject(node),
      state: "installed", // installed | tray
      tint: { base: null, flash: null },
      xray: false,
      label: null,
      thumb: "",
    });
  }
  const allRefs = [...Object.keys(data.parts), ...steps.map((s) => s.part), ...clearSteps.map((s) => s.part), ...checkSteps.map((s) => s.part)];
  const missing = allRefs.filter((id) => !parts.has(id));
  if (missing.length) {
    disposeObject(model);
    renderer.dispose();
    throw new Error(`The model has no node named: ${[...new Set(missing)].join(", ")}`);
  }

  const pickMeshes = [];
  for (const p of parts.values()) {
    p.obj.traverse((o) => {
      if (o.isMesh) {
        o.userData.partId = p.id;
        pickMeshes.push(o);
      }
    });
  }

  /* ---------- ground + framing (no bulky 3D table; removed parts go to virtual side dock) ---------- */
  const fullBox = new THREE.Box3().setFromObject(model);
  const sphere = fullBox.getBoundingSphere(new THREE.Sphere());

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(sphere.radius * 4.5, 64),
    new THREE.MeshStandardMaterial({ map: makeBenchTexture(), roughness: 0.92, metalness: 0.04, envMapIntensity: 0.35 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(sphere.center.x, fullBox.min.y - 0.001, sphere.center.z);
  ground.receiveShadow = true;
  scene.add(ground);

  sun.position.copy(sphere.center).add(new THREE.Vector3(0.95, 2.3, 1.35).multiplyScalar(sphere.radius));
  sun.target.position.copy(sphere.center);
  rim.position.copy(sphere.center).add(new THREE.Vector3(-1.3, 1.5, -1.6).multiplyScalar(sphere.radius));
  rimTarget.position.copy(sphere.center);
  fill.position.copy(sphere.center).add(new THREE.Vector3(0.4, 0.35, 1.9).multiplyScalar(sphere.radius));
  fillTarget.position.copy(sphere.center);

  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -sphere.radius * 1.6;
  sc.right = sc.top = sphere.radius * 1.6;
  sc.near = 0.1;
  sc.far = sphere.radius * 8;
  sc.updateProjectionMatrix();

  const BG = 0x0b0f0d;
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 1, 10);

  const HOME_DIR = new THREE.Vector3(0.32, 0.48, 0.92).normalize();
  const homeGun = { pos: new THREE.Vector3(), target: fullBox.getCenter(new THREE.Vector3()), dir: HOME_DIR };
  const curHome = () => homeGun;

  const cornersOf = (b) => {
    const out = [];
    for (const x of [b.min.x, b.max.x])
      for (const y of [b.min.y, b.max.y])
        for (const z of [b.min.z, b.max.z]) out.push(new THREE.Vector3(x, y, z));
    return out;
  };

  function fitDistance(box, h, margin) {
    const corners = cornersOf(box);
    const fits = (d) => {
      camera.position.copy(h.target).addScaledVector(h.dir, d);
      camera.lookAt(h.target);
      camera.updateMatrixWorld(true);
      camera.updateProjectionMatrix();
      return corners.every((c) => {
        const v = c.clone().project(camera);
        return Math.abs(v.x) <= margin && Math.abs(v.y) <= margin && v.z < 1;
      });
    };
    let lo = 0.2;
    let hi = sphere.radius * 8;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) hi = mid;
      else lo = mid;
    }
    h.pos.copy(h.target).addScaledVector(h.dir, hi);
    return hi;
  }

  function frameHome() {
    const hi = fitDistance(fullBox, homeGun, 0.88);
    controls.minDistance = 0.22;
    controls.maxDistance = hi * 2.4;
    scene.fog.near = hi * 1.1;
    scene.fog.far = hi * 2.8;
    resetView();
  }

  function resetView() {
    const h = curHome();
    camera.position.copy(h.pos);
    controls.target.copy(h.target);
    controls.update();
    requestRender();
  }

  function flyTo(h) {
    const p0 = camera.position.clone();
    const t0 = controls.target.clone();
    return animate(650, (k) => {
      camera.position.lerpVectors(p0, h.pos, k);
      controls.target.lerpVectors(t0, h.target, k);
      controls.update();
    });
  }

  function zoomBy(f) {
    const off = camera.position.clone().sub(controls.target);
    off.setLength(THREE.MathUtils.clamp(off.length() * f, controls.minDistance, controls.maxDistance));
    camera.position.copy(controls.target).add(off);
    controls.update();
    requestRender();
  }

  function orbitBy(dTheta, dPhi) {
    const off = camera.position.clone().sub(controls.target);
    const s = new THREE.Spherical().setFromVector3(off);
    s.theta += dTheta;
    s.phi = THREE.MathUtils.clamp(s.phi + dPhi, 0.15, controls.maxPolarAngle);
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s));
    camera.lookAt(controls.target);
    controls.update();
    requestRender();
  }

  /* ---------- 3D part thumbnails (rendered once from the loaded model for the side dock) ---------- */
  function capturePartThumbnails() {
    const W = 200;
    const H = 112;
    const snap = document.createElement("canvas");
    snap.width = W;
    snap.height = H;
    const ctx = snap.getContext("2d");
    if (!ctx) return;

    const prevBg = scene.background;
    const prevFog = scene.fog;
    const prevShadow = renderer.shadowMap.enabled;
    const prevHemi = hemi.intensity;
    const prevFill = fill.intensity;

    const hiddenScenery = [];
    model.children.forEach((c) => {
      if (!c.name?.startsWith("part_") && c.visible) {
        c.visible = false;
        hiddenScenery.push(c);
      }
    });
    ground.visible = false;
    for (const p of parts.values()) p.obj.visible = false;

    scene.fog = null;
    scene.background = new THREE.Color(0x131a16);
    renderer.shadowMap.enabled = false;
    hemi.intensity = 0.85;
    fill.intensity = 0.95;
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);

    const tCam = new THREE.PerspectiveCamera(32, W / H, 0.01, 20);
    const dir = new THREE.Vector3(0.32, 0.36, 0.92).normalize();

    for (const p of parts.values()) {
      p.obj.visible = true;
      const center = p.restBox.getCenter(new THREE.Vector3());
      const corners = cornersOf(p.restBox);
      let lo = 0.04;
      let hi = Math.max(2.0, sphere.radius * 4);
      for (let i = 0; i < 20; i++) {
        const mid = (lo + hi) / 2;
        tCam.position.copy(center).addScaledVector(dir, mid);
        tCam.lookAt(center);
        tCam.updateMatrixWorld(true);
        tCam.updateProjectionMatrix();
        const fits = corners.every((c) => {
          const v = c.clone().project(tCam);
          return Math.abs(v.x) <= 0.86 && Math.abs(v.y) <= 0.84 && v.z < 1;
        });
        if (fits) hi = mid;
        else lo = mid;
      }
      tCam.position.copy(center).addScaledVector(dir, hi);
      tCam.lookAt(center);
      renderer.render(scene, tCam);
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(canvas, 0, 0, W, H);
      p.thumb = snap.toDataURL("image/png");
      p.obj.visible = false;
    }

    for (const p of parts.values()) p.obj.visible = true;
    for (const c of hiddenScenery) c.visible = true;
    ground.visible = true;
    scene.background = prevBg;
    scene.fog = prevFog;
    renderer.shadowMap.enabled = prevShadow;
    hemi.intensity = prevHemi;
    fill.intensity = prevFill;
    renderer.setPixelRatio(S.low ? 1 : Math.min(window.devicePixelRatio, 2));
  }

  /* ---------- labels ---------- */
  for (const p of parts.values()) {
    const el = document.createElement("div");
    el.className = "part-label";
    el.textContent = p.name;
    const label = new CSS2DObject(el);
    label.center.set(0.5, 1.5);
    label.position.copy(p.restBox.getCenter(new THREE.Vector3()).sub(p.rest.pos));
    p.obj.add(label);
    p.label = label;
  }

  /* ---------- visual state (tint + x-ray cutaway: clone → style → restore → dispose) ---------- */
  const cloneMat = (m) => (Array.isArray(m) ? m.map((x) => x.clone()) : m.clone());
  const disposeMat = (m) => asArray(m).forEach((x) => x.dispose());

  function applyTint(p) {
    const color = p.tint.flash ?? p.tint.base;
    const isXray = Boolean(p.xray) && color == null;
    p.obj.traverse((o) => {
      if (!o.isMesh) return;
      if (color == null && !isXray) {
        if (o.userData.origMat) {
          disposeMat(o.material);
          o.material = o.userData.origMat;
          delete o.userData.origMat;
        }
        o.renderOrder = 0;
        return;
      }
      if (!o.userData.origMat) {
        o.userData.origMat = o.material;
        o.material = cloneMat(o.material);
      }
      o.renderOrder = isXray ? 2 : 0;
      for (const m of asArray(o.material)) {
        if (m.emissive) {
          m.emissive.setHex(color ?? 0x000000);
          m.emissiveIntensity = color != null ? 0.72 : 0;
        }
        m.transparent = isXray;
        m.opacity = isXray ? 0.16 : 1;
        m.depthWrite = !isXray;
        m.needsUpdate = true;
      }
    });
    requestRender();
  }

  function syncXray() {
    const st = currentStep();
    const autoSet = new Set(st?.xray ?? []);
    const manualSet = S.xrayOn
      ? new Set(["part_receiver", "part_cover", "part_feedtray", "part_upper", "part_lower", "part_slide"])
      : new Set();
    for (const p of parts.values()) {
      const want = p.state === "installed" && (autoSet.has(p.id) || manualSet.has(p.id)) && st?.part !== p.id;
      if (p.xray !== want) {
        p.xray = want;
        applyTint(p);
      }
    }
  }

  const setBase = (p, color) => {
    p.tint.base = color;
    applyTint(p);
  };

  const flashTimers = new Set();
  function flashWrong(p) {
    p.tint.flash = RED;
    applyTint(p);
    const id = setTimeout(() => {
      p.tint.flash = null;
      applyTint(p);
      flashTimers.delete(id);
    }, 380);
    flashTimers.add(id);
  }

  /* ---------- state ---------- */
  const S = {
    // inspect | clear | cleared | disassembly | disassembled | reassembly | reassembled | functionCheck | done
    phase: "inspect",
    mode: "study",
    step: 0,
    busy: false,
    selected: null,
    wrongDock: null,
    speed: 1, // 1 | 0.5 | 0.25 (slow motion)
    xrayOn: false,
    labelsOn: false,
    low: false,
    err: { clear: 0, dis: 0, re: 0, check: 0 },
    ms: { clear: null, dis: null, re: null, check: null },
    t0: 0,
  };

  const guided = () => ["clear", "disassembly", "reassembly", "functionCheck"].includes(S.phase);
  const phaseSteps = (ph = S.phase) => {
    if (ph === "clear") return clearSteps;
    if (ph === "disassembly") return steps;
    if (ph === "reassembly") return reSteps;
    if (ph === "functionCheck") return checkSteps;
    return [];
  };
  const currentStep = () => (guided() ? phaseSteps()[S.step] ?? null : null);

  const scaledMs = (ms) => Math.max(1, Math.round(ms / S.speed));

  /* ---------- part animation ---------- */
  function animatePart(p, toPos, toRot, ms, arc = 0) {
    const fromPos = p.obj.position.clone();
    const fromRot = new THREE.Vector3(p.obj.rotation.x, p.obj.rotation.y, p.obj.rotation.z);
    return animate(scaledMs(ms), (k) => {
      p.obj.position.lerpVectors(fromPos, toPos, k);
      if (arc) p.obj.position.y += Math.sin(Math.PI * k) * arc;
      p.obj.rotation.set(
        fromRot.x + (toRot.x - fromRot.x) * k,
        fromRot.y + (toRot.y - fromRot.y) * k,
        fromRot.z + (toRot.z - fromRot.z) * k
      );
    });
  }

  function poseFrom(p, move = [0, 0, 0], rotate = [0, 0, 0]) {
    const pos = p.rest.pos.clone().add(new THREE.Vector3(...move));
    const rot = new THREE.Vector3(
      p.rest.rot.x + THREE.MathUtils.degToRad(rotate[0]),
      p.rest.rot.y + THREE.MathUtils.degToRad(rotate[1]),
      p.rest.rot.z + THREE.MathUtils.degToRad(rotate[2])
    );
    return { pos, rot };
  }

  function waypointsOf(st) {
    if (Array.isArray(st.path) && st.path.length) return st.path;
    return [st.move];
  }

  async function animateOut(p, st) {
    const pts = waypointsOf(st);
    const totalMs = st.durationMs ?? 550;
    const segMs = totalMs / pts.length;
    for (let i = 0; i < pts.length; i++) {
      const rot = i === pts.length - 1 ? st.rotate : [0, 0, 0];
      const pose = poseFrom(p, pts[i], rot);
      await animatePart(p, pose.pos, pose.rot, segMs);
      if (disposed) return;
    }
    const hold = st.holdMs ?? 280;
    if (hold > 0) await wait(scaledMs(hold));
    if (disposed) return;
    p.obj.visible = false;
  }

  async function animateIn(p, st) {
    const pts = [...waypointsOf(st)].reverse();
    const totalMs = st.durationMs ?? 550;
    const segMs = totalMs / pts.length;
    const start = poseFrom(p, pts[0], st.rotate);
    p.obj.position.copy(start.pos);
    p.obj.rotation.set(start.rot.x, start.rot.y, start.rot.z);
    p.obj.visible = true;
    requestRender();
    const hold = st.holdMs ? Math.round(st.holdMs * 0.6) : 180;
    if (hold > 0) await wait(scaledMs(hold));
    if (disposed) return;
    for (let i = 1; i < pts.length; i++) {
      const pose = poseFrom(p, pts[i], [0, 0, 0]);
      await animatePart(p, pose.pos, pose.rot, segMs);
      if (disposed) return;
    }
    await animatePart(p, p.rest.pos, p.rest.rot, segMs);
  }

  /** Micro-animations for Clear and Function Check steps (bolt pull, cover hinge, feed tray lift, etc.). */
  async function animateAction(p, st) {
    if (st.resetParts?.length) {
      await Promise.all(
        st.resetParts.map((id) => {
          const rp = parts.get(id);
          return rp ? animatePart(rp, rp.rest.pos, rp.rest.rot, 360) : Promise.resolve();
        })
      );
    }
    if (!st.anim) return;
    const ms = st.anim.durationMs ?? 380;
    const target = poseFrom(p, st.anim.move ?? [0, 0, 0], st.anim.rotate ?? [0, 0, 0]);
    await animatePart(p, target.pos, target.rot, ms);
    if (!st.anim.hold) {
      await wait(scaledMs(st.anim.pauseMs ?? 240));
      if (disposed) return;
      await animatePart(p, p.rest.pos, p.rest.rot, ms);
    }
  }

  async function resetPartPoses() {
    const moved = [...parts.values()].filter(
      (p) =>
        p.state === "installed" &&
        (p.obj.position.distanceToSquared(p.rest.pos) > 1e-6 ||
          Math.abs(p.obj.rotation.x - p.rest.rot.x) + Math.abs(p.obj.rotation.y - p.rest.rot.y) + Math.abs(p.obj.rotation.z - p.rest.rot.z) > 1e-4)
    );
    await Promise.all(moved.map((p) => animatePart(p, p.rest.pos, p.rest.rot, 300)));
  }

  /* ---------- flow ---------- */
  function clearTints() {
    for (const p of parts.values()) {
      p.tint.base = null;
      p.tint.flash = null;
      p.xray = false;
      applyTint(p);
    }
  }

  function resetAll() {
    if (S.busy) return;
    tweens.clear();
    for (const p of parts.values()) {
      p.obj.position.copy(p.rest.pos);
      p.obj.rotation.set(p.rest.rot.x, p.rest.rot.y, p.rest.rot.z);
      p.obj.visible = true;
      p.state = "installed";
    }
    clearTints();
    Object.assign(S, {
      phase: "inspect",
      step: 0,
      selected: null,
      err: { clear: 0, dis: 0, re: 0, check: 0 },
      ms: { clear: null, dis: null, re: null, check: null },
      t0: 0,
    });
    flyTo(homeGun);
    refresh();
  }

  function enterStep() {
    clearTints();
    const st = currentStep();
    if (st && S.mode === "study" && S.phase !== "reassembly") setBase(parts.get(st.part), ORANGE);
    refresh();
  }

  function startPhase(phase) {
    clearTints();
    S.selected = null;
    S.phase = phase;
    S.step = 0;
    S.t0 = performance.now();
    if (phase === "clear") S.err.clear = 0;
    else if (phase === "disassembly") S.err.dis = 0;
    else if (phase === "reassembly") S.err.re = 0;
    else if (phase === "functionCheck") S.err.check = 0;
    flyTo(homeGun);
    enterStep();
  }

  async function completeStep() {
    S.busy = true;
    refresh();
    const st = currentStep();
    const p = parts.get(st.part);
    setBase(p, null);

    if (S.phase === "disassembly") {
      await animateOut(p, st);
      p.state = "tray";
    } else if (S.phase === "reassembly") {
      await animateIn(p, st);
      p.state = "installed";
    } else {
      await animateAction(p, st);
    }
    if (disposed) return;

    S.step++;
    S.busy = false;
    const list = phaseSteps();
    if (S.step < list.length) return enterStep();

    const elapsed = performance.now() - S.t0;
    if (S.phase === "clear") {
      await resetPartPoses();
      S.ms.clear = elapsed;
      S.phase = "cleared";
    } else if (S.phase === "disassembly") {
      S.ms.dis = elapsed;
      S.phase = "disassembled";
    } else if (S.phase === "reassembly") {
      S.ms.re = elapsed;
      if (hasCheck) {
        S.phase = "reassembled";
        flyTo(homeGun);
      } else {
        S.phase = "done";
        await recordResult();
      }
    } else if (S.phase === "functionCheck") {
      await resetPartPoses();
      S.ms.check = elapsed;
      S.phase = "done";
      await recordResult();
    }
    clearTints();
    refresh();
  }

  async function recordResult() {
    const attempt = {
      mode: S.mode,
      clearMs: S.ms.clear != null ? Math.round(S.ms.clear) : 0,
      disMs: Math.round(S.ms.dis ?? 0),
      reMs: Math.round(S.ms.re ?? 0),
      checkMs: S.ms.check != null ? Math.round(S.ms.check) : 0,
      clearErrors: S.err.clear,
      disErrors: S.err.dis,
      reErrors: S.err.re,
      checkErrors: S.err.check,
    };
    await progress.recordAttempt(module.id, attempt);
    if (S.mode !== "test") return;
    const total = attempt.clearMs + attempt.disMs + attempt.reMs + attempt.checkMs;
    const errs = attempt.clearErrors + attempt.disErrors + attempt.reErrors + attempt.checkErrors;
    const rec = await progress.getModule(module.id);
    if (rec?.bestMs == null || errs < rec.bestErrors || (errs === rec.bestErrors && total < rec.bestMs)) {
      await progress.updateModule(module.id, { bestMs: total, bestErrors: errs, best: `${fmtTime(total)} · ${errs} err` });
    }
  }

  /* ---------- input ---------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function pickPart(ev) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    scene.updateMatrixWorld(true);
    const visibleMeshes = pickMeshes.filter((m) => {
      const p = parts.get(m.userData.partId);
      return p?.obj.visible && !p.xray;
    });
    const hit = ray.intersectObjects(visibleMeshes, false)[0];
    return hit ? parts.get(hit.object.userData.partId) : null;
  }

  function handleTap(p) {
    if (S.busy) return;
    if (guided()) {
      if (!p) return;
      const target = parts.get(currentStep().part);
      if (p === target) return completeStep();
      if (S.phase === "clear") S.err.clear++;
      else if (S.phase === "disassembly") S.err.dis++;
      else if (S.phase === "reassembly") S.err.re++;
      else if (S.phase === "functionCheck") S.err.check++;
      flashWrong(p);
      return refresh();
    }
    // free inspection
    if (S.selected) setBase(S.selected, null);
    S.selected = p && p !== S.selected ? p : null;
    if (S.selected) setBase(S.selected, ORANGE);
    refresh();
  }

  const ptr = { active: new Set(), x: 0, y: 0, moved: 0, multi: false };
  const onDown = (e) => {
    ptr.active.add(e.pointerId);
    if (ptr.active.size > 1) ptr.multi = true;
    else Object.assign(ptr, { x: e.clientX, y: e.clientY, moved: 0, multi: false });
  };
  const onMove = (e) => {
    if (ptr.active.size === 1 && ptr.active.has(e.pointerId)) {
      ptr.moved = Math.max(ptr.moved, Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y));
    }
  };
  const endPointer = (e, canTap) => {
    if (!ptr.active.delete(e.pointerId)) return;
    if (ptr.active.size) return;
    const isTap = canTap && !ptr.multi && ptr.moved < TAP_SLOP_PX;
    ptr.multi = false;
    if (isTap) handleTap(pickPart(e));
  };
  const onUp = (e) => endPointer(e, true);
  const onCancel = (e) => endPointer(e, false);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);

  const onKey = (e) => {
    if (e.target.closest?.("input, textarea, select")) return;
    const k = e.key;
    if (k === "ArrowLeft") orbitBy(-0.12, 0);
    else if (k === "ArrowRight") orbitBy(0.12, 0);
    else if (k === "ArrowUp") orbitBy(0, -0.1);
    else if (k === "ArrowDown") orbitBy(0, 0.1);
    else if (k === "+" || k === "=") zoomBy(0.88);
    else if (k === "-" || k === "_") zoomBy(1.14);
    else if (k === "r" || k === "R") resetView();
    else return;
    e.preventDefault();
  };
  document.addEventListener("keydown", onKey);

  /* ---------- UI ---------- */
  function labelsVisible() {
    if (S.phase === "disassembled") return true;
    if (guided() && S.mode === "test") return false;
    return S.labelsOn;
  }

  function renderRail() {
    const stages = [
      ...(hasClear ? [{ key: "clear", label: "1. Clear", done: S.ms.clear != null, active: S.phase === "clear" || S.phase === "cleared" }] : []),
      {
        key: "disassembly",
        label: `${hasClear ? "2" : "1"}. Disassemble`,
        done: S.ms.dis != null,
        active: S.phase === "disassembly" || S.phase === "disassembled",
      },
      {
        key: "reassembly",
        label: `${hasClear ? "3" : "2"}. Reassemble`,
        done: S.ms.re != null,
        active: S.phase === "reassembly" || S.phase === "reassembled",
      },
      ...(hasCheck
        ? [{ key: "functionCheck", label: `${hasClear ? "4" : "3"}. Function Check`, done: S.ms.check != null, active: S.phase === "functionCheck" || S.phase === "done" }]
        : []),
    ];
    railEl.innerHTML = stages
      .map(
        (s) =>
          `<span class="phase-pill${s.active ? " active" : ""}${s.done ? " done" : ""}">${s.done ? "✓ " : ""}${esc(s.label)}</span>`
      )
      .join("");
  }

  function phaseTitle(ph) {
    if (ph === "clear") return "CLEAR & SAFETY CHECK";
    if (ph === "disassembly") return "DISASSEMBLY";
    if (ph === "reassembly") return "REASSEMBLY";
    if (ph === "functionCheck") return "FUNCTION CHECK";
    return "";
  }

  function renderDock() {
    const removed = steps.map((s, i) => ({ idx: i + 1, p: parts.get(s.part) })).filter(({ p }) => p.state === "tray");
    const st = currentStep();
    const targetId = S.phase === "reassembly" && st ? st.part : null;
    const header = `<div class="dock-head"><span>Parts tray</span><span class="dock-count">${removed.length}/${steps.length}</span></div>`;
    if (!removed.length) {
      dockEl.innerHTML = `${header}<div class="dock-empty">Removed groups appear here in order.</div>`;
      return;
    }
    dockEl.innerHTML = `${header}<div class="dock-list">${removed
      .map(({ idx, p }) => {
        const isNext = S.mode === "study" && targetId === p.id;
        const isSel = !guided() && S.selected === p;
        const isWrong = S.wrongDock === p.id;
        return `<button type="button" class="dock-item${isNext ? " is-next" : ""}${isSel ? " is-sel" : ""}${isWrong ? " is-wrong" : ""}" data-dock-part="${esc(p.id)}">
          <span class="dock-thumb-wrap">
            ${p.thumb ? `<img class="dock-thumb" src="${p.thumb}" alt="" />` : ""}
            <span class="dock-idx">${idx}</span>
          </span>
          <span class="dock-name">${esc(p.name)}</span>
        </button>`;
      })
      .join("")}</div>`;
  }

  function refresh() {
    const vis = labelsVisible();
    for (const p of parts.values()) p.label.visible = p.obj.visible && (vis || (!guided() && p === S.selected));

    syncXray();
    renderRail();
    renderDock();

    // prompt (HUD)
    const st = currentStep();
    const list = phaseSteps();
    const total = list.length;
    if (st) {
      const promptText = S.phase === "reassembly" ? st.prompt.replace(/^Remove/i, "Install") : st.prompt;
      const showHint = S.mode === "study";
      promptEl.hidden = false;
      promptEl.classList.toggle("is-safety", S.phase === "clear" || S.phase === "functionCheck");
      promptEl.innerHTML = `<span class="step-n">${phaseTitle(S.phase)} · STEP ${S.step + 1}/${total}${st.tag ? ` · ${esc(st.tag)}` : ""}</span>
        <strong>${esc(promptText)}</strong>
        ${showHint && st.detail ? `<span class="step-detail">${esc(st.detail)}</span>` : ""}
        ${showHint && st.check ? `<span class="step-check"><b>Check:</b> ${esc(st.check)}</span>` : ""}`;
    } else {
      promptEl.hidden = true;
    }

    // stats (HUD)
    const errs = S.err.clear + S.err.dis + S.err.re + S.err.check;
    statsEl.innerHTML = `<b>${S.mode.toUpperCase()}</b>${S.mode === "test" || errs ? ` · errors <b>${errs}</b>` : ""}${guided() ? ` · <b data-clock>0:00.0</b>` : ""}`;

    // controls
    root.querySelectorAll("[data-mode]").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === S.mode);
      b.disabled = guided() || S.busy;
    });
    const labels = {
      inspect: hasClear ? "Start Clear" : "Start disassembly",
      clear: "Clearing…",
      cleared: "Start disassembly",
      disassembly: "Disassembling…",
      disassembled: "Start reassembly",
      reassembly: "Reassembling…",
      reassembled: "Start function check",
      functionCheck: "Checking…",
      done: "Run again",
    };
    primaryBtn.textContent = labels[S.phase];
    primaryBtn.disabled = guided() || S.busy;

    // In Study mode during Clear / Function Check, also offer a "Confirm step ✓" button alongside 3D tap.
    const canConfirm = guided() && S.mode === "study" && (S.phase === "clear" || S.phase === "functionCheck");
    confirmBtn.hidden = !canConfirm;
    confirmBtn.disabled = S.busy;

    root.querySelector('[data-act="reset"]').disabled = S.busy;
    const speedBtn = root.querySelector('[data-act="speed"]');
    speedBtn.textContent = S.speed === 1 ? "1×" : `Slow ${S.speed}×`;
    speedBtn.setAttribute("aria-pressed", String(S.speed < 1));
    root.querySelector('[data-act="xray"]').setAttribute("aria-pressed", String(S.xrayOn));
    root.querySelector('[data-act="labels"]').setAttribute("aria-pressed", String(S.labelsOn));
    root.querySelector('[data-act="low"]').setAttribute("aria-pressed", String(S.low));

    renderPanel(st);
    requestRender();
  }

  function renderChecklist(list) {
    if (!list.length) return "";
    return `<ol class="step-checklist">${list
      .map((item, i) => {
        const cls = i < S.step ? "done" : i === S.step ? "now" : "";
        const txt = S.phase === "reassembly" ? item.prompt.replace(/^Remove/i, "Install") : item.prompt;
        return `<li class="${cls}"><span class="chk-mark">${i < S.step ? "✓" : i === S.step ? "▸" : i + 1}</span><span>${esc(txt)}</span></li>`;
      })
      .join("")}</ol>`;
  }

  function renderPanel(st) {
    if (S.phase === "cleared") {
      panelEl.innerHTML = `<div class="result-banner">Weapon cleared &amp; bolt forward (${fmtTime(S.ms.clear)} · ${S.err.clear} err). Ready to start disassembly.</div>`;
      return;
    }
    if (S.phase === "reassembled") {
      panelEl.innerHTML = `<div class="result-banner">Weapon reassembled (${fmtTime(S.ms.re)} · ${S.err.re} err). Perform the function check to complete.</div>`;
      return;
    }
    if (S.phase === "done" || S.phase === "disassembled") {
      const segs = [];
      if (S.ms.clear != null) segs.push(`Clear <b>${fmtTime(S.ms.clear)}</b> (${S.err.clear} err)`);
      if (S.ms.dis != null) segs.push(`Disassembly <b>${fmtTime(S.ms.dis)}</b> (${S.err.dis} err)`);
      if (S.ms.re != null) segs.push(`Reassembly <b>${fmtTime(S.ms.re)}</b> (${S.err.re} err)`);
      if (S.ms.check != null) segs.push(`Check <b>${fmtTime(S.ms.check)}</b> (${S.err.check} err)`);
      panelEl.innerHTML = `<div class="result-banner">${S.phase === "done" ? "Complete. " : "All groups are on the mat. "}${segs.join(" · ")}${
        S.phase === "done" && S.mode === "study" ? `<br><small style="color:var(--muted)">Study runs are logged; switch to Test to record a personal best.</small>` : ""
      }</div>`;
      return;
    }
    if (st) {
      if (S.mode === "test") {
        panelEl.innerHTML = `<p class="muted">Test mode — no highlight, no checklist hints. Tap the correct part on the weapon.</p>`;
        return;
      }
      const p = parts.get(st.part);
      panelEl.innerHTML = `<div class="panel-split">
        <div>
          <h4>${esc(p.name)}</h4>
          ${p.desc ? `<p>${esc(p.desc)}</p>` : ""}
          ${st.source ? `<p><small>Source: ${esc(st.source)}</small></p>` : ""}
          ${st.ref?.url ? `<p><a class="btn" style="display:inline-block;text-decoration:none;margin-top:6px" target="_blank" rel="noopener" href="${esc(st.ref.url)}${st.ref.t ? (st.ref.url.includes("?") ? "&" : "?") + "t=" + st.ref.t : ""}">See it real ↗</a></p>` : ""}
        </div>
        <div class="checklist-box">
          <div class="checklist-title">${phaseTitle(S.phase)} STEPS</div>
          ${renderChecklist(phaseSteps())}
        </div>
      </div>`;
      return;
    }
    if (S.selected) {
      panelEl.innerHTML = `<h4>${esc(S.selected.name)}</h4>${S.selected.desc ? `<p>${esc(S.selected.desc)}</p>` : ""}`;
    } else {
      panelEl.innerHTML = `<p class="muted">Drag to rotate · pinch/scroll to zoom · two fingers to pan · tap a group to identify it, or click <b>${esc(
        hasClear ? "Start Clear" : "Start disassembly"
      )}</b> for the full step-by-step.</p>`;
    }
  }

  const onControls = (e) => {
    const dockBtn = e.target.closest("[data-dock-part]");
    if (dockBtn) {
      if (S.busy) return;
      const p = parts.get(dockBtn.dataset.dockPart);
      if (!p) return;
      if (S.phase === "reassembly") {
        const target = parts.get(currentStep().part);
        if (p === target) return completeStep();
        S.err.re++;
        S.wrongDock = p.id;
        const id = setTimeout(() => {
          if (S.wrongDock === p.id) S.wrongDock = null;
          flashTimers.delete(id);
          refresh();
        }, 380);
        flashTimers.add(id);
        return refresh();
      }
      if (!guided()) {
        if (S.selected) setBase(S.selected, null);
        S.selected = S.selected === p ? null : p;
        refresh();
      }
      return;
    }
    const mode = e.target.closest("[data-mode]");
    if (mode && !mode.disabled) {
      S.mode = mode.dataset.mode;
      return refresh();
    }
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    if (act === "primary") {
      if (S.busy || guided()) return;
      if (S.phase === "cleared") return startPhase("disassembly");
      if (S.phase === "disassembled") return startPhase("reassembly");
      if (S.phase === "reassembled") return startPhase("functionCheck");
      if (S.phase === "done") resetAll();
      return startPhase(hasClear ? "clear" : "disassembly");
    }
    if (act === "confirm") {
      if (S.busy || !guided() || S.mode !== "study") return;
      return completeStep();
    }
    if (act === "reset") resetAll();
    else if (act === "speed") {
      S.speed = S.speed === 1 ? 0.5 : S.speed === 0.5 ? 0.25 : 1;
      refresh();
    } else if (act === "xray") {
      S.xrayOn = !S.xrayOn;
      refresh();
    } else if (act === "labels") {
      S.labelsOn = !S.labelsOn;
      refresh();
    } else if (act === "low") {
      S.low = !S.low;
      renderer.shadowMap.enabled = !S.low;
      sun.castShadow = !S.low;
      renderer.setPixelRatio(S.low ? 1 : Math.min(window.devicePixelRatio, 2));
      scene.traverse((o) => o.material && asArray(o.material).forEach((m) => (m.needsUpdate = true)));
      resize();
      refresh();
    } else if (act === "view") resetView();
    else if (act === "zoomin") zoomBy(0.85);
    else if (act === "zoomout") zoomBy(1.18);
  };
  root.addEventListener("click", onControls);

  const clock = setInterval(() => {
    if (!guided()) return;
    const el = root.querySelector("[data-clock]");
    if (el) el.textContent = fmtTime(performance.now() - S.t0);
  }, 200);

  /* ---------- resize / context loss ---------- */
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  let homed = false;
  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    labelRenderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!homed) {
      homed = true;
      frameHome();
    }
    requestRender();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  const onLost = (e) => {
    e.preventDefault();
    stage.insertAdjacentHTML(
      "beforeend",
      `<div class="error-box" style="position:absolute;inset:auto 12px 12px 12px">The 3D view was interrupted by the browser. <button class="btn" type="button" onclick="location.reload()">Reload</button></div>`
    );
  };
  canvas.addEventListener("webglcontextlost", onLost);

  if (debug) {
    window.__esb = {
      S,
      parts,
      renderer,
      camera,
      scene,
      startPhase,
      tapPart: (id) => handleTap(parts.get(id)),
      pickAt: (x, y) => pickPart({ clientX: x, clientY: y })?.id ?? null,
    };
  }

  capturePartThumbnails();
  resize();
  refresh();

  /* ---------- teardown ---------- */
  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      clearInterval(clock);
      flashTimers.forEach(clearTimeout);
      tweens.clear();
      ro.disconnect();
      document.removeEventListener("keydown", onKey);
      root.removeEventListener("click", onControls);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("webglcontextlost", onLost);
      controls.dispose();
      clearTints();
      disposeObject(scene);
      envTex.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      labelRenderer.domElement.remove();
      if (debug) delete window.__esb;
    },
  };
}
