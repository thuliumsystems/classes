/**
 * drill.js — step-by-step 3D weapon drill (module type "viewer3d").
 *
 * Phases: Clear → Disassemble → Assemble → Functions check. Each step is a camera shot plus a short
 * list of keyframes over a flat state object; the weapon file (models/<weapon>.js) owns the geometry,
 * the state → pose function and the steps. This file owns the player: scene, camera, highlight,
 * x-ray, label, memory test and practice timer.
 *
 * A weapon file exports build(kit) returning:
 *   { title, variants?, BASE, apply(s, v), hud(s, v), phases(v), shell, noTint?, deep?, full, lay,
 *     spread(s), limits: [part1, part2], standard, notes: [html] }
 * A step: { t, d, tip?, hl: [part], lb?, cam: [x, y, w, h, azimuth, elevation], fr: [[secs, {…}]],
 *           x?: true (whole shell see-through) | [part, …], src? }
 */
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { makeKit } from "../models/kit.js";

const WEAPONS = {
  m4: () => import("../models/m4.js"),
  m249: () => import("../models/m249.js"),
  m240b: () => import("../models/m240b.js"),
  m17: () => import("../models/m17.js"),
};

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * t) : a + (b - a) * t);
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const TEMPLATE = `
<div class="drill">
  <div class="drill-stage">
    <canvas tabindex="0"></canvas>
    <div class="drill-msg">Loading the 3D model…</div>
    <div class="drill-label" hidden></div>
    <div class="drill-hud"></div>
    <div class="drill-view">
      <button type="button" data-a="xray" aria-pressed="false">X-ray</button>
      <button type="button" data-a="flip">Other side</button>
      <button type="button" data-a="all">Show all</button>
      <button type="button" data-a="slow" aria-pressed="false">Slow-mo</button>
    </div>
  </div>
  <aside class="drill-side">
    <h1 data-e="title"></h1>
    <div class="drill-phases" data-e="phases"></div>
    <div class="drill-bar" data-e="bar"></div>
    <div class="drill-text" aria-live="polite">
      <div><h2 data-e="step"></h2><p class="drill-count" data-e="count"></p></div>
      <p data-e="detail"></p>
      <p class="drill-tip" data-e="tip"></p>
    </div>
    <button type="button" class="go" data-a="reveal" hidden>Show the step</button>
    <div class="drill-row">
      <button type="button" data-a="prev">Back</button>
      <button type="button" data-a="replay">Replay</button>
      <button type="button" class="go" data-a="next">Next</button>
    </div>
    <div class="drill-row">
      <button type="button" data-a="play" aria-pressed="false">Play all</button>
      <button type="button" data-a="recall" aria-pressed="false">Test memory</button>
    </div>
    <p class="drill-src" data-e="src"></p>
    <div class="drill-row" role="group" aria-label="Variant" data-e="variants" hidden></div>
    <div class="drill-timer">
      <span data-e="clock"></span>
      <button type="button" data-a="tstart">Start</button>
      <button type="button" data-a="treset">Reset</button>
    </div>
    <p class="drill-note" data-e="limit"></p>
    <div data-e="notes"></div>
  </aside>
</div>`;

export async function mount(root, { module, progress, esc }) {
  const load = WEAPONS[module.asset];
  if (!load) throw new Error(`Unknown 3D weapon "${module.asset}" (use ${Object.keys(WEAPONS).join(", ")}).`);
  const { build } = await load();

  root.innerHTML = TEMPLATE;
  document.body.classList.add("drill-on");
  const $ = (s) => root.querySelector(s);
  const E = (n) => $(`[data-e="${n}"]`);
  const A = (n) => $(`[data-a="${n}"]`);
  const stage = $(".drill-stage"), canvas = $("canvas"), label = $(".drill-label"), hudBox = $(".drill-hud");
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const topbar = document.querySelector(".topbar");
  const setTop = () => document.documentElement.style.setProperty("--topbar-h", `${topbar?.offsetHeight ?? 0}px`);
  setTop();

  const cleanup = () => document.body.classList.remove("drill-on");
  let R;
  try {
    R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (e) {
    cleanup();
    throw new Error("This browser could not start WebGL, so the 3D model can't be shown. The 2D order module still works.");
  }

  /* ---------- scene ---------- */
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.25;
  const S = new T.Scene(), pm = new T.PMREMGenerator(R), env = pm.fromScene(new RoomEnvironment(), 0.04);
  S.environment = env.texture;
  pm.dispose();
  const key = new T.DirectionalLight(0xfff1d8, 2.4);
  key.position.set(-20, 50, 45);
  const rim = new T.DirectionalLight(0xffffff, 1.4);
  rim.position.set(30, 20, -50);
  S.add(key, rim);
  const C = new T.PerspectiveCamera(28, 1, 1, 1400), O = new OrbitControls(C, canvas);
  O.minDistance = 12;
  O.maxDistance = 700;

  const kit = makeKit();
  const W = build(kit);
  const P = kit.P;
  S.add(kit.S);

  /* ---------- part ownership: each part gets its own materials so it can be tinted alone ---------- */
  const names = new Map(Object.entries(P).map(([n, g]) => [g, n]));
  const shell = new Set(W.shell), deep = new Set(W.deep ?? []), noTint = new Set(W.noTint ?? W.shell);
  const meshes = [];
  {
    const cache = new Map();
    kit.S.traverse((o) => {
      if (!o.isMesh) return;
      const chain = [];
      for (let q = o.parent; q; q = q.parent) if (names.has(q)) chain.push(names.get(q));
      o.userData.own = chain[0];
      o.userData.chain = chain;
      const k = `${chain[0]}:${o.material.uuid}`;
      if (!cache.has(k)) {
        const m = o.material.clone();
        m.userData.b = [m.color.getHex(), m.metalness, m.roughness];
        cache.set(k, m);
      }
      o.material = cache.get(k);
      meshes.push(o);
    });
  }
  const own = (n) => meshes.filter((o) => (deep.has(n) ? o.userData.chain.includes(n) : o.userData.own === n));

  /* ---------- state ---------- */
  const KEY = `esb-trainer:drill:${module.id}`;
  let V = W.variants?.[0][0] ?? "", steps = [], ends = [], starts = [], phaseNames = [];
  let i = 0, cur = { ...W.BASE }, run = null, play = false, recall = false, hid = false, xr = false, slow = false;
  try {
    const sv = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (W.variants?.some(([k]) => k === sv.v)) V = sv.v;
    i = Number.isInteger(sv.i) ? sv.i : 0;
  } catch {}
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ i, v: V })); } catch {}
  };
  function compile() {
    steps = []; starts = []; phaseNames = [];
    W.phases(V).forEach(([name, list], p) => {
      phaseNames.push(name);
      starts.push(steps.length);
      list.forEach((s, k) => steps.push({ ...s, p, k, n: list.length }));
    });
    let s = { ...W.BASE };
    ends = steps.map((x) => {
      x.fr.forEach((f) => (s = { ...s, ...f[1] }));
      return s;
    });
    i = Math.min(Math.max(i, 0), steps.length - 1);
  }
  const startOf = (k) => (k ? ends[k - 1] : W.BASE);
  function apply(s) {
    W.apply(s, V);
    const h = W.hud(s, V);
    while (hudBox.children.length < h.length) hudBox.append(document.createElement("span"));
    h.forEach((t, k) => { if (hudBox.children[k].textContent !== t) hudBox.children[k].textContent = t; });
  }

  /* ---------- camera, highlight, animation ---------- */
  const ct = new T.Vector3(), cp = new T.Vector3(), v0 = new T.Vector3(), bb = new T.Box3();
  let cm = null, hold = 0, raf = 0, last = 0, dead = false;
  function shot([x, y, w, h, a, e], now) {
    const t = Math.tan((C.fov * Math.PI) / 360), d = Math.max(h / 2 / t, w / 2 / (t * C.aspect)) * 1.06 + 3;
    ct.set(x, y, 0);
    cp.set(x + d * Math.sin(a) * Math.cos(e), y + d * Math.sin(e), d * Math.cos(a) * Math.cos(e));
    if (now || still) {
      O.target.copy(ct);
      C.position.copy(cp);
      O.update();
      cm = null;
    } else cm = { t: 0, a: O.target.clone(), b: C.position.clone(), c: ct.clone(), d: cp.clone() };
  }
  function tint() {
    const x = steps[i].x, see = xr || x === true ? shell : new Set(x || []);
    for (const o of meshes) {
      const m = o.material, b = m.userData.b, sh = see.has(o.userData.own);
      m.color.setHex(b[0]);
      m.metalness = b[1];
      m.roughness = b[2];
      m.emissive.setHex(0);
      if (m.transparent !== sh) m.needsUpdate = true;
      m.transparent = sh;
      m.opacity = sh ? 0.22 : 1;
      m.depthWrite = !sh;
    }
    if (hid) return;
    for (const n of steps[i].hl)
      if (!noTint.has(n))
        for (const { material: m } of own(n)) {
          m.color.setHex(0xd8290e);
          m.metalness = 0.1;
          m.roughness = 0.55;
          m.emissive.setHex(0x7a1206);
          m.emissiveIntensity = 0.5;
        }
  }
  function begin(k) {
    run = { k, f: 0, t: 0, from: startOf(k) };
    cur = run.from;
    if (still) {
      cur = ends[k];
      run = null;
      hold = 2.5;
    }
    apply(cur);
    wake();
  }
  function advance(dt) {
    if (run) {
      const s = steps[run.k], [d, to] = s.fr[run.f];
      run.t += slow ? dt * 0.4 : dt;
      const q = Math.min(run.t / d, 1), e = ease(q), n = { ...run.from };
      for (const p in to) n[p] = mix(run.from[p], to[p], e);
      cur = n;
      if (q >= 1) {
        run.from = { ...run.from, ...to };
        run.f++;
        run.t = 0;
        if (run.f >= s.fr.length) {
          run = null;
          hold = 1.6;
        }
      }
      apply(cur);
    } else if (play && !hid) {
      hold -= dt;
      if (hold <= 0) i < steps.length - 1 ? go(i + 1) : setPlay(false);
    }
    if (cm) {
      cm.t += dt / 0.9;
      const e = ease(Math.min(cm.t, 1));
      O.target.lerpVectors(cm.a, cm.c, e);
      C.position.lerpVectors(cm.b, cm.d, e);
      O.update();
      if (cm.t >= 1) cm = null;
    }
  }
  function draw() {
    R.render(S, C);
    const s = steps[i];
    if (!s.lb || hid) {
      label.hidden = true;
      return;
    }
    bb.makeEmpty();
    own(s.hl[0]).forEach((o) => bb.expandByObject(o));
    const c = bb.getCenter(v0);
    c.y = bb.max.y;
    const v = c.project(C), w = stage.clientWidth, h = stage.clientHeight;
    label.hidden = false;
    const lw = label.offsetWidth;
    const x = Math.min(Math.max(((v.x + 1) / 2) * w - lw / 2, 8), w - lw - 8);
    const y = Math.min(Math.max(((1 - v.y) / 2) * h - 72, 54), h - 100);
    label.style.transform = `translate(${x}px,${y}px)`;
  }
  function loop(t) {
    raf = 0;
    if (dead) return;
    const dt = Math.min((t - last) / 1000 || 0, 0.05);
    last = t;
    advance(dt);
    draw();
    if (run || cm || play) wake();
  }
  function wake() {
    if (!raf && !dead) raf = requestAnimationFrame(loop);
  }
  O.addEventListener("change", () => { if (!cm) wake(); });
  O.addEventListener("start", () => { cm = null; });

  /* ---------- interface ---------- */
  E("title").textContent = W.title;
  canvas.setAttribute("aria-label", `3D model of the ${W.title}. Drag to rotate, pinch or scroll to zoom.`);
  E("notes").innerHTML = W.notes.map((n) => `<p class="drill-note">${n}</p>`).join("");

  function go(k, now) {
    i = Math.min(Math.max(k, 0), steps.length - 1);
    hid = recall;
    save();
    if (hid) {
      run = null;
      cur = startOf(i);
      apply(cur);
    }
    ui();
    tint();
    shot(hid ? (W.spread(cur) ? W.lay : W.full) : steps[i].cam, now);
    if (!hid) begin(i);
    if (i === steps.length - 1) progress.updateModule(module.id, { best: "Drill completed" }).catch(() => {});
    last = performance.now();
    wake();
  }
  function ui() {
    const s = steps[i];
    E("step").textContent = hid ? "What is the next step?" : s.t;
    E("count").textContent = `${phaseNames[s.p]} · step ${s.k + 1} of ${s.n}`;
    E("detail").textContent = hid ? "Say it out loud or do it on the weapon, then check." : s.d;
    E("tip").textContent = s.tip ?? "";
    E("tip").hidden = hid || !s.tip;
    E("src").textContent = s.src ? `Source: ${s.src}` : "";
    E("src").hidden = hid || !s.src;
    label.textContent = s.lb ?? "";
    A("reveal").hidden = !hid;
    A("prev").disabled = i === 0;
    A("next").disabled = i === steps.length - 1;
    A("replay").disabled = hid;
    [...E("phases").children].forEach((b, p) => b.setAttribute("aria-pressed", p === s.p));
    E("bar").innerHTML = Array.from({ length: s.n }, (_, k) => `<i class="${k <= s.k ? "on" : ""}"></i>`).join("");
    [...E("variants").children].forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === V));
    if (!t0 && !acc) part = s.p < 2 ? 0 : 1;
    showClock();
  }
  function setPlay(v) {
    play = v;
    A("play").setAttribute("aria-pressed", v);
    A("play").textContent = v ? "Pause" : "Play all";
    if (v) {
      last = performance.now();
      hold = 0.2;
      wake();
    }
  }
  function setRecall(v) {
    recall = v;
    A("recall").setAttribute("aria-pressed", v);
    if (v) setPlay(false);
    go(i);
  }

  /* ---------- practice timer: part 1 = clear + disassemble, part 2 = assemble + functions check ---------- */
  let t0 = 0, acc = 0, tick = 0, part = 0;
  function showClock() {
    const l = W.limits[part] - (acc + (t0 ? (Date.now() - t0) / 1000 : 0));
    const a = Math.ceil(Math.abs(l) - (l < 0 ? 1 : 0));
    E("clock").textContent = (l < 0 ? "+" : "") + clock(a);
    E("clock").classList.toggle("late", l < 0);
    E("limit").textContent = `${part ? "Part 2: assemble + functions check" : "Part 1: clear + disassemble"}, ${clock(W.limits[part])}. ${W.standard}`;
  }

  const actions = {
    next: () => go(i + 1),
    prev: () => go(i - 1),
    replay: () => go(i),
    reveal: () => { hid = false; ui(); tint(); shot(steps[i].cam); begin(i); },
    play: () => { if (!play && recall) setRecall(false); setPlay(!play); },
    recall: () => setRecall(!recall),
    xray: () => { xr = !xr; A("xray").setAttribute("aria-pressed", xr); tint(); wake(); },
    slow: () => { slow = !slow; A("slow").setAttribute("aria-pressed", slow); },
    flip: () => {
      const d = C.position.clone().sub(O.target);
      d.z *= -1;
      const to = O.target.clone().add(d);
      if (still) { C.position.copy(to); O.update(); cm = null; }
      else cm = { t: 0, a: O.target.clone(), b: C.position.clone(), c: O.target.clone(), d: to };
      last = performance.now();
      wake();
    },
    all: () => { shot(W.spread(cur) ? W.lay : W.full); last = performance.now(); wake(); },
    tstart: () => {
      if (t0) {
        acc += (Date.now() - t0) / 1000;
        t0 = 0;
        clearInterval(tick);
        A("tstart").textContent = "Resume";
      } else {
        t0 = Date.now();
        tick = setInterval(showClock, 200);
        A("tstart").textContent = "Stop";
      }
      showClock();
    },
    treset: () => {
      clearInterval(tick);
      t0 = acc = 0;
      part = steps[i].p < 2 ? 0 : 1;
      A("tstart").textContent = "Start";
      showClock();
    },
  };
  for (const n in actions) A(n).addEventListener("click", actions[n]);
  if (W.variants) {
    E("variants").hidden = false;
    E("variants").innerHTML = W.variants.map(([k, n]) => `<button type="button" data-v="${esc(k)}">${esc(n)}</button>`).join("");
    [...E("variants").children].forEach((b) =>
      b.addEventListener("click", () => { V = b.dataset.v; compile(); go(i); }));
  }
  const onKey = (e) => {
    if (e.key === "ArrowRight" && i < steps.length - 1) go(i + 1);
    if (e.key === "ArrowLeft" && i) go(i - 1);
  };
  addEventListener("keydown", onKey);

  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h || dead) return;
    setTop();
    R.setSize(w, h, false);
    C.aspect = w / h;
    C.updateProjectionMatrix();
    shot(hid ? (W.spread(cur) ? W.lay : W.full) : steps[i].cam, true);
    draw();
  };

  /* ---------- start ---------- */
  compile();
  E("phases").innerHTML = phaseNames.map((n) => `<button type="button">${esc(n)}</button>`).join("");
  [...E("phases").children].forEach((b, p) => b.addEventListener("click", () => go(starts[p])));
  $(".drill-msg").hidden = true;
  size();
  go(i, true);
  const ro = new ResizeObserver(size);
  ro.observe(stage);

  if (new URLSearchParams(location.search).has("debug"))
    window.__drill = {
      W, P, S, C, R, own,
      steps: () => steps,
      ends: () => ends,
      jump(k, t = 1) {
        go(k, true);
        run = null;
        cur = t >= 1 ? ends[k] : startOf(k);
        apply(cur);
        draw();
      },
    };

  return {
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      clearInterval(tick);
      ro.disconnect();
      removeEventListener("keydown", onKey);
      O.dispose();
      const seen = new Set();
      meshes.forEach((o) => { o.geometry.dispose(); seen.add(o.material); });
      seen.forEach((m) => m.dispose());
      env.dispose();
      R.dispose();
      cleanup();
      delete window.__drill;
    },
  };
}
