/**
 * landnav.js — player for the Land Navigation lessons (module type "landnav").
 *
 * Same idea as drill.js (steps, Back / Replay / Next, slow-mo, Play all), but a step can move a whole
 * scene and every lesson ends in a scored practice. The lesson file owns the scene and the content:
 *
 *   build({ T, R, S, C }) → { title, phases: [[name, steps]], BASE, apply(state), enter(step), view(cam, state, C),
 *     labels(step) → [{ text, tone, pos(), mid? (sit on the point), on?(state) }], hud(state), practice() → [question], buttons?, tick?, frame?,
 *     pick?, floorAt?, north?, drag?, notes, dispose }
 *
 * Step:     { t, d?, map?, ground?, tip?, src, fr: [[seconds, partial state, camera?], …] }
 * Question: { ask, d?, kind: "choice" | "tap" | "dial", options?, answer?, judge?, controls?, fr, after: { say, fr, … } }
 */
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const LESSONS = {
  terrain: () => import("../landnav/lesson-terrain.js"),
  contours: () => import("../landnav/lesson-contours.js"),
  compass: () => import("../landnav/lesson-compass.js"),
};
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const SLOW = 0.3;

const TEMPLATE = `
<div class="drill nav">
  <div class="drill-stage">
    <canvas tabindex="0"></canvas>
    <div class="drill-msg">Building the 3D model…</div>
    <div class="nav-labels"></div>
    <div class="drill-hud"></div>
    <div class="nav-north" hidden aria-hidden="true"><i></i><b>N</b></div>
    <div class="drill-view" data-e="view"></div>
  </div>
  <aside class="drill-side">
    <h1 data-e="title"></h1>
    <div class="drill-phases nav-phases" data-e="phases"></div>
    <div class="drill-bar" data-e="bar"></div>
    <div class="drill-text" aria-live="polite">
      <div><h2 data-e="step"></h2><p class="drill-count" data-e="count"></p></div>
      <div class="nav-body" data-e="body"></div>
      <p class="nav-mark" data-e="mark" hidden></p>
    </div>
    <div class="nav-opts" data-e="opts" hidden></div>
    <div class="drill-row" data-e="lesson">
      <button type="button" data-a="prev">Back</button>
      <button type="button" data-a="replay">Replay</button>
      <button type="button" class="go" data-a="next">Next</button>
    </div>
    <div class="drill-row" data-e="extra">
      <button type="button" data-a="play" aria-pressed="false">Play all</button>
    </div>
    <button type="button" class="go" data-a="more" hidden></button>
    <p class="drill-src" data-e="src"></p>
    <div data-e="notes"></div>
  </aside>
</div>`;

export async function mount(root, { module, progress, esc }) {
  const load = LESSONS[module.asset];
  if (!load) throw new Error(`Unknown lesson "${module.asset}" (use ${Object.keys(LESSONS).join(", ")}).`);
  const { build } = await load();
  root.innerHTML = TEMPLATE;
  document.body.classList.add("drill-on");
  const $ = (s) => root.querySelector(s), E = (n) => $(`[data-e="${n}"]`), A = (n) => $(`[data-a="${n}"]`);
  const stage = $(".drill-stage"), canvas = $("canvas"), labelBox = $(".nav-labels"), hudBox = $(".drill-hud"), north = $(".nav-north");
  const topbar = document.querySelector(".topbar");
  const setTop = () => document.documentElement.style.setProperty("--topbar-h", `${topbar?.offsetHeight ?? 0}px`);
  setTop();
  const cleanup = () => document.body.classList.remove("drill-on");
  // let the "Building" message paint before the heavy work starts
  await new Promise((r) => setTimeout(r, 30));

  let R;
  try {
    R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    cleanup();
    throw new Error("This browser could not start WebGL, so the 3D lesson can't be shown.");
  }
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.toneMapping = T.NeutralToneMapping;
  const S = new T.Scene(), C = new T.PerspectiveCamera(30, 1, 0.5, 1600), O = new OrbitControls(C, canvas);
  O.enableDamping = true;
  O.dampingFactor = 0.09;
  O.minDistance = 6;
  O.maxDistance = 900;
  O.maxPolarAngle = 1.62;
  const env = () => {
    const pm = new T.PMREMGenerator(R), t = pm.fromScene(new RoomEnvironment(), 0.04);
    pm.dispose();
    return t;
  };
  const L = build({ T, R, S, C, env, stage });

  /* ---------- camera and motion: one queue of moves, always starting from what is on screen ---------- */
  const v0 = new T.Vector3(), sph = new T.Spherical();
  let cur = { ...L.BASE }, goal = cur, run = null, held = false, slow = false, play = false, hold = 0, raf = 0, last = 0, dead = false;
  let lastCam = null; // the camera spec in force, so a resize can fit it again
  const getCam = () => { sph.setFromVector3(v0.copy(C.position).sub(O.target)); return { t: O.target.clone(), r: sph.radius, phi: sph.phi, th: sph.theta }; };
  const putCam = (c) => { O.target.copy(c.t); C.position.setFromSpherical(sph.set(c.r, c.phi, c.th)).add(c.t); C.lookAt(c.t); };
  const aim = (spec, s) => {
    const { t, p } = L.view(spec, s, C);
    sph.setFromVector3(v0.copy(p).sub(t));
    return { t, r: sph.radius, phi: clamp(sph.phi, 0.004, 1.6), th: sph.theta };
  };
  /** Queue frames [[secs, partial state, camera?]] from the current pose. */
  function motion(frames) {
    const q = [];
    let s = { ...L.BASE };
    for (const [d, to, cam] of frames) {
      s = { ...s, ...to };
      q.push({ d: Math.max(d, 0.01), to: s, cam });
    }
    goal = s;
    held = false;
    return q;
  }
  function start(q) {
    run = { q, u: 0, a: null };
    wake();
  }
  function advance(dt) {
    let busy = L.tick?.(dt) ?? false;
    if (slow) dt *= SLOW;
    if (run) {
      const f = run.q[0];
      if (!run.a) {
        run.a = { ...cur };
        run.c = f.cam && !held ? getCam() : null;
        if (f.cam) lastCam = [f.cam, f.to];
        if (run.c) {
          run.b = aim(f.cam, f.to);
          // looking straight down has no heading of its own: take the one we are turning to
          if (run.c.phi < 0.02) run.c.th = run.b.th;
          run.turn = Math.atan2(Math.sin(run.b.th - run.c.th), Math.cos(run.b.th - run.c.th));
        }
      }
      run.u = Math.min(run.u + dt / f.d, 1);
      const e = ease(run.u), n = {};
      for (const k in f.to) n[k] = run.a[k] + (f.to[k] - run.a[k]) * e;
      cur = n;
      L.apply(cur);
      if (run.c && !held) {
        const { c, b } = run;
        putCam({ t: v0.lerpVectors(c.t, b.t, e).clone(), r: Math.exp(Math.log(c.r) + Math.log(b.r / c.r) * e), phi: c.phi + (b.phi - c.phi) * e, th: c.th + run.turn * e });
      }
      if (run.u >= 1) {
        run.q.shift();
        run.u = 0;
        run.a = null;
        if (!run.q.length) {
          run = null;
          hold = 2.4;
          O.update();
          sync();
        }
      }
      busy = true;
    } else {
      O.update();
      if (play && !quiz) {
        hold -= dt;
        busy = true;
        if (hold <= 0) i < steps.length - 1 ? go(i + 1) : setPlay(false);
      }
    }
    if (L.floorAt) C.position.y = Math.max(C.position.y, L.floorAt(C.position));
    return busy;
  }

  let labels = [];
  function setLabels(list) {
    labelBox.innerHTML = "";
    labels = list.map((l) => {
      const el = document.createElement("span");
      el.className = `nav-label ${l.tone ?? ""}`;
      el.textContent = l.text;
      labelBox.append(el);
      return { ...l, el };
    });
  }
  function draw() {
    L.frame?.(C);
    R.render(S, C);
    L.after?.(cur);
    const w = stage.clientWidth, h = stage.clientHeight;
    const put = [];
    for (const l of labels) {
      const v = l.pos().project(C), on = (l.on?.(cur) ?? true) && v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15;
      l.el.hidden = !on;
      if (!on) continue;
      const lw = l.el.offsetWidth, x = clamp(((v.x + 1) / 2) * w - lw / 2, 6, w - lw - 6);
      let y = clamp(((1 - v.y) / 2) * h - (l.mid ? 13 : 40), 46, h - 84);
      // two labels on the same spot: slide the later one up, or below when there is no room
      for (let t = 0; t < 4; t++) {
        const o = put.find((p) => x < p[0] + p[2] + 4 && p[0] < x + lw + 4 && Math.abs(y - p[1]) < 28);
        if (!o) break;
        y = o[1] - 28 < 40 ? o[1] + 28 : o[1] - 28;
      }
      put.push([x, y, lw]);
      l.el.style.transform = `translate(${x}px,${y}px)`;
    }
    const t = L.hud(cur);
    while (hudBox.children.length < t.length) hudBox.append(document.createElement("span"));
    while (hudBox.children.length > t.length) hudBox.lastChild.remove();
    t.forEach((x, k) => { if (hudBox.children[k].textContent !== x) hudBox.children[k].textContent = x; });
    if (L.north) north.style.setProperty("--turn", `${(getCam().th * 180) / Math.PI}deg`);
  }
  function loop(t) {
    raf = 0;
    if (dead) return;
    const busy = advance(clamp((t - last) / 1000 || 0, 0, 0.05));
    draw();
    if (busy && !raf) raf = requestAnimationFrame(loop);
    last = t;
  }
  function wake() {
    if (raf || dead) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  O.addEventListener("change", () => { if (!run) wake(); });
  O.addEventListener("start", () => { held = true; });

  /* ---------- lesson ---------- */
  const steps = [], starts = [];
  L.phases.forEach(([name, list], p) => { starts.push(steps.length); list.forEach((s, k) => steps.push({ ...s, p, k, n: list.length, phase: name })); });
  const names = [...L.phases.map((p) => p[0]), "Practice"], KEY = `esb-trainer:nav:${module.id}`;
  let i = 0, quiz = null;
  try { i = clamp(Number(localStorage.getItem(KEY)) || 0, 0, steps.length - 1); } catch {}

  function body(s) {
    const row = (k, v) => (v ? `<p><b>${k}</b> ${esc(v)}</p>` : "");
    return `${s.d ? `<p>${esc(s.d)}</p>` : ""}${row("On the map:", s.map)}${row("On the ground:", s.ground)}${s.tip ? `<p class="drill-tip">${esc(s.tip)}</p>` : ""}`;
  }
  function phaseUI(p) {
    [...E("phases").children].forEach((b, k) => b.setAttribute("aria-pressed", k === p));
    const inQuiz = p === names.length - 1;
    for (const n of ["lesson", "extra"]) E(n).hidden = inQuiz;
    E("opts").hidden = !inQuiz;
    E("mark").hidden = true;
    A("more").hidden = true;
    [...E("view").children].forEach((b) => (b.hidden = inQuiz && !b.dataset.quiz));
  }
  function show(s, now) {
    L.enter(s);
    setLabels(L.labels(s));
    const q = motion(s.fr);
    if (now) {
      cur = goal;
      L.apply(cur);
      const f = q.findLast((x) => x.cam);
      lastCam = [f.cam, goal];
      putCam(aim(...lastCam));
      O.update();
      run = null;
      wake();
    } else start(q);
  }
  function go(k, now) {
    quiz = null;
    O.enabled = true;
    i = clamp(k, 0, steps.length - 1);
    try { localStorage.setItem(KEY, i); } catch {}
    const s = steps[i];
    phaseUI(s.p);
    E("step").textContent = s.t;
    E("count").textContent = `${s.phase} · step ${s.k + 1} of ${s.n}`;
    E("body").innerHTML = body(s);
    E("src").textContent = s.src ? `Source: ${s.src}` : "";
    E("bar").innerHTML = Array.from({ length: s.n }, (_, j) => `<i class="${j <= s.k ? "on" : ""}"></i>`).join("");
    A("prev").disabled = i === 0;
    A("next").textContent = i === steps.length - 1 ? "Practice" : "Next";
    show(s, now);
  }
  function setPlay(v) {
    play = v;
    A("play").setAttribute("aria-pressed", v);
    A("play").textContent = v ? "Pause" : "Play all";
    if (v) { hold = 0.2; wake(); }
  }

  /* ---------- practice ---------- */
  function practice() {
    setPlay(false);
    quiz = { list: L.practice(), k: 0, ok: 0, done: false };
    phaseUI(names.length - 1);
    ask();
  }
  function ask() {
    const q = quiz.list[quiz.k];
    quiz.done = false;
    E("step").textContent = q.ask;
    E("count").textContent = `Question ${quiz.k + 1} of ${quiz.list.length} · ${quiz.ok} correct`;
    E("body").innerHTML = body(q);
    E("mark").hidden = A("more").hidden = true;
    E("src").textContent = "";
    E("bar").innerHTML = quiz.list.map((_, j) => `<i class="${j <= quiz.k ? "on" : ""}"></i>`).join("");
    const box = E("opts");
    box.innerHTML = "";
    box.hidden = q.kind === "tap";
    box.classList.toggle("dial", q.kind === "dial");
    const button = (text, fn, cls = "") => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = text; b.className = cls;
      if (fn.hold) {
        let t = 0;
        const stop = () => { clearTimeout(t); t = 0; };
        // one press = one step; keep holding and it repeats
        const again = () => { nudge(fn.hold, true); t = setTimeout(again, q.count ? 110 : 60); };
        b.addEventListener("pointerdown", () => { stop(); nudge(fn.hold); t = setTimeout(again, 380); });
        for (const e of ["pointerup", "pointerleave", "pointercancel", "blur"]) b.addEventListener(e, stop);
        b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); nudge(fn.hold); } });
        timers.add(stop);
      } else b.addEventListener("click", fn);
      box.append(b);
      return b;
    };
    if (q.kind === "choice") q.options.forEach((o) => button(o, (e) => { if (!quiz.done) { e.currentTarget.classList.add(o === q.answer ? "right" : "wrong"); [...box.children].forEach((b) => { b.disabled = true; if (b.textContent === q.answer) b.classList.add("right"); }); mark(o === q.answer, q.after.say); } }));
    if (q.kind === "dial") {
      for (const [text, change] of q.controls) button(text, { hold: change });
      button("Lock it in", () => { if (!quiz.done) { const r = q.judge(goal); [...box.children].forEach((b) => (b.disabled = true)); mark(r.ok, r.say); } }, "go");
    }
    O.enabled = q.kind !== "dial";
    show(q);
  }
  const timers = new Set();
  /** Practice controls change the goal; the pose follows quickly but never jumps. */
  function nudge(change, repeat) {
    if (!quiz || quiz.done) return;
    const to = { ...goal, ...change(goal, repeat) };
    goal = to;
    run = { q: [{ d: repeat ? 0.07 : 0.22, to }], u: 0, a: null };
    wake();
  }
  function mark(ok, say) {
    const q = quiz.list[quiz.k];
    quiz.done = true;
    quiz.ok += ok ? 1 : 0;
    timers.forEach((f) => f());
    E("mark").hidden = false;
    E("mark").className = `nav-mark ${ok ? "ok" : "no"}`;
    if (q.kind === "dial") E("opts").hidden = true;
    E("mark").innerHTML = `<b>${ok ? "GO." : "NO-GO."}</b> ${esc(say)}`;
    E("count").textContent = `Question ${quiz.k + 1} of ${quiz.list.length} · ${quiz.ok} correct`;
    A("more").hidden = false;
    A("more").textContent = quiz.k === quiz.list.length - 1 ? "See score" : "Next question";
    if (q.after?.fr) { L.enter(q.after); setLabels(L.labels(q.after)); start(motion(q.after.fr)); }
    A("more").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  async function finish() {
    const n = quiz.list.length, ok = quiz.ok;
    E("step").textContent = `${ok} of ${n}`;
    E("count").textContent = "Practice finished";
    E("body").innerHTML = `<p>${ok === n ? "Clean run." : ok >= n * 0.7 ? "Good. Run it again and close the gaps." : "Go back through the steps, then try again."}</p>`;
    E("mark").hidden = E("opts").hidden = true;
    A("more").textContent = "Practice again";
    quiz.over = true;
    try {
      const old = parseInt((await progress.getModule(module.id))?.best) || 0;
      await progress.updateModule(module.id, { best: `${Math.max(old, ok)}/${n}` });
    } catch {}
  }

  // tap on the map (a drag or a pinch is not a tap)
  let down = null;
  const ndc = (e) => { const b = canvas.getBoundingClientRect(); return new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); };
  canvas.addEventListener("pointerdown", (e) => { down = down ? null : [e.clientX, e.clientY]; dragX = e.clientX; });
  let dragX = 0;
  canvas.addEventListener("pointermove", (e) => {
    if (!e.buttons || !quiz || quiz.done || quiz.over || quiz.list[quiz.k].kind !== "dial" || !L.drag) return;
    const dx = e.clientX - dragX;
    dragX = e.clientX;
    nudge((s) => L.drag(s, dx / stage.clientWidth), true);
  });
  canvas.addEventListener("pointerup", (e) => {
    const p = down;
    down = null;
    if (!p || Math.hypot(e.clientX - p[0], e.clientY - p[1]) > 8 || !quiz || quiz.done || quiz.over) return;
    const q = quiz.list[quiz.k];
    if (q.kind !== "tap") return;
    const hit = L.pick(ndc(e), C);
    if (hit) { const r = q.judge(hit); mark(r.ok, r.say); }
  });
  canvas.addEventListener("pointercancel", () => { down = null; });

  /* ---------- buttons ---------- */
  const actions = {
    next: () => (i === steps.length - 1 ? practice() : go(i + 1)),
    prev: () => go(i - 1),
    replay: () => {
      const s = steps[i];
      L.enter(s);
      setLabels(L.labels(s));
      const before = i ? motion(steps[i - 1].fr).at(-1) : { to: { ...L.BASE }, d: 1 };
      start([{ d: 0.8, to: { ...before.to, ...(s.fr[0][3] ?? {}) }, cam: s.fr[0][2] }, ...motion(s.fr)]);
    },
    play: () => setPlay(!play),
    more: () => {
      if (quiz.over) return practice();
      if (quiz.k === quiz.list.length - 1) return finish();
      quiz.k++;
      ask();
    },
  };
  for (const n in actions) A(n).addEventListener("click", actions[n]);
  const api = {
    get state() { return goal; },
    step: () => (quiz ? quiz.list[quiz.k] : steps[i]),
    /** Change part of the state (and optionally the camera) from a view button. */
    set(part, cam, d = 1.3) { const to = { ...goal, ...part }; goal = to; held = false; start([{ d, to, cam }]); },
  };
  for (const b of [...(L.buttons ?? []), { text: "Slow-mo", quiz: false, on: () => slow, press: () => { slow = !slow; if (slow && !run && !quiz) actions.replay(); } }]) {
    const el = document.createElement("button");
    el.type = "button"; el.textContent = b.text;
    if (b.quiz) el.dataset.quiz = 1;
    el.addEventListener("click", () => { b.press(api); sync(); });
    el._on = b.on;
    E("view").append(el);
  }
  function sync() { [...E("view").children].forEach((el) => { if (el._on) el.setAttribute("aria-pressed", !!el._on(api)); }); }
  const onKey = (e) => {
    if (quiz) return;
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
    if (lastCam && !held && !run) putCam(aim(...lastCam));
    draw();
  };

  /* ---------- start ---------- */
  E("title").textContent = L.title;
  canvas.setAttribute("aria-label", `${L.title}. Drag to turn, pinch or scroll to zoom.`);
  E("notes").innerHTML = L.notes.map((n) => `<p class="drill-note">${n}</p>`).join("");
  E("phases").innerHTML = names.map((n) => `<button type="button">${esc(n)}</button>`).join("");
  [...E("phases").children].forEach((b, p) => b.addEventListener("click", () => (p === names.length - 1 ? practice() : (setPlay(false), go(starts[p])))));
  E("phases").style.setProperty("--n", names.length);
  north.hidden = !L.north;
  $(".drill-msg").hidden = true;
  size();
  go(i, true);
  sync();
  const ro = new ResizeObserver(size);
  ro.observe(stage);

  if (new URLSearchParams(location.search).has("debug"))
    window.__nav = {
      L, S, C, R, O, steps, go, practice, mark,
      quiz: () => quiz,
      goal: () => goal,
      nudge,
      pose: () => ({ cur, i, run: !!run }),
      tick(dt) { const b = advance(dt); draw(); return b; },
      settle() { for (let k = 0; k < 4000 && (advance(1 / 30) || run); k++); draw(); },
    };

  return {
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      timers.forEach((f) => f());
      ro.disconnect();
      removeEventListener("keydown", onKey);
      O.dispose();
      L.dispose();
      R.dispose();
      cleanup();
      delete window.__nav;
    },
  };
}
