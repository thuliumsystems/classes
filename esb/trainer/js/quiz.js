/**
 * quiz.js — multiple-choice quiz controller (single and "select N" questions).
 *
 * data: { notice?, questions: [{ domain?, q, opts[], ans: int | int[], exp?, source? }] }
 * No Three.js import: a quiz module never downloads the 3D stack.
 */

const LETTERS = "ABCDEFG";

function validate(data) {
  const errs = [];
  if (!data || !Array.isArray(data.questions) || !data.questions.length) {
    throw new Error('Quiz data needs a non-empty "questions" array.');
  }
  data.questions.forEach((q, i) => {
    const w = `questions[${i}]`;
    if (!q.q) errs.push(`${w}: missing "q".`);
    if (!Array.isArray(q.opts) || q.opts.length < 2) errs.push(`${w}: "opts" needs at least 2 options.`);
    const answers = Array.isArray(q.ans) ? q.ans : [q.ans];
    if (!answers.length || answers.some((a) => !Number.isInteger(a) || a < 0 || a >= (q.opts?.length ?? 0))) {
      errs.push(`${w}: "ans" must be an option index (0–${(q.opts?.length ?? 1) - 1}).`);
    }
  });
  if (errs.length) throw new Error(errs.join("\n"));
}

export async function mount(root, { module, data, progress, esc }) {
  validate(data);
  const qs = data.questions;
  const total = qs.length;
  let answered = 0;
  let correct = 0;
  const locked = new Set();

  root.innerHTML = `
    <div class="module-head">
      <h1>${esc(module.title)}</h1>
      ${module.summary ? `<div class="sub">${esc(module.summary)}</div>` : ""}
      ${data.notice ? `<p class="notice" style="margin-top:8px">${esc(data.notice)}</p>` : ""}
    </div>
    <div class="quiz-toolbar">
      <div class="quiz-score" data-score></div>
      <div class="bar"><i data-bar></i></div>
      <button class="btn" type="button" data-reset>Reset</button>
    </div>
    <div data-list></div>`;

  const list = root.querySelector("[data-list]");
  const scoreEl = root.querySelector("[data-score]");
  const barEl = root.querySelector("[data-bar]");

  const updateScore = () => {
    scoreEl.innerHTML = `${correct} <small>/ ${total} correct · ${answered} answered</small>`;
    barEl.style.width = `${(answered / total) * 100}%`;
  };

  const render = () => {
    answered = 0;
    correct = 0;
    locked.clear();
    list.innerHTML = qs
      .map((q, i) => {
        const multi = Array.isArray(q.ans) && q.ans.length > 1;
        return `<div class="question" data-q="${i}">
          <div class="q-stem"><div class="q-tag">Question ${i + 1}${q.domain ? ` · ${esc(q.domain)}` : ""}${multi ? ` · Select ${q.ans.length}` : ""}</div>${esc(q.q)}</div>
          <div class="options">${q.opts
            .map((o, j) => `<div class="opt" data-j="${j}" role="button" tabindex="0"><span class="letter">${LETTERS[j]}</span><span>${esc(o)}</span></div>`)
            .join("")}</div>
          ${multi ? `<button class="btn submit-multi" type="button" data-submit>Check selected answers</button>` : ""}
          <div class="feedback" data-fb></div>
        </div>`;
      })
      .join("");
    updateScore();
  };

  const finish = async (i, chosen) => {
    const q = qs[i];
    const box = list.querySelector(`[data-q="${i}"]`);
    const answers = Array.isArray(q.ans) ? q.ans : [q.ans];
    const ok = chosen.length === answers.length && chosen.every((k) => answers.includes(k));
    locked.add(i);
    box.querySelectorAll(".opt").forEach((el, k) => {
      el.classList.add("locked");
      el.classList.remove("selected");
      if (answers.includes(k)) el.classList.add("ans-correct");
      else if (chosen.includes(k)) el.classList.add("ans-wrong");
    });
    box.classList.add(ok ? "correct" : "wrong");
    answered++;
    if (ok) correct++;

    const fb = box.querySelector("[data-fb]");
    fb.className = `feedback show ${ok ? "ok" : "err"}`;
    fb.innerHTML = `<strong>${ok ? "✓ Correct" : "✗ Incorrect"}</strong>
      <div class="why"><strong>Answer: ${answers.map((k) => LETTERS[k]).join(", ")}</strong> — ${esc(answers.map((k) => q.opts[k]).join(" · "))}
      ${q.exp ? `<br>${esc(q.exp)}` : ""}${q.source ? `<br><small style="color:var(--muted)">Source: ${esc(q.source)}</small>` : ""}</div>`;
    box.querySelector("[data-submit]")?.remove();
    updateScore();

    if (answered === total) {
      const pct = Math.round((correct / total) * 100);
      await progress.recordAttempt(module.id, { correct, total, pct });
      const rec = await progress.getModule(module.id);
      if (rec?.bestPct == null || pct > rec.bestPct) {
        await progress.updateModule(module.id, { bestPct: pct, best: `${correct}/${total}` });
      }
    }
  };

  const onClick = (e) => {
    if (e.target.closest("[data-reset]")) return render();
    const box = e.target.closest("[data-q]");
    if (!box) return;
    const i = +box.dataset.q;
    if (locked.has(i)) return;
    const q = qs[i];
    const multi = Array.isArray(q.ans) && q.ans.length > 1;

    if (e.target.closest("[data-submit]")) {
      const chosen = [...box.querySelectorAll(".opt.selected")].map((el) => +el.dataset.j);
      const fb = box.querySelector("[data-fb]");
      if (chosen.length !== q.ans.length) {
        fb.className = "feedback show err";
        fb.textContent = `Select exactly ${q.ans.length} answers.`;
        return;
      }
      return finish(i, chosen);
    }
    const opt = e.target.closest(".opt");
    if (!opt) return;
    if (multi) opt.classList.toggle("selected");
    else finish(i, [+opt.dataset.j]);
  };

  const onKey = (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("opt")) {
      e.preventDefault();
      e.target.click();
    }
  };

  root.addEventListener("click", onClick);
  root.addEventListener("keydown", onKey);
  render();

  return {
    dispose() {
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKey);
    },
  };
}
