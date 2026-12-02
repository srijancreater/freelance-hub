// Live listings: Freelancer.com projects and World Bank-financed Indian govt tenders.
(() => {
  "use strict";
  const { inr, esc, tierOf, ago } = window.FH;
  const $ = s => document.querySelector(s);

  // ---------- Helpers ----------
  const fmtDate = ts => ts ? new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
  const daysLeft = ts => {
    if (!ts) return "";
    const d = Math.ceil((ts - Date.now()) / 86400000);
    return d > 1 ? `${d} days left` : d === 1 ? "1 day left" : d === 0 ? "closes today" : "closed";
  };
  const money = n => (n == null ? "—" : n < 1000 ? "₹" + Math.round(n) : inr(Math.round(n)));
  const budget = it => it.min == null ? "Budget not stated" : (it.max && it.max !== it.min ? `${money(it.min)} – ${money(it.max)}` : money(it.min)) + (it.type === "Hourly" ? " /hr" : "");
  const original = it => it.budgetOriginal && it.currency !== "INR"
    ? ` (${it.budgetOriginal.sign}${it.budgetOriginal.min}${it.budgetOriginal.max ? "–" + it.budgetOriginal.sign + it.budgetOriginal.max : ""} ${it.currency})` : "";
  async function getJSON(url) {
    const r = await fetch(url);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || `Request failed (${r.status})`);
    return d;
  }
  const saveBtn = it => {
    const on = window.FH.isSaved(it.id);
    return `<button class="save ${on ? "on" : ""}" data-lsave="${esc(it.id)}" title="Save" aria-label="Save">${on ? "★" : "☆"}</button>`;
  };

  // ---------- State ----------
  const cache = new Map(); // id -> item, for saving & opening
  const fl = { items: [], offset: 0, total: 0, loading: false, loaded: false, q: "", type: "", tier: "", sort: "newest", pages: 0, error: "" };
  const tn = { items: [], offset: 0, total: 0, loading: false, loaded: false, q: "", group: "", open: true, sort: "newest", error: "" };
  const ai = { freelance: [], tenders: [], loading: false, loaded: false, error: "", q: "", src: "", topic: "", sort: "closing", open: true };

  // ---------- Sorting (shared by every live tab) ----------
  // closing: upcoming deadlines first (soonest first), then already-closed ones.
  // cost: by the client's budget in ₹; items without a published value always go last.
  const BIG = Number.MAX_SAFE_INTEGER;
  const closeKey = it => !it.closes ? BIG : it.closes >= Date.now() ? it.closes : BIG - 1 - (Date.now() - it.closes) / 1000;
  const SORTS = {
    closing: (a, b) => closeKey(a) - closeKey(b),
    closingLate: (a, b) => (b.closes || 0) - (a.closes || 0),
    newest: (a, b) => (b.posted || 0) - (a.posted || 0),
    oldest: (a, b) => (a.posted || BIG) - (b.posted || BIG),
    costHigh: (a, b) => (b.max ?? -1) - (a.max ?? -1),
    costLow: (a, b) => (a.min ?? a.max ?? BIG) - (b.min ?? b.max ?? BIG),
    bids: (a, b) => (a.bids ?? BIG) - (b.bids ?? BIG)
  };
  const sortItems = (list, key) => [...list].sort((a, b) => (SORTS[key] || SORTS.newest)(a, b) || (b.posted || 0) - (a.posted || 0));
  const SORT_LABEL = { closing: "closing soonest", closingLate: "closing latest", newest: "newest released", oldest: "oldest released", costHigh: "cost high → low", costLow: "cost low → high", bids: "fewest bids" };

  // ---------- Cards ----------
  function card(it) {
    cache.set(it.id, it);
    if (it.kind === "tender") {
      const status = it.open === false ? `<span class="badge tag-closed">Closed</span>` : `<span class="badge tag-open">Open</span>`;
      return `<article class="card" data-id="${esc(it.id)}" data-live="1" tabindex="0">
        <div class="card-top"><span class="badge" style="--c:var(--t-enterprise)">${esc(it.category)}</span>${status}</div>
        <h3>${esc(it.title.length > 140 ? it.title.slice(0, 140) + "…" : it.title)}</h3>
        <div class="idline">Notice ${esc(it.platformId)}${it.reference ? " · Ref " + esc(it.reference) : ""}</div>
        <div class="meta"><span>🏛 ${esc(it.organization || it.projectName || "Govt. of India agency")}</span></div>
        ${it.aiMatch && it.aiMatch !== "title" ? `<div class="meta"><span>✨ Notice mentions “${esc(it.aiMatch)}”</span></div>` : ""}
        <div class="meta"><span>📅 Deadline ${fmtDate(it.closes)}${it.closes ? " · " + daysLeft(it.closes) : ""}</span><span>📋 ${esc(it.method || it.noticeType)}</span></div>
        <div class="card-foot">
          <span class="muted">Published ${fmtDate(it.posted)}</span>
          <span class="card-actions">${saveBtn(it)}<button class="btn sm primary" data-apply="${esc(it.id)}">Apply</button></span>
        </div>
      </article>`;
    }
    const t = it.max != null ? tierOf(it.max) : null;
    return `<article class="card" data-id="${esc(it.id)}" data-live="1" tabindex="0">
      <div class="card-top">
        ${t ? `<span class="badge" style="--c:var(--t-${t.id})">${t.name}</span>` : `<span class="badge soft">Open budget</span>`}
        <span class="badge soft">${esc(it.type)}${it.flags?.length ? " · " + esc(it.flags[0]) : ""}</span>
      </div>
      <h3>${esc(it.title)}</h3>
      <div class="budget">${budget(it)}</div>
      <div class="idline">Freelancer.com · Project #${esc(it.platformId)}</div>
      <div class="meta"><span>👥 ${it.bids} bid${it.bids === 1 ? "" : "s"}</span><span>⌀ avg ${money(it.avgBid)}</span>${it.closes ? `<span>⏳ ${daysLeft(it.closes)}</span>` : ""}</div>
      <div class="skills">${it.skills.slice(0, 4).map(s => `<span class="skill">${esc(s)}</span>`).join("")}</div>
      <div class="card-foot">
        <span class="muted">${it.posted ? ago(it.posted) : ""}</span>
        <span class="card-actions">${saveBtn(it)}<button class="btn sm primary" data-apply="${esc(it.id)}">Apply</button></span>
      </div>
    </article>`;
  }
  const skeletons = n => Array.from({ length: n }, () => `<div class="skeleton"></div>`).join("");
  const errorBox = (msg, retry) => `<div class="empty">⚠️ ${esc(msg)}<br/><br/><button class="btn" data-retry="${retry}">Try again</button></div>`;

  // ---------- Live freelance ----------
  function flVisible() {
    let list = fl.items;
    if (fl.tier) {
      const t = TIERS.find(x => x.id === fl.tier);
      list = list.filter(it => it.max != null && it.max >= t.min && (it.min ?? 0) < t.max);
    }
    return sortItems(list, fl.sort);
  }
  function renderFl() {
    const list = flVisible();
    const st = $("#lstatus");
    if (fl.error && !fl.items.length) { $("#llist").innerHTML = errorBox(fl.error, "fl"); st.textContent = ""; }
    else if (!fl.items.length && fl.loading) $("#llist").innerHTML = skeletons(6);
    else $("#llist").innerHTML = list.length ? list.map(card).join("")
      : `<div class="empty">No live projects match${fl.tier ? " this budget tier in the loaded results" : ""}. ${fl.offset < fl.total ? "Try “Load more”, or" : "Try"} a different search.</div>`;
    if (fl.items.length) {
      st.innerHTML = `<span class="live-dot"></span> Live from Freelancer.com · ${fl.total.toLocaleString("en-IN")} open projects${fl.q ? ` for “${esc(fl.q)}”` : ""} · showing ${list.length}${fl.tier ? " in tier" : ""} of ${fl.items.length} loaded · sorted by ${SORT_LABEL[fl.sort]}`;
    }
    $("#lmore").classList.toggle("hidden", !(fl.items.length && fl.offset < fl.total));
    $("#lmore").textContent = fl.loading ? "Loading…" : "Load more";
    if (!$("#view-live").classList.contains("hidden")) renderTiers();
  }
  async function loadFl(reset) {
    if (fl.loading) return;
    if (reset) Object.assign(fl, { items: [], offset: 0, total: 0, pages: 0, error: "" });
    fl.loading = true; renderFl();
    try {
      const p = new URLSearchParams({ offset: fl.offset });
      if (fl.q) p.set("q", fl.q);
      if (fl.type) p.set("type", fl.type);
      const d = await getJSON("/api/freelance?" + p);
      const seen = new Set(fl.items.map(i => i.id));
      fl.items.push(...d.items.filter(i => !seen.has(i.id)));
      fl.offset += 40; fl.total = d.total || fl.items.length; fl.loaded = true; fl.pages++;
    } catch (e) { fl.error = e.message; }
    fl.loading = false; renderFl();
    // With a budget tier selected, keep fetching a few pages so the tier isn't empty.
    if (!fl.error && fl.tier && flVisible().length < 12 && fl.offset < fl.total && fl.pages < 6) loadFl(false);
  }

  // ---------- Govt tenders ----------
  function renderTn() {
    const list = sortItems(tn.open ? tn.items.filter(it => it.open !== false) : tn.items, tn.sort);
    const st = $("#tstatus");
    if (tn.error && !tn.items.length) { $("#tlist").innerHTML = errorBox(tn.error, "tn"); st.textContent = ""; }
    else if (!tn.items.length && tn.loading) $("#tlist").innerHTML = skeletons(6);
    else $("#tlist").innerHTML = list.length ? list.map(card).join("") : `<div class="empty">No ${tn.open ? "open " : ""}tenders in the loaded results. ${tn.offset < tn.total ? "Try “Load more” or " : ""}${tn.open ? "untick “Open for bids only”." : "Try another search."}</div>`;
    if (tn.items.length) st.innerHTML = `<span class="live-dot"></span> Live World Bank-financed tenders in India · ${tn.total.toLocaleString("en-IN")} notices${tn.q ? ` for “${esc(tn.q)}”` : ""} · showing ${list.length} of ${tn.items.length} loaded · sorted by ${SORT_LABEL[tn.sort]}${tn.sort.startsWith("cost") ? " (tender values aren't published in the feed)" : ""}`;
    $("#tmore").classList.toggle("hidden", !(tn.items.length && tn.offset < tn.total));
    $("#tmore").textContent = tn.loading ? "Loading…" : "Load more";
  }
  async function loadTn(reset) {
    if (tn.loading) return;
    if (reset) Object.assign(tn, { items: [], offset: 0, total: 0, error: "" });
    tn.loading = true; renderTn();
    try {
      const p = new URLSearchParams({ offset: tn.offset });
      if (tn.q) p.set("q", tn.q);
      if (tn.group) p.set("group", tn.group);
      const d = await getJSON("/api/tenders?" + p);
      tn.items.push(...d.items); tn.offset += 30; tn.total = d.total; tn.loaded = true;
    } catch (e) { tn.error = e.message; }
    tn.loading = false; renderTn();
  }

  // ---------- AI projects ----------
  const TOPICS = [
    ["llm", "LLMs & chatbots", /\b(llms?|gpt|chat ?bots?|openai|claude|gemini|langchain|rag|prompt|conversational|assistant)\b/i],
    ["agents", "AI agents & automation", /\b(agents?|agentic|automation|n8n|zapier|make\.com|workflow|rpa)\b/i],
    ["vision", "Computer vision", /\b(computer[- ]vision|image|video|ocr|detection|recognition|yolo|opencv|camera|cctv)\b/i],
    ["ml", "ML & data science", /\b(machine[- ]learning|deep[- ]learning|data[- ]science|predictive|analytics|model|pytorch|tensorflow|forecast|neural)\b/i],
    ["nlp", "NLP, speech & language", /\b(nlp|natural[- ]language|speech|voice|transcri|translation|text)\b/i],
    ["gen", "Generative AI content", /\b(generative|gen ?ai|midjourney|stable diffusion|ai (art|image|video|content)|text[- ]to)\b/i]
  ];
  const aiText = it => [it.title, it.description, it.category, it.projectName, ...(it.skills || [])].join(" ");
  function aiVisible() {
    let list = ai.src === "tender" ? ai.tenders : ai.src === "freelance" ? ai.freelance : [...ai.freelance, ...ai.tenders];
    if (ai.open) list = list.filter(it => it.kind === "freelance" || it.open !== false);
    if (ai.topic) { const re = TOPICS.find(t => t[0] === ai.topic)[2]; list = list.filter(it => re.test(aiText(it))); }
    if (ai.q) { const words = ai.q.toLowerCase().split(/\s+/); list = list.filter(it => { const t = aiText(it).toLowerCase(); return words.every(w => t.includes(w)); }); }
    return sortItems(list, ai.sort);
  }
  function renderAi() {
    const st = $("#astatus");
    if (ai.error && !ai.loaded) { $("#alist").innerHTML = errorBox(ai.error, "ai"); st.textContent = ""; $("#atopics").innerHTML = ""; return; }
    if (!ai.loaded) { $("#alist").innerHTML = skeletons(6); st.textContent = "Gathering AI projects from every source…"; return; }
    const base = (ai.src === "tender" ? ai.tenders : ai.src === "freelance" ? ai.freelance : [...ai.freelance, ...ai.tenders])
      .filter(it => !ai.open || it.kind === "freelance" || it.open !== false);
    $("#atopics").innerHTML = `<button class="topic ${ai.topic ? "" : "on"}" data-topic="">All AI<b>${base.length}</b></button>` +
      TOPICS.map(([id, label, re]) => `<button class="topic ${ai.topic === id ? "on" : ""}" data-topic="${id}">${label}<b>${base.filter(it => re.test(aiText(it))).length}</b></button>`).join("");
    const list = aiVisible();
    const nf = list.filter(i => i.kind === "freelance").length, nt = list.length - nf;
    st.innerHTML = `<span class="live-dot"></span> ${list.length} AI projects · ${nf} freelance · ${nt} government tender${nt === 1 ? "" : "s"} · sorted by ${SORT_LABEL[ai.sort]}`;
    $("#alist").innerHTML = list.length ? list.map(card).join("") : `<div class="empty">No AI projects match. Try another topic${ai.open ? " or untick “Open only”" : ""}.</div>`;
  }
  async function loadAi() {
    if (ai.loading) return;
    ai.loading = true; ai.error = ""; renderAi();
    try {
      const d = await getJSON("/api/ai");
      ai.freelance = d.freelance || []; ai.tenders = d.tenders || []; ai.loaded = true;
    } catch (e) { ai.error = e.message; }
    ai.loading = false; renderAi();
  }

  // ---------- Detail ----------
  const detail = $("#detail");
  const facts = rows => `<dl class="facts">${rows.filter(r => r[1] != null && r[1] !== "").map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`;
  const shell = (it, body) => `<div class="modal-body" style="position:relative">
      <button class="icon-btn close" data-close aria-label="Close">✕</button>
      ${body}
    </div>`;

  function freelanceDetail(it) {
    const t = it.max != null ? tierOf(it.max) : null;
    return shell(it, `
      ${t ? `<span class="badge" style="--c:var(--t-${t.id})">${t.name}</span>` : ""} <span class="badge soft">${esc(it.type)}</span> <span class="badge tag-open">${esc(it.status || "open")}</span>
      <h2>${esc(it.title)}</h2>
      <div class="budget">${budget(it)}</div>
      ${facts([
        ["Project ID", `<span class="idline">#${esc(it.platformId)}</span>`],
        ["Platform", "Freelancer.com"],
        ["Budget", esc(budget(it) + original(it))],
        ["Project type", esc(it.type) + (it.hourly?.hoursPerWeek ? ` · ${it.hourly.hoursPerWeek} hrs/${esc(it.hourly.interval || "week")}` : "")],
        ["Bids so far", String(it.bids)],
        ["Average bid", money(it.avgBid)],
        ["Posted", fmtDate(it.posted)],
        ["Bidding closes", it.closes ? `${fmtDate(it.closes)} · ${daysLeft(it.closes)}` : null],
        ["Category", esc(it.category)],
        ["Skills required", it.skills.map(esc).join(", ")],
        ["Location", esc(it.location)],
        ["Highlights", it.flags?.length ? it.flags.map(esc).join(", ") : null]
      ])}
      <h4 class="sec">Project details</h4>
      <p class="desc">${esc(it.description || "")}</p>
      <h4 class="sec">Past winners</h4>
      <p class="muted" style="margin:4px 0 0;font-size:13px">Freelancer.com doesn't publish who wins individual projects. To size up the competition, use the bid count (${it.bids}) and the average bid (${money(it.avgBid)}).</p>
      <div class="apply-row">
        <button class="btn primary" data-apply="${esc(it.id)}">Apply via FreelanceHub</button>
        <a class="btn" href="${esc(it.url)}" target="_blank" rel="noopener">View on Freelancer.com ↗</a>
        <button class="btn" data-lsave="${esc(it.id)}">${window.FH.isSaved(it.id) ? "★ Saved" : "☆ Save"}</button>
      </div>`);
  }

  function awardsTable(list) {
    if (!list.length) return `<p class="muted" style="font-size:13px">No contract awards have been published yet for this funding project.</p>`;
    return `<div class="table-wrap"><table class="awards">
      <thead><tr><th>Awarded</th><th>Contract</th><th>Winner</th><th>Contract value</th><th>Other bidders</th></tr></thead>
      <tbody>${list.map(a => `<tr>
        <td>${esc(a.awardDate || "—")}${a.duration ? `<br/><span class="muted">${esc(a.duration)}</span>` : ""}</td>
        <td>${esc((a.scope || "").slice(0, 160))}${a.reference ? `<br/><span class="idline">${esc(a.reference)}</span>` : ""}<br/><a href="${esc(a.url)}" target="_blank" rel="noopener">Award notice ↗</a></td>
        <td class="win">${a.winners.map(w => esc(w.name) + (w.country ? `<br/><span class="muted" style="font-weight:400">${esc(w.country)}</span>` : "")).join("<br/>")}</td>
        <td>${a.contractValueInr != null ? money(a.contractValueInr) : a.winners[0]?.amount != null ? esc(a.winners[0].currency + " " + a.winners[0].amount.toLocaleString("en-IN")) : "—"}</td>
        <td>${a.competitors}${a.otherBidders.length ? `<br/><span class="muted">${a.otherBidders.slice(0, 3).map(b => esc(b.name)).join(", ")}${a.otherBidders.length > 3 ? "…" : ""}</span>` : ""}</td>
      </tr>`).join("")}</tbody></table></div>`;
  }

  function tenderDetail(it, pastAwards) {
    const statusBadge = it.open === false ? `<span class="badge tag-closed">Closed</span>` : `<span class="badge tag-open">Open for bids</span>`;
    const own = it.awardedSameRef && pastAwards[0];
    return shell(it, `
      <span class="badge" style="--c:var(--t-enterprise)">${esc(it.category)}</span> ${statusBadge} <span class="badge soft">${esc(it.noticeType)}</span>
      <h2>${esc(it.title)}</h2>
      ${own ? `<p class="banner">🏆 This tender has been awarded to <b>${own.winners.map(w => esc(w.name)).join(", ")}</b>${own.contractValueInr != null ? ` for <b>${money(own.contractValueInr)}</b>` : ""}.</p>` : ""}
      ${facts([
        ["Notice ID", `<span class="idline">${esc(it.platformId)}</span>`],
        ["Bid reference no.", it.reference ? `<span class="idline">${esc(it.reference)}</span>` : null],
        ["Notice type", esc(it.noticeType)],
        ["Status", it.open === false ? "Closed" : "Open" + (it.closes ? " · " + daysLeft(it.closes) : "")],
        ["Published", fmtDate(it.posted)],
        ["Submission deadline", fmtDate(it.closes)],
        ["Category", esc(it.category)],
        ["Procurement method", esc(it.method || "")],
        ["Buyer", esc(it.organization || "")],
        ["Contact", it.contact ? esc(it.contact) : null],
        ["Buyer website", it.contactWeb ? `<a href="${esc(/^https?:/i.test(it.contactWeb) ? it.contactWeb : "https://" + it.contactWeb)}" target="_blank" rel="noopener">${esc(it.contactWeb)} ↗</a>` : null],
        ["Funding project", it.projectId ? `<a href="${esc(it.projectUrl)}" target="_blank" rel="noopener">${esc(it.projectId)}</a> · ${esc(it.projectName || "")}` : null],
        ["Country", esc(it.country || "India")],
        ["Estimated value", "Not a separate field. It's usually given in the notice text below or in the bidding document."]
      ])}
      ${it.noticeText && it.noticeText.length > 60 ? `<h4 class="sec">Notice text</h4><p class="desc">${esc(it.noticeText)}</p>` : ""}
      <h4 class="sec">Past winners on this project (${pastAwards.length})</h4>
      <p class="muted" style="margin:2px 0 8px;font-size:13px">Contracts already awarded under the same funding project (${esc(it.projectId || "")}), with the winning bidder, contract value and number of competing bidders.</p>
      ${awardsTable(pastAwards)}
      <div class="apply-row">
        <button class="btn primary" data-apply="${esc(it.id)}">Apply / track this tender</button>
        <a class="btn" href="${esc(it.url)}" target="_blank" rel="noopener">Official notice ↗</a>
        ${it.projectUrl ? `<a class="btn" href="${esc(it.projectUrl)}" target="_blank" rel="noopener">Funding project ↗</a>` : ""}
        <button class="btn" data-lsave="${esc(it.id)}">${window.FH.isSaved(it.id) ? "★ Saved" : "☆ Save"}</button>
      </div>
      <p class="muted" style="font-size:12px;margin-top:10px">Bids go to the buyer as the official notice instructs, usually through the state or central e-procurement portal named in the bidding document.</p>`);
  }

  let openSeq = 0;
  async function open(it) {
    const seq = ++openSeq;
    cache.set(it.id, it);
    detail.innerHTML = shell(it, `<h2>${esc(it.title)}</h2><div class="skeleton" style="height:260px;margin-top:12px"></div>`);
    if (!detail.open) detail.showModal();
    try {
      if (it.kind === "tender") {
        const d = await getJSON("/api/tenders?id=" + encodeURIComponent(it.platformId));
        if (seq !== openSeq) return;
        cache.set(it.id, d.item);
        detail.innerHTML = tenderDetail(d.item, d.pastAwards || []);
      } else {
        const d = await getJSON("/api/freelance?id=" + encodeURIComponent(it.platformId));
        if (seq !== openSeq) return;
        cache.set(it.id, d.item);
        detail.innerHTML = freelanceDetail(d.item);
      }
    } catch (e) {
      if (seq !== openSeq) return;
      // Fall back to the summary we already have.
      detail.innerHTML = it.kind === "tender" ? tenderDetail(it, []) : freelanceDetail(it);
      detail.querySelector(".modal-body").insertAdjacentHTML("afterbegin", `<p class="banner">⚠️ Couldn't load the full details (${esc(e.message)}). Showing the summary.</p>`);
    }
  }

  // ---------- Tiers (hero chips while on Live Freelance) ----------
  function renderTiers() {
    $("#tierChips").innerHTML = TIERS.map(t => {
      const n = fl.items.filter(it => it.max != null && it.max >= t.min && (it.min ?? 0) < t.max).length;
      return `<button class="tier ${fl.tier === t.id ? "on" : ""}" style="--c:var(--t-${t.id})" data-tier="${t.id}">
        <span class="count">${fl.loaded ? n : ""}</span><b>${t.name}</b><span>${inr(t.min)} – ${inr(t.max)}</span></button>`;
    }).join("");
  }
  function setTier(id) {
    fl.tier = fl.tier === id ? "" : id;
    $("#ltier").value = fl.tier;
    renderFl();
    if (fl.tier && flVisible().length < 12 && fl.offset < fl.total) loadFl(false);
  }

  // ---------- Events ----------
  TIERS.forEach(t => $("#ltier").add(new Option(`${t.name}: ${inr(t.min)} – ${inr(t.max)}`, t.id)));
  const debounce = (fn, ms = 400) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; };
  $("#lq").addEventListener("input", debounce(e => { fl.q = e.target.value.trim(); loadFl(true); }));
  $("#ltype").addEventListener("change", e => { fl.type = e.target.value; loadFl(true); });
  $("#ltier").addEventListener("change", e => { fl.tier = ""; setTier(e.target.value); });
  $("#lsort").addEventListener("change", e => { fl.sort = e.target.value; renderFl(); });
  $("#tsort").addEventListener("change", e => { tn.sort = e.target.value; renderTn(); });
  $("#asort").addEventListener("change", e => { ai.sort = e.target.value; renderAi(); });
  $("#aopen").addEventListener("change", e => { ai.open = e.target.checked; renderAi(); });
  $("#aq").addEventListener("input", debounce(e => { ai.q = e.target.value.trim(); renderAi(); }, 200));
  $("#asrc").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    document.querySelectorAll("#asrc button").forEach(x => x.classList.toggle("on", x === b));
    ai.src = b.dataset.src; renderAi();
  });
  $("#atopics").addEventListener("click", e => {
    const b = e.target.closest("[data-topic]"); if (!b) return;
    ai.topic = b.dataset.topic; renderAi();
  });
  $("#lmore").addEventListener("click", () => loadFl(false));
  $("#tq").addEventListener("input", debounce(e => { tn.q = e.target.value.trim(); loadTn(true); }));
  $("#tgroup").addEventListener("change", e => { tn.group = e.target.value; loadTn(true); });
  $("#topen").addEventListener("change", e => { tn.open = e.target.checked; renderTn(); });
  $("#tmore").addEventListener("click", () => loadTn(false));

  // Save toggles anywhere (capture phase so card click handlers don't also open the modal).
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-lsave]");
    if (!b) return;
    e.stopPropagation(); e.preventDefault();
    const it = cache.get(b.dataset.lsave) || (window.FHApply && window.FHApply.get(b.dataset.lsave));
    window.FH.toggleSave(b.dataset.lsave, it);
    if (b.closest("#detail") && it) b.textContent = window.FH.isSaved(it.id) ? "★ Saved" : "☆ Save";
  }, true);
  document.addEventListener("click", e => {
    const r = e.target.closest("[data-retry]");
    if (r) r.dataset.retry === "fl" ? loadFl(true) : r.dataset.retry === "ai" ? loadAi() : loadTn(true);
  });
  for (const id of ["#llist", "#tlist", "#alist"]) {
    const el = $(id);
    el.addEventListener("click", e => {
      if (e.target.closest("a, button")) return;
      const c = e.target.closest(".card"); if (c && cache.get(c.dataset.id)) open(cache.get(c.dataset.id));
    });
    el.addEventListener("keydown", e => {
      if (e.key !== "Enter") return;
      const c = e.target.closest(".card"); if (c && cache.get(c.dataset.id)) open(cache.get(c.dataset.id));
    });
  }

  function onView(v) {
    $("#tierChips").classList.toggle("hidden", ["tenders", "ai", "hub", "saved"].includes(v));
    if (v === "live" && !fl.loaded && !fl.loading) loadFl(true);
    if (v === "tenders" && !tn.loaded && !tn.loading) loadTn(true);
    if (v === "ai" && !ai.loaded && !ai.loading) loadAi();
  }
  function refreshSaveIcons() { if (fl.loaded) renderFl(); if (tn.loaded) renderTn(); if (ai.loaded) renderAi(); }

  window.FHLive = { card, open, renderTiers, setTier, onView, refreshSaveIcons, sortItems, get: id => cache.get(id) };
  window.FH.render();
  window.FH.showView("live");
})();
