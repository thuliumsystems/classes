/**
 * reference.js — static reference module: a title, a note, and links.
 * Content comes from the catalog entry itself (module.links / module.references),
 * so it needs no dataFile.
 */

export async function mount(root, { module, esc }) {
  const links = module.links ?? [];
  const refs = module.references ?? [];
  root.innerHTML = `
    <div class="module-head">
      <h1>${esc(module.title)}</h1>
      ${module.summary ? `<div class="sub">${esc(module.summary)}</div>` : ""}
    </div>
    ${
      links.length
        ? `<div class="cards">${links
            .map(
              (l) => `<a class="module-card" href="${esc(l.href)}">
                <span class="type-tag">Open</span>
                <h3>${esc(l.label)}</h3>
                ${l.note ? `<p>${esc(l.note)}</p>` : ""}
              </a>`
            )
            .join("")}</div>`
        : `<p class="notice">No links yet.</p>`
    }
    ${refs.length ? `<div class="refs"><b>References:</b> ${refs.map((r) => esc(r)).join(" · ")}</div>` : ""}`;
  return { dispose() {} };
}
