/**
 * app.js — hash router + catalog loader.
 *
 * Reads data/catalog.json, validates it, renders the catalog, and for a module
 * route imports ONLY that module type's controller (dynamic import). So a
 * non-3D module never downloads Three.js.
 *
 * Routes:  #/            catalog
 *          #/m/<id>      module
 */

import * as progress from "./progress.js";

const workspace = document.getElementById("workspace");
const crumbs = document.getElementById("crumbs");

/** type -> controller module (lazy). */
const controllers = {
  quiz: () => import("./quiz.js"),
  sequence: () => import("./sequence.js"),
  viewer3d: () => import("./drill.js"),
  landnav: () => import("./landnav.js"),
  reference: () => import("./reference.js"),
};

const TYPE_LABEL = { quiz: "Quiz", sequence: "Sequence", viewer3d: "3D", landnav: "3D", reference: "Reference" };
const CATEGORY_ORDER = ["weapons", "medical", "patrol", "landnav", "comms", "other"];
const CATEGORY_LABEL = {
  weapons: "Weapons Lane",
  medical: "Medical Lane",
  patrol: "Patrol Lane",
  landnav: "Land Navigation",
  comms: "Communications",
  other: "Overview & Reference",
};

let catalog = null;
let activeController = null; // module currently mounted (for dispose)

/* ---------------- utilities ---------------- */

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function showError(title, detail) {
  workspace.innerHTML = `<div class="error-box"><strong>${esc(title)}</strong>\n${esc(detail)}</div>`;
}

async function fetchJSON(path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`);
  try {
    return await res.json();
  } catch (e) {
    throw new Error(`${path} is not valid JSON (${e.message})`);
  }
}

/** Human-readable catalog validation. Returns an array of problems. */
function validateCatalog(c) {
  const problems = [];
  if (!c || !Array.isArray(c.modules)) return ['catalog.json needs a top-level "modules" array.'];
  const seen = new Set();
  c.modules.forEach((m, i) => {
    const where = `modules[${i}]${m?.id ? ` (${m.id})` : ""}`;
    if (!m.id) problems.push(`${where}: missing "id".`);
    else if (seen.has(m.id)) problems.push(`${where}: duplicate id "${m.id}".`);
    else seen.add(m.id);
    if (!m.title) problems.push(`${where}: missing "title".`);
    if (!controllers[m.type]) problems.push(`${where}: unknown type "${m.type}" (use ${Object.keys(controllers).join(", ")}).`);
    const need = m.type === "viewer3d" || m.type === "landnav" ? "asset" : m.type === "reference" ? null : "dataFile";
    if (need && !m[need]) problems.push(`${where}: missing "${need}".`);
  });
  return problems;
}

/* ---------------- views ---------------- */

async function renderCatalog() {
  await disposeActive();
  setBack(false);
  crumbs.innerHTML = `<span>Catalog</span>`;
  const done = await progress.getAll();

  const groups = new Map();
  for (const m of catalog.modules) {
    const cat = m.category ?? "other";
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat).push(m);
  }
  const ordered = [...groups.keys()].sort(
    (a, b) => (CATEGORY_ORDER.indexOf(a) + 99) % 99 - (CATEGORY_ORDER.indexOf(b) + 99) % 99
  );

  const body = ordered
    .map((cat) => {
      const cards = groups
        .get(cat)
        .map((m) => {
          const rec = done[m.id];
          const pip = rec?.best != null ? `<span class="progress-pip">${esc(rec.best)}</span>` : "";
          return `<a class="module-card" href="#/m/${encodeURIComponent(m.id)}">
            ${pip}
            <span class="type-tag">${esc(TYPE_LABEL[m.type] ?? m.type)}</span>
            <h3>${esc(m.title)}</h3>
            ${m.summary ? `<p>${esc(m.summary)}</p>` : ""}
          </a>`;
        })
        .join("");
      return `<section class="cat-group"><h2>${esc(CATEGORY_LABEL[cat] ?? cat)}</h2><div class="cards">${cards}</div></section>`;
    })
    .join("");

  workspace.innerHTML = `<div class="cat-head"><h1>Expert Soldier Badge</h1><p>Pick a module. Progress is saved on this device.</p></div>${body}`;
}

async function renderModule(id) {
  await disposeActive();
  const m = catalog.modules.find((x) => x.id === id);
  if (!m) return showError("Module not found", `No module with id "${id}" in catalog.json.`);

  setBack(true);
  crumbs.innerHTML = `<a href="#/">Catalog</a><span class="sep">/</span><span>${esc(m.title)}</span>`;
  workspace.innerHTML = `<p class="placeholder">Loading ${esc(m.title)}…</p>`;

  try {
    const mod = await controllers[m.type]();
    const data = m.dataFile ? await fetchJSON(m.dataFile) : null;
    workspace.innerHTML = "";
    activeController = await mod.mount(workspace, { module: m, data, progress, esc });
  } catch (e) {
    console.error(e);
    showError(`Could not open "${m.title}"`, e.message);
  }
}

async function disposeActive() {
  if (activeController?.dispose) {
    try {
      await activeController.dispose();
    } catch (e) {
      console.error("dispose failed", e);
    }
  }
  activeController = null;
}

/* ---------------- routing ---------------- */

async function route() {
  const hash = location.hash.replace(/^#\/?/, "");
  const parts = hash.split("/").filter(Boolean);
  window.scrollTo(0, 0);
  if (parts[0] === "m" && parts[1]) return renderModule(decodeURIComponent(parts[1]));
  return renderCatalog();
}

/* ---------------- back button ---------------- */

/** Inside a module: back to the catalog. In the catalog: back to the Study Hub. */
function setBack(inModule) {
  const a = document.getElementById("btn-back");
  a.href = inModule ? "#/" : "../../index.html";
  a.textContent = inModule ? "← Catalog" : "← Study Hub";
}

/* ---------------- boot ---------------- */

async function boot() {
  try {
    catalog = await fetchJSON("data/catalog.json");
  } catch (e) {
    return showError("Could not load the catalog", `${e.message}\n\nServe this folder over HTTP(S) — opening index.html as a file won't work.`);
  }
  const problems = validateCatalog(catalog);
  if (problems.length) return showError("catalog.json has problems", problems.join("\n"));
  window.addEventListener("hashchange", route);
  route();
}

boot();
