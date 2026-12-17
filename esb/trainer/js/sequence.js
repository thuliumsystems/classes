/**
 * sequence.js — 2D "tap the steps in order" exercise (no 3D, no Three.js).
 *
 * Touch-first on purpose: HTML5 drag-and-drop does not work with touch on iOS,
 * so cards are shuffled and the learner taps the NEXT correct step.
 *
 * data: { notice?, steps: [{ id, text, detail? }] }  — array order IS the correct order.
 */

const fmtTime = (ms) => {
  const t = Math.floor(ms / 100) / 10;
  const m = Math.floor(t / 60);
  return `${m}:${(t - m * 60).toFixed(1).padStart(4, "0")}`;
};

function shuffle(a) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function validate(data) {
  if (!data || !Array.isArray(data.steps) || data.steps.length < 2) {
    throw new Error('Sequence data needs a "steps" array with at least 2 steps.');
  }
  const errs = [];
  const ids = new Set();
  data.steps.forEach((s, i) => {
    if (!s.id) errs.push(`steps[${i}]: missing "id".`);
    else if (ids.has(s.id)) errs.push(`steps[${i}]: duplicate id "${s.id}".`);
    else ids.add(s.id);
    if (!s.text) errs.push(`steps[${i}]: missing "text".`);
  });
  if (errs.length) throw new Error(errs.join("\n"));
}

export async function mount(root, { module, data, progress, esc }) {
  validate(data);
  const steps = data.steps;
  let order, next, errors, t0;
  const timers = new Set();

  root.innerHTML = `
    <div class="module-head">
      <h1>${esc(module.title)}</h1>
      ${module.summary ? `<div class="sub">${esc(module.summary)}</div>` : ""}
      ${data.notice ? `<p class="notice" style="margin-top:8px">${esc(data.notice)}</p>` : ""}
    </div>
    <div class="quiz-toolbar">
      <div class="quiz-score" data-stat></div>
      <div class="bar"><i data-bar></i></div>
      <button class="btn" type="button" data-reset>Shuffle / restart</button>
    </div>
    <p class="notice" style="margin-bottom:10px">Tap the steps in the correct order, starting with step 1.</p>
    <div class="seq2d" data-list></div>
    <div data-result style="margin-top:14px"></div>`;

  const list = root.querySelector("[data-list]");
  const stat = root.querySelector("[data-stat]");
  const bar = root.querySelector("[data-bar]");
  const result = root.querySelector("[data-result]");

  const updateStat = () => {
    stat.innerHTML = `${next} <small>/ ${steps.length} placed · ${errors} error${errors === 1 ? "" : "s"}</small>`;
    bar.style.width = `${(next / steps.length) * 100}%`;
  };

  const render = () => {
    order = shuffle(steps.map((_, i) => i));
    // never start already solved
    if (order.every((v, i) => v === i)) order.reverse();
    next = 0;
    errors = 0;
    t0 = 0;
    result.innerHTML = "";
    list.innerHTML = order
      .map(
        (si) => `<button type="button" class="seq-card" data-si="${si}">
          <span class="idx">·</span>
          <span class="txt">${steps[si].phase ? `<span class="seq-phase">${esc(steps[si].phase)}</span>` : ""}${esc(steps[si].text)}${
          steps[si].detail ? `<small>${esc(steps[si].detail)}</small>` : ""
        }</span>
        </button>`
      )
      .join("");
    updateStat();
  };

  const finish = async () => {
    const ms = performance.now() - t0;
    result.innerHTML = `<div class="result-banner">Done in <strong>${fmtTime(ms)}</strong> with <strong>${errors}</strong> error${errors === 1 ? "" : "s"}.</div>`;
    await progress.recordAttempt(module.id, { ms: Math.round(ms), errors });
    const rec = await progress.getModule(module.id);
    if (rec?.bestMs == null || errors < rec.bestErrors || (errors === rec.bestErrors && ms < rec.bestMs)) {
      await progress.updateModule(module.id, {
        bestMs: Math.round(ms),
        bestErrors: errors,
        best: `${fmtTime(ms)} · ${errors} err`,
      });
    }
  };

  const onClick = (e) => {
    if (e.target.closest("[data-reset]")) return render();
    const card = e.target.closest(".seq-card");
    if (!card || card.classList.contains("ok") || next >= steps.length) return;
    if (!t0) t0 = performance.now();
    const si = +card.dataset.si;
    if (si === next) {
      card.classList.add("ok");
      card.querySelector(".idx").textContent = String(si + 1);
      next++;
      updateStat();
      if (next === steps.length) finish();
    } else {
      errors++;
      card.classList.add("bad");
      const id = setTimeout(() => {
        card.classList.remove("bad");
        timers.delete(id);
      }, 450);
      timers.add(id);
      updateStat();
    }
  };

  root.addEventListener("click", onClick);
  render();

  return {
    dispose() {
      root.removeEventListener("click", onClick);
      timers.forEach(clearTimeout);
    },
  };
}
