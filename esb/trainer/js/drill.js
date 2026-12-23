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

/** Minimum-jerk curve: starts and stops softly, the way a hand moves a part. */
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * t) : a + (b - a) * t);
const same = (a, b) => (Array.isArray(a) ? a.every((v, k) => v === b[k]) : a === b);

const TEMPO = 1.3; // stretches every hand movement; snaps (hammer, bolt release) keep their speed
const CORNER = 0.32; // how much two consecutive moves of the same part blend into each other
const SLOW = 0.3;

/**
 * Turn a step's keyframes into a timeline that can be sampled at any time, so it can be played,
 * slowed down, finished early or rewound without jumps. When a part keeps moving through a
 * waypoint, the next move starts before the previous one ends and the corner is rounded off.
 */
function timeline(from, frames) {
  const segs = [];
  let st = { ...from }, t = 0, prev = new Set(), prevD = 0;
  for (const [d0, to] of frames) {
    const d = d0 >= 0.25 ? d0 * TEMPO : d0;
    const moved = Object.keys(to).filter((p) => !same(st[p], to[p]));
    const paths = new Set(moved.filter((p) => Array.isArray(to[p])));
    const lead = [...paths].some((p) => prev.has(p)) ? CORNER * Math.min(d, prevD) : 0;
    if (moved.length)
      segs.push({ a: t - lead, d: d + lead, by: moved.map((p) => [p, Array.isArray(to[p]) ? to[p].map((v, k) => v - st[p][k]) : to[p] - st[p]]) });
    st = { ...st, ...to };
    t += d;
    prev = paths;
    prevD = d;
  }
  return { from, end: st, segs, dur: t };
}
function sample(tl, t) {
  if (t >= tl.dur) return tl.end;
  const s = { ...tl.from };
  if (t <= 0) return s;
  for (const { a, d, by } of tl.segs) {
    if (t <= a) continue;
    const e = ease(Math.min((t - a) / d, 1));
    for (const [p, v] of by) s[p] = Array.isArray(v) ? s[p].map((x, k) => x + v[k] * e) : s[p] + v * e;
  }
  return s;
}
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
  O.enableDamping = true;
  O.dampingFactor = 0.09;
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
        cache.set(k, m);
      }
      o.material = cache.get(k);
      meshes.push(o);
    });
  }
  const own = (n) => meshes.filter((o) => (deep.has(n) ? o.userData.chain.includes(n) : o.userData.own === n));

  /* ---------- state ---------- */
  const KEY = `esb-trainer:drill:${module.id}`;
  let V = W.variants?.[0][0] ?? "", steps = [], lines = [], starts = [], phaseNames = [];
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
    lines = steps.map((x) => {
      const tl = timeline(s, x.fr);
      s = tl.end;
      return tl;
    });
    i = Math.min(Math.max(i, 0), steps.length - 1);
  }
  function apply(s) {
    W.apply(s, V);
    const h = W.hud(s, V);
    while (hudBox.children.length < h.length) hudBox.append(document.createElement("span"));
    h.forEach((t, k) => { if (hudBox.children[k].textContent !== t) hudBox.children[k].textContent = t; });
  }

  /* ---------- camera ---------- */
  const v0 = new T.Vector3(), bb = new T.Box3(), sph = new T.Spherical();
  let cm = null, hold = 0, raf = 0, last = 0, dead = false;
  const setCam = (c) => {
    O.target.copy(c.t);
    C.position.setFromSpherical(sph.set(c.r, c.phi, c.th)).add(c.t);
    C.lookAt(c.t);
  };
  const getCam = () => {
    sph.setFromVector3(v0.copy(C.position).sub(O.target));
    return { t: O.target.clone(), r: sph.radius, phi: sph.phi, th: sph.theta };
  };
  /** Travel around the weapon instead of cutting through it. Returns how long the move takes. */
  function camTo(b) {
    const a = getCam();
    let turn = (b.th - a.th) % (2 * Math.PI);
    if (turn > Math.PI) turn -= 2 * Math.PI;
    if (turn < -Math.PI) turn += 2 * Math.PI;
    const travel = a.t.distanceTo(b.t) / b.r + Math.abs(Math.log(b.r / a.r)) + Math.abs(turn) + Math.abs(b.phi - a.phi);
    if (travel < 0.02) return 0;
    cm = { u: 0, d: clamp(0.9 + travel * 0.4, 1, 2.1), a, b, turn };
    return cm.d;
  }
  function shot([x, y, w, h, az, el], now) {
    const t = Math.tan((C.fov * Math.PI) / 360), r = Math.max(h / 2 / t, w / 2 / (t * C.aspect)) * 1.06 + 3;
    const b = { t: new T.Vector3(x, y, 0), r, phi: Math.PI / 2 - el, th: az };
    if (!now) return camTo(b);
    setCam(b);
    O.update();
    cm = null;
    return 0;
  }
  function moveCam(dt) {
    cm.u = Math.min(cm.u + dt / cm.d, 1);
    const e = ease(cm.u), { a, b, turn } = cm;
    // step back a little while circling, so a close-up does not brush past the stock or muzzle
    const back = 1 + 0.35 * Math.sin(Math.PI * e) * (Math.abs(turn) / Math.PI);
    setCam({ t: v0.lerpVectors(a.t, b.t, e).clone(), r: Math.exp(Math.log(a.r) + Math.log(b.r / a.r) * e) * back, phi: a.phi + (b.phi - a.phi) * e, th: a.th + turn * e });
    if (cm.u >= 1) {
      cm = null;
      O.update();
    }
  }

  /* ---------- highlight and x-ray, faded in and out ---------- */
  const looks = new Map(); // material → { target, now } of [r, g, b, metal, rough, er, eg, eb, opacity]
  const HOT = new T.Color(0xd8290e), GLOW = new T.Color(0x7a1206);
  let fading = false;
  for (const o of meshes) {
    const m = o.material;
    if (!looks.has(m)) looks.set(m, { base: [m.color.r, m.color.g, m.color.b, m.metalness, m.roughness, 0, 0, 0, 1] });
  }
  function paint(m, v) {
    m.color.setRGB(v[0], v[1], v[2]);
    m.metalness = v[3];
    m.roughness = v[4];
    m.emissive.setRGB(v[5], v[6], v[7]);
    const glass = v[8] < 0.995;
    if (m.transparent !== glass) {
      m.transparent = glass;
      m.needsUpdate = true;
    }
    m.opacity = glass ? v[8] : 1;
    m.depthWrite = !glass;
  }
  function tint(now) {
    const x = steps[i].x, see = xr || x === true ? shell : new Set(x || []);
    for (const o of meshes) {
      const l = looks.get(o.material);
      l.to = [...l.base];
      if (see.has(o.userData.own)) l.to[8] = 0.22;
    }
    if (!hid)
      for (const n of steps[i].hl)
        if (!noTint.has(n))
          for (const { material: m } of own(n)) {
            const l = looks.get(m);
            l.to = [HOT.r, HOT.g, HOT.b, 0.1, 0.55, GLOW.r / 2, GLOW.g / 2, GLOW.b / 2, l.to[8]];
          }
    for (const [m, l] of looks)
      if (now || !l.at) paint(m, (l.at = [...l.to]));
    fading = true;
  }
  function fade(dt) {
    const q = 1 - Math.exp(-dt * 9);
    fading = false;
    for (const [m, l] of looks) {
      let far = 0;
      l.at.forEach((v, k) => (far = Math.max(far, Math.abs(l.to[k] - v))));
      if (!far) continue;
      if (far < 0.004) l.at = [...l.to];
      else {
        l.at = l.at.map((v, k) => v + (l.to[k] - v) * q);
        fading = true;
      }
      paint(m, l.at);
    }
  }

  /* ---------- motion: a queue of moves, each one continuing from the pose on screen ---------- */
  let pos = null; // { k, t }: where the pose sits on the step timelines, or null during a free blend
  const at = (k, t) => {
    pos = { k, t };
    cur = sample(lines[k], t);
  };
  const settled = (s) => Object.keys(s).every((p) => same(s[p], cur[p]));
  /** Moves that bring the pose on screen to the start of step k. */
  function leadIn(k) {
    const q = [], start = lines[k].from;
    if (settled(start)) return q;
    const c = pos;
    const rewind = (j, t) => q.push({ d: clamp(t * 0.4, 0.35, 1.5), f: (u) => at(j, t * (1 - ease(u))) });
    const forward = (j, t) => {
      const left = lines[j].dur - t;
      if (left > 0) q.push({ d: Math.min(left, 0.3 + left * 0.2), f: (u) => at(j, t + left * u) });
    };
    if (c && c.k < k && k - c.k <= 3) {
      // Next pressed mid-move: finish it quickly, along the same path
      forward(c.k, c.t);
      for (let j = c.k + 1; j < k; j++) forward(j, 0);
    } else if (c && c.k >= k && c.k - k <= 2) {
      // Replay and Back: run the same path backwards
      rewind(c.k, c.t);
      for (let j = c.k - 1; j >= k; j--) rewind(j, lines[j].dur);
    } else {
      const from = cur;
      q.push({
        d: 1.3,
        f: (u) => {
          const e = ease(u), n = {};
          for (const p in from) n[p] = mix(from[p], start[p], e);
          cur = n;
          pos = null;
        },
      });
    }
    return q;
  }
  /** Bring the pose to step k and, unless it is hidden by the memory test, play it. */
  function begin(k, camTime, still) {
    const q = leadIn(k);
    if (!still) {
      // let the camera get most of the way there first, so the move is not missed
      const wait = camTime * 0.55 - q.reduce((s, x) => s + x.d, 0);
      if (wait > 0) q.push({ d: wait, f: () => {} });
      const tl = lines[k];
      q.push({ d: tl.dur, f: (u) => at(k, u * tl.dur) });
    }
    run = q.length ? { q, u: 0 } : null;
    wake();
  }
  function advance(dt) {
    if (fading) fade(dt);
    if (slow) dt *= SLOW;
    if (cm) moveCam(dt);
    else O.update();
    if (run) {
      const m = run.q[0];
      run.u = Math.min(run.u + dt / m.d, 1);
      m.f(run.u);
      apply(cur);
      if (run.u >= 1) {
        run.q.shift();
        run.u = 0;
        if (!run.q.length) {
          run = null;
          hold = 1.3;
        }
      }
    } else if (play && !hid && !cm) {
      hold -= dt;
      if (hold <= 0) i < steps.length - 1 ? go(i + 1) : setPlay(false);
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
    const dt = clamp((t - last) / 1000 || 0, 0, 0.05);
    advance(dt);
    draw();
    if ((run || cm || play || fading) && !raf) raf = requestAnimationFrame(loop);
    last = t;
  }
  function wake() {
    if (raf || dead) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  O.addEventListener("change", () => { if (!cm) wake(); }); // also keeps the loop alive while damping
  O.addEventListener("start", () => { cm = null; });

  /* ---------- interface ---------- */
  E("title").textContent = W.title;
  canvas.setAttribute("aria-label", `3D model of the ${W.title}. Drag to rotate, pinch or scroll to zoom.`);
  E("notes").innerHTML = W.notes.map((n) => `<p class="drill-note">${n}</p>`).join("");

  function go(k, now) {
    i = Math.min(Math.max(k, 0), steps.length - 1);
    hid = recall;
    save();
    ui();
    tint(now);
    if (now) {
      run = null;
      at(i, 0);
      apply(cur);
    }
    begin(i, shot(hid ? (W.spread(lines[i].from) ? W.lay : W.full) : steps[i].cam, now), hid);
    if (i === steps.length - 1) progress.updateModule(module.id, { best: "Drill completed" }).catch(() => {});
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
    label.classList.remove("in");
    void label.offsetWidth;
    label.classList.add("in");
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
    reveal: () => { hid = false; ui(); tint(); begin(i, shot(steps[i].cam)); },
    play: () => { if (!play && recall) setRecall(false); setPlay(!play); },
    recall: () => setRecall(!recall),
    xray: () => { xr = !xr; A("xray").setAttribute("aria-pressed", xr); tint(); wake(); },
    slow: () => {
      slow = !slow;
      A("slow").setAttribute("aria-pressed", slow);
      // nothing moving: play the step again so the change shows right away
      if (slow && !run && !hid) go(i);
    },
    flip: () => {
      const c = getCam();
      camTo({ ...c, th: Math.PI - c.th });
      wake();
    },
    all: () => { shot(W.spread(cur) ? W.lay : W.full); wake(); },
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
    shot(hid ? (W.spread(lines[i].from) ? W.lay : W.full) : steps[i].cam, true);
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
      ends: () => lines.map((l) => l.end),
      lines: () => lines,
      pose: () => ({ cur, run: !!run, cam: C.position.toArray(), i }),
      tick(dt) { advance(dt); draw(); },
      jump(k, t = 1) {
        go(k, true);
        run = null;
        at(k, t * lines[k].dur);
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
