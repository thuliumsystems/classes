/**
 * reference.js — static reference module: links, references, and optional structured task tables.
 * Works with catalog-only links OR with a dataFile containing { notice?, sections: [{ title, subtitle?, rows: [{ code?, task, time?, notes? }] }], links? }.
 */

export async function mount(root, { module, data, esc }) {
  const links = [...(module.links ?? []), ...(data?.links ?? [])];
  const refs = module.references ?? [];
  const sections = data?.sections ?? [];
  const notice = data?.notice ?? "";

  const sectionsHtml = sections
    .map(
      (sec) => `<section class="ref-sec">
        <div class="ref-sec-head">
          <h2>${esc(sec.title)}</h2>
          ${sec.subtitle ? `<p>${esc(sec.subtitle)}</p>` : ""}
        </div>
        <div class="ref-table-wrap">
          <table class="ref-table">
            <thead>
              <tr>
                ${sec.rows?.some((r) => r.code) ? `<th>Code</th>` : ""}
                <th>Task</th>
                <th>Time Standard</th>
                <th>Key GO / NO-GO Notes</th>
              </tr>
            </thead>
            <tbody>
              ${(sec.rows ?? [])
                .map(
                  (r) => `<tr>
                    ${sec.rows.some((x) => x.code) ? `<td class="ref-code">${esc(r.code ?? "")}</td>` : ""}
                    <td class="ref-task">${esc(r.task)}</td>
                    <td class="ref-time">${esc(r.time ?? "—")}</td>
                    <td class="ref-notes">${esc(r.notes ?? "")}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>`
    )
    .join("");

  root.innerHTML = `
    <div class="module-head">
      <h1>${esc(module.title)}</h1>
      ${module.summary ? `<div class="sub">${esc(module.summary)}</div>` : ""}
      ${notice ? `<p class="notice" style="margin-top:8px">${esc(notice)}</p>` : ""}
    </div>
    ${sectionsHtml}
    ${
      links.length
        ? `<div class="cards" style="margin-top:16px">${links
            .map((l) => {
              const ext = /^https?:\/\//i.test(l.href);
              return `<a class="module-card" href="${esc(l.href)}"${ext ? ' target="_blank" rel="noopener"' : ""}>
                <span class="type-tag">${ext ? "External ↗" : "Open"}</span>
                <h3>${esc(l.label)}</h3>
                ${l.note ? `<p>${esc(l.note)}</p>` : ""}
              </a>`;
            })
            .join("")}</div>`
        : !sections.length
        ? `<p class="notice">No links yet.</p>`
        : ""
    }
    ${refs.length ? `<div class="refs"><b>References:</b> ${refs.map((r) => esc(r)).join(" · ")}</div>` : ""}`;
  return { dispose() {} };
}
