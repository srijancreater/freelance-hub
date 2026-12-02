(() => {
  "use strict";

  const MIN = 1000, MAX = 1000000000; // ₹1K – ₹100 Cr
  const LS_POSTED = "fh.posted", LS_SAVED = "fh.saved", LS_THEME = "fh.theme";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } }
  };

  // ---------- Formatting ----------
  function inr(n) {
    if (n >= 1e7) return "₹" + trim(n / 1e7) + " Cr";
    if (n >= 1e5) return "₹" + trim(n / 1e5) + " L";
    if (n >= 1e3) return "₹" + trim(n / 1e3) + "K";
    return "₹" + n;
  }
  function trim(x) { return (Math.round(x * 10) / 10).toString().replace(/\.0$/, ""); }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Log-scale slider: 0..100 -> ₹1K..₹100Cr
  const sliderToVal = p => Math.round(MIN * Math.pow(MAX / MIN, p / 100));
  const valToSlider = v => Math.round(100 * Math.log(v / MIN) / Math.log(MAX / MIN));
  const tierOf = n => TIERS.find(t => n >= t.min && n < t.max) || TIERS[TIERS.length - 1];
  const ago = ts => { const d = Math.max(1, Math.round((Date.now() - ts) / 86400000)); return d === 1 ? "1 day ago" : d + " days ago"; };

  // ---------- State ----------
  const state = {
    q: "", cat: "", type: "", sort: "budget-desc", min: MIN, max: MAX, tier: "",
    posted: store.get(LS_POSTED, []),
    saved: new Set(store.get(LS_SAVED, [])),
    savedItems: store.get(LS_SAVED + ".items", {}), // live listings saved by value
    view: "live"
  };
  const allProjects = () => [...state.posted, ...SAMPLE_PROJECTS];

  // ---------- Init controls ----------
  const catSel = $("#cat"), postCat = $("#postCat");
  CATEGORIES.forEach(c => {
    catSel.add(new Option(c, c));
    postCat.add(new Option(c, c));
  });

  function renderTiers() {
    if (state.view === "live" && window.FHLive) return window.FHLive.renderTiers();
    const projects = allProjects();
    $("#tierChips").innerHTML = TIERS.map(t => {
      const n = projects.filter(p => tierOf(p.max).id === t.id).length;
      return `<button class="tier ${state.tier === t.id ? "on" : ""}" style="--c:var(--t-${t.id})" data-tier="${t.id}">
        <span class="count">${n}</span><b>${t.name}</b><span>${inr(t.min)} – ${inr(t.max)}</span></button>`;
    }).join("");
  }
  $("#tierChips").addEventListener("click", e => {
    const b = e.target.closest("[data-tier]"); if (!b) return;
    if (state.view === "live" && window.FHLive) { window.FHLive.setTier(b.dataset.tier); return; }
    const t = TIERS.find(x => x.id === b.dataset.tier);
    if (state.tier === t.id) { state.tier = ""; state.min = MIN; state.max = MAX; }
    else { state.tier = t.id; state.min = t.min; state.max = t.max; }
    syncRange(); showView("projects"); render();
    $("#view-projects").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  const minR = $("#minRange"), maxR = $("#maxRange");
  function syncRange() {
    minR.value = valToSlider(state.min); maxR.value = valToSlider(state.max);
    $("#minOut").textContent = inr(state.min); $("#maxOut").textContent = inr(state.max);
  }
  function onRange() {
    let a = +minR.value, b = +maxR.value;
    if (a > b) { if (this === minR) b = a; else a = b; minR.value = a; maxR.value = b; }
    state.min = sliderToVal(a); state.max = sliderToVal(b); state.tier = "";
    $("#minOut").textContent = inr(state.min); $("#maxOut").textContent = inr(state.max);
    render();
  }
  minR.addEventListener("input", onRange); maxR.addEventListener("input", onRange);

  $("#q").addEventListener("input", e => { state.q = e.target.value.trim().toLowerCase(); render(); });
  catSel.addEventListener("change", e => { state.cat = e.target.value; render(); });
  $("#sort").addEventListener("change", e => { state.sort = e.target.value; render(); });
  $("#typeSeg").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    $$("#typeSeg button").forEach(x => x.classList.toggle("on", x === b));
    state.type = b.dataset.type; render();
  });
  $("#reset").addEventListener("click", () => {
    Object.assign(state, { q: "", cat: "", type: "", sort: "budget-desc", min: MIN, max: MAX, tier: "" });
    $("#q").value = ""; catSel.value = ""; $("#sort").value = "budget-desc";
    $$("#typeSeg button").forEach((x, i) => x.classList.toggle("on", i === 0));
    syncRange(); render();
  });

  // ---------- Filtering ----------
  function filtered() {
    const list = allProjects().filter(p => {
      // overlap between project budget and selected range
      if (p.max < state.min || p.min > state.max) return false;
      if (state.cat && p.category !== state.cat) return false;
      if (state.type && p.type !== state.type) return false;
      if (state.q) {
        const hay = [p.title, p.category, p.description, p.source, p.location, ...p.skills].join(" ").toLowerCase();
        if (!state.q.split(/\s+/).every(w => hay.includes(w))) return false;
      }
      return true;
    });
    const s = {
      "budget-desc": (a, b) => b.max - a.max,
      "budget-asc": (a, b) => a.min - b.min,
      "newest": (a, b) => b.posted - a.posted,
      "oldest": (a, b) => a.posted - b.posted
    }[state.sort];
    return list.sort(s);
  }

  // ---------- Cards ----------
  function card(p) {
    const t = tierOf(p.max);
    return `<article class="card" data-id="${p.id}" tabindex="0">
      <div class="card-top">
        <span class="badge" style="--c:var(--t-${t.id})">${t.name}</span>
        <span class="badge soft">${esc(p.type)}</span>
      </div>
      <h3>${esc(p.title)}</h3>
      <div class="budget">${inr(p.min)} – ${inr(p.max)}</div>
      <div class="meta"><span>📁 ${esc(p.category)}</span><span>⏱ ${esc(p.duration || "Flexible")}</span><span>📍 ${esc(p.location || "Remote")}</span></div>
      <div class="skills">${p.skills.slice(0, 4).map(s => `<span class="skill">${esc(s)}</span>`).join("")}</div>
      <div class="card-foot">
        <span class="muted">${p.mine ? "Posted by you" : "via " + esc(p.source)} · ${ago(p.posted)}</span>
        <button class="save ${state.saved.has(p.id) ? "on" : ""}" data-save="${p.id}" title="Save" aria-label="Save project">${state.saved.has(p.id) ? "★" : "☆"}</button>
      </div>
    </article>`;
  }

  function render() {
    renderTiers();
    const list = filtered();
    $("#resultCount").textContent = `${list.length} project${list.length === 1 ? "" : "s"} · ${inr(state.min)} – ${inr(state.max)}`;
    $("#list").innerHTML = list.length ? list.map(card).join("")
      : `<div class="empty">No projects match these filters. Try widening the budget range.</div>`;
    renderSaved();
  }

  function renderSaved() {
    const saved = allProjects().filter(p => state.saved.has(p.id));
    const live = Object.values(state.savedItems);
    $("#savedCount").textContent = saved.length + live.length + (window.FHApply ? window.FHApply.count() : 0);
    const html = live.map(it => it.kind === "hub" ? (window.FHApply ? window.FHApply.card(it) : "") : window.FHLive ? window.FHLive.card(it) : "").join("") + saved.map(card).join("");
    $("#savedList").innerHTML = html
      || `<div class="empty">Tap ☆ on any project to save it here.</div>`;
  }

  function toggleSave(id, item) {
    if (item || state.savedItems[id]) {
      if (state.savedItems[id]) state.savedItems = Object.fromEntries(Object.entries(state.savedItems).filter(([k]) => k !== id));
      else state.savedItems[id] = item;
      store.set(LS_SAVED + ".items", state.savedItems);
    } else {
      state.saved.has(id) ? state.saved.delete(id) : state.saved.add(id);
      store.set(LS_SAVED, [...state.saved]);
    }
    render();
    if (window.FHLive) window.FHLive.refreshSaveIcons();
  }
  const isSaved = id => state.saved.has(id) || !!state.savedItems[id];

  // ---------- Detail ----------
  const detail = $("#detail");
  function liveLinks(p) {
    const q = encodeURIComponent(p.skills[0] + " " + p.category.split(" ")[0]);
    const relevant = PLATFORMS.filter(pl => pl.range[1] >= p.min && pl.range[0] <= p.max);
    return relevant.map(pl => {
      const href = pl.search ? pl.search + q + (pl.name === "Guru" ? "/" : "") : pl.url;
      return `<a class="btn" href="${href}" target="_blank" rel="noopener">${esc(pl.name)} ↗</a>`;
    }).join("");
  }
  function openDetail(id) {
    const p = allProjects().find(x => x.id === id); if (!p) return;
    const t = tierOf(p.max);
    detail.innerHTML = `<div class="modal-body" style="position:relative">
      <button class="icon-btn close" data-close aria-label="Close">✕</button>
      <span class="badge" style="--c:var(--t-${t.id})">${t.name}</span> <span class="badge soft">${esc(p.type)}</span>
      <h2>${esc(p.title)}</h2>
      <div class="budget">${inr(p.min)} – ${inr(p.max)}</div>
      <div class="meta" style="margin:8px 0 12px"><span>📁 ${esc(p.category)}</span><span>⏱ ${esc(p.duration || "Flexible")}</span><span>📍 ${esc(p.location || "Remote")}</span><span>🔗 ${esc(p.source)}</span></div>
      <p>${esc(p.description)}</p>
      <div class="skills">${p.skills.map(s => `<span class="skill">${esc(s)}</span>`).join("")}</div>
      <h4 style="margin:20px 0 0">Find live listings</h4>
      <p class="muted" style="margin:4px 0 0;font-size:13px">Platforms that post projects in this budget range:</p>
      <div class="links">${liveLinks(p)}</div>
      <div class="actions" style="margin-top:18px">
        ${p.mine ? `<button class="btn ghost" data-delete="${p.id}">Delete</button>` : ""}
        <button class="btn primary" data-save="${p.id}">${state.saved.has(p.id) ? "★ Saved" : "☆ Save"}</button>
      </div>
    </div>`;
    detail.showModal();
  }
  detail.addEventListener("click", e => {
    if (e.target === detail || e.target.closest("[data-close]")) return detail.close();
    const s = e.target.closest("[data-save]");
    if (s) { toggleSave(s.dataset.save); openDetail(s.dataset.save); return; }
    const d = e.target.closest("[data-delete]");
    if (d) {
      state.posted = state.posted.filter(p => p.id !== d.dataset.delete);
      state.saved.delete(d.dataset.delete);
      store.set(LS_POSTED, state.posted); store.set(LS_SAVED, [...state.saved]);
      detail.close(); render();
    }
  });

  // Card clicks (projects + saved lists)
  for (const id of ["#list", "#savedList"]) {
    const el = $(id);
    el.addEventListener("click", e => {
      if (e.target.closest("a")) return;
      const s = e.target.closest("[data-save]");
      if (s) { e.stopPropagation(); return toggleSave(s.dataset.save); }
      const c = e.target.closest(".card"); if (!c) return;
      const si = state.savedItems[c.dataset.id];
      if (si && si.kind === "hub" && window.FHApply) window.FHApply.detail(si);
      else if (si && window.FHLive) window.FHLive.open(si);
      else openDetail(c.dataset.id);
    });
    el.addEventListener("keydown", e => {
      if (e.key === "Enter") { const c = e.target.closest(".card"); if (c) openDetail(c.dataset.id); }
    });
  }

  // ---------- Platforms ----------
  function renderPlatforms() {
    const lo = Math.log(MIN), span = Math.log(MAX) - lo;
    $("#platformList").innerHTML = PLATFORMS.map(pl => {
      const a = (Math.log(pl.range[0]) - lo) / span * 100, b = (Math.log(pl.range[1]) - lo) / span * 100;
      return `<article class="card platform">
        <div class="card-top"><h3>${esc(pl.name)}</h3><span class="badge soft">${esc(pl.kind)}</span></div>
        <p class="muted" style="margin:0">${esc(pl.note)}</p>
        <div><div class="meta" style="justify-content:space-between"><span>Typical budgets</span><b style="color:var(--text)">${inr(pl.range[0])} – ${inr(pl.range[1])}</b></div>
        <div class="range-bar"><i style="left:${a}%;width:${Math.max(2, b - a)}%"></i></div></div>
        <div class="card-foot"><a class="btn" href="${pl.url}" target="_blank" rel="noopener">Visit ${esc(pl.name.split(" ")[0])} ↗</a></div>
      </article>`;
    }).join("");
  }

  // ---------- Views ----------
  function showView(v) {
    state.view = v;
    $$(".view").forEach(s => s.classList.toggle("hidden", s.id !== "view-" + v));
    $$("[data-view]").forEach(b => b.classList.toggle("active", b.dataset.view === v));
    renderTiers();
    if (window.FHLive) window.FHLive.onView(v);
    if (window.FHApply) window.FHApply.onView(v);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-view]"); if (!b) return;
    e.preventDefault(); showView(b.dataset.view);
  });

  // ---------- Post a project ----------
  const postModal = $("#postModal"), form = $("#postForm");
  $("#postBtn").addEventListener("click", () => { form.reset(); $("#postError").textContent = ""; postModal.showModal(); });
  $("#postCancel").addEventListener("click", () => postModal.close());
  form.addEventListener("submit", e => {
    if (window.FHApply) { e.preventDefault(); window.FHApply.submitPost(form); return; }
    const f = new FormData(form);
    const min = +f.get("min"), max = +f.get("max");
    if (min < MIN || max > MAX || min > max) {
      e.preventDefault();
      $("#postError").textContent = "Budget must be between ₹1,000 and ₹100 Cr, and min must not exceed max.";
      return;
    }
    const p = {
      id: "u" + Date.now(), mine: true,
      title: f.get("title").trim(), category: f.get("category"), type: f.get("type"),
      min, max, duration: f.get("duration").trim(), location: f.get("location").trim() || "Remote",
      skills: f.get("skills").split(",").map(s => s.trim()).filter(Boolean),
      description: f.get("description").trim(), source: "FreelanceHub", posted: Date.now()
    };
    if (!p.skills.length) p.skills = [p.category];
    state.posted.unshift(p); store.set(LS_POSTED, state.posted);
    state.sort = "newest"; $("#sort").value = "newest";
    showView("projects"); render();
  });

  // ---------- Theme ----------
  const root = document.documentElement;
  const savedTheme = store.get(LS_THEME, null);
  if (savedTheme) root.dataset.theme = savedTheme;
  $("#themeToggle").addEventListener("click", () => {
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    store.set(LS_THEME, root.dataset.theme);
  });

  // ---------- Mobile nav ----------
  const mnav = document.createElement("div");
  mnav.className = "mobile-nav";
  mnav.innerHTML = $(".nav").innerHTML.replace(/id="savedCount"/, 'id="savedCountM"');
  $("main").prepend(mnav);
  const origRenderSaved = renderSaved;
  renderSaved = function () { origRenderSaved(); const m = $("#savedCountM"); if (m) m.textContent = $("#savedCount").textContent; };

  window.FH = { render, inr, esc, tierOf, store, showView, toggleSave, isSaved, ago, MIN, MAX };
  syncRange(); renderPlatforms(); render();
})();
