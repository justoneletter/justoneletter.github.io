/* Benefits: live search + category filter over the pre-rendered cards (ported from the live page's search). */
"use strict";
(function () {
  const q = $("#q"), chipsEl = $("#chips"), count = $("#count"), empty = $("#no-results");
  const cards = $$(".benefit"), groups = $$(".cat-group");
  if (!q) return;
  const cats = groups.map(g => g.dataset.group);
  let active = "All";
  // keep original text for highlight restore
  cards.forEach(c => { c._text = c.textContent.toLowerCase().replace(/\s+/g, " "); c._title = c.querySelector("h3"); c._t0 = c._title.textContent; });
  const counts = Object.fromEntries(cats.map(c => [c, cards.filter(x => x.dataset.cat === c).length]));
  chipsEl.innerHTML = ["All", ...cats].map(c => `<button type="button" class="chip" aria-pressed="${c === "All"}" data-cat="${esc(c)}">${esc(c)} <span class="count">${c === "All" ? cards.length : counts[c]}</span></button>`).join("");

  function highlight(el, text, term) {
    if (!term) { el.textContent = text; return; }
    const i = text.toLowerCase().indexOf(term);
    if (i < 0) { el.textContent = text; return; }
    el.innerHTML = esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + term.length)) + "</mark>" + esc(text.slice(i + term.length));
  }
  function apply(push) {
    const term = q.value.toLowerCase().trim();
    const words = term.split(/\s+/).filter(Boolean);
    let shown = 0;
    cards.forEach(c => {
      const ok = (active === "All" || c.dataset.cat === active) && words.every(w => c._text.includes(w));
      c.hidden = !ok; if (ok) shown++;
      highlight(c._title, c._t0, words[0] || "");
    });
    groups.forEach(g => g.hidden = !$$(".benefit", g).some(c => !c.hidden));
    empty.hidden = shown > 0;
    count.textContent = `${shown} of ${cards.length} benefits` + (active !== "All" ? ` in ${active}` : "") + (term ? ` matching “${q.value.trim()}”` : "");
    if (push) {
      const u = new URL(location.href);
      term ? u.searchParams.set("q", q.value.trim()) : u.searchParams.delete("q");
      active !== "All" ? u.searchParams.set("cat", active) : u.searchParams.delete("cat");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
  }
  q.addEventListener("input", () => apply(true));
  chipsEl.addEventListener("click", e => {
    const b = e.target.closest(".chip"); if (!b) return;
    active = b.dataset.cat;
    $$(".chip", chipsEl).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    apply(true);
  });
  $("#reset-filters").addEventListener("click", () => { q.value = ""; active = "All"; $$(".chip", chipsEl).forEach(x => x.setAttribute("aria-pressed", String(x.dataset.cat === "All"))); apply(true); q.focus(); });
  document.addEventListener("keydown", e => { if (e.key === "/" && document.activeElement !== q && !/input|select|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); } });
  const params = new URLSearchParams(location.search);
  if (params.get("q")) q.value = params.get("q");
  if (params.get("cat") && cats.includes(params.get("cat"))) { active = params.get("cat"); $$(".chip", chipsEl).forEach(x => x.setAttribute("aria-pressed", String(x.dataset.cat === active))); }
  apply(false);
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t && t.classList.contains("benefit")) { t.classList.add("flash"); setTimeout(() => t.classList.remove("flash"), 2400); } }
})();
