// Apply on FreelanceHub: jobs posted here (applications sent straight to the client),
// a guided apply flow for Freelancer.com projects and government tenders,
// and "My Applications" to track every application in one place.
(() => {
  "use strict";
  const { inr, esc, tierOf, ago, store } = window.FH;
  const $ = s => document.querySelector(s);
  const LS_APPS = "fh.myApplications", LS_KEYS = "fh.manageKeys", LS_PROFILE = "fh.applicantProfile";

  const fmtDate = ts => ts ? new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
  const daysLeft = ts => { if (!ts) return ""; const d = Math.ceil((ts - Date.now()) / 864e5); return d > 1 ? `${d} days left` : d === 1 ? "1 day left" : d === 0 ? "closes today" : "closed"; };
  const money = n => (n == null ? "—" : n < 1000 ? "₹" + Math.round(n) : inr(Math.round(n)));
  const budget = it => it.min == null ? "Budget not stated" : (it.max && it.max !== it.min ? `${money(it.min)} – ${money(it.max)}` : money(it.min)) + (it.type === "Hourly" ? " /hr" : "");
  async function api(url, opts = {}) {
    const r = await fetch(url, { ...opts, headers: { "content-type": "application/json", ...(opts.headers || {}) } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || `Request failed (${r.status})`);
    return d;
  }
  const sortItems = (list, key) => window.FHLive ? window.FHLive.sortItems(list, key) : list;

  // ---------- local state ----------
  let myApps = store.get(LS_APPS, {});            // id -> tracked application
  let keys = store.get(LS_KEYS, {});              // hub project id -> manage key
  const profile = () => store.get(LS_PROFILE, {});
  const saveApps = () => { store.set(LS_APPS, myApps); window.FH.render(); };
  const hub = { items: [], loaded: false, loading: false, error: "", q: "", sort: "newest" };
  const cache = new Map();

  const STATUSES = ["Proposal ready", "Applied", "Shortlisted", "Interview", "Won", "Lost", "Withdrawn"];
  function track(it, extra) {
    myApps[it.id] = {
      ...(myApps[it.id] || {}),
      id: it.id, kind: it.kind, title: it.title, source: it.source, platformId: it.platformId || it.id,
      url: it.url || null, closes: it.closes || null, min: it.min ?? null, max: it.max ?? null, type: it.type,
      updatedAt: Date.now(), ...extra
    };
    if (!myApps[it.id].createdAt) myApps[it.id].createdAt = Date.now();
    saveApps();
  }

  // ---------- proposal template ----------
  function proposalTemplate(it) {
    const p = profile();
    const skills = (it.skills || []).slice(0, 3).join(", ");
    return `Hi,\n\nI've read your brief for “${it.title}”${skills ? ` and have hands-on experience with ${skills}` : ""}.\n\nHow I'd approach it:\n1. \n2. \n3. \n\nRelevant past work: ${p.link || "(link to portfolio)"}\n\nI can start right away. Happy to answer any questions.\n\n${p.name || ""}`.trim();
  }

  // ---------- Apply modal ----------
  const modal = $("#applyModal");
  const header = it => {
    const t = it.max != null ? tierOf(it.max) : null;
    const where = it.kind === "hub" ? "Posted on FreelanceHub" : it.kind === "tender" ? `Govt tender · Notice ${esc(it.platformId)}` : `Freelancer.com · Project #${esc(it.platformId)}`;
    return `<button class="icon-btn close" data-aclose aria-label="Close">✕</button>
      ${t ? `<span class="badge" style="--c:var(--t-${t.id})">${t.name}</span> ` : ""}<span class="badge soft">${esc(it.type || "")}</span>
      <h2>Apply: ${esc(it.title)}</h2>
      <div class="idline">${where}</div>
      <div class="meta" style="margin:6px 0 4px">${it.min != null ? `<span>💰 ${budget(it)}</span>` : ""}${it.closes ? `<span>⏳ ${fmtDate(it.closes)} · ${daysLeft(it.closes)}</span>` : ""}${it.postedBy ? `<span>👤 ${esc(it.postedBy)}</span>` : ""}${it.organization ? `<span>🏛 ${esc(it.organization)}</span>` : ""}</div>`;
  };
  const shell = html => `<div class="modal-body" style="position:relative">${html}</div>`;

  function hubForm(it) {
    const p = profile(), prev = myApps[it.id];
    if (prev && prev.status !== "Proposal ready" && prev.applicationId) {
      return shell(header(it) + `<div class="callout ok">✅ You applied on ${fmtDate(prev.appliedAt)} (bid ${money(prev.bid)}, ${prev.days} days). The client has your proposal and contact details.</div>
        <div class="apply-row"><button class="btn" data-view-apps>Open My Applications</button><button class="btn ghost" data-aclose>Close</button></div>`);
    }
    const closed = it.closes && it.closes < Date.now();
    return shell(header(it) + (closed ? `<div class="callout">Applications for this project closed on ${fmtDate(it.closes)}.</div>` : `
      <div class="callout">📨 Applying here sends your proposal straight to the client who posted this project. Only that client can see your contact details.</div>
      <form class="apply-form" id="hubApplyForm" novalidate>
        <div class="row">
          <label>Full name<input name="name" required minlength="2" maxlength="80" value="${esc(p.name || "")}" autocomplete="name" /></label>
          <label>Email<input name="email" type="email" required maxlength="120" value="${esc(p.email || "")}" autocomplete="email" /></label>
        </div>
        <div class="row3">
          <label>Phone (optional)<input name="phone" type="tel" maxlength="20" value="${esc(p.phone || "")}" autocomplete="tel" /></label>
          <label>Your bid (₹)<input name="bid" type="number" required min="100" max="1000000000" value="${it.min ?? ""}" /></label>
          <label>Delivery (days)<input name="days" type="number" required min="1" max="3650" value="7" /></label>
        </div>
        <label>Portfolio / past work link (optional)<input name="link" type="url" maxlength="300" placeholder="https://" value="${esc(p.link || "")}" /></label>
        <label>Proposal<textarea name="proposal" rows="8" required minlength="30" maxlength="5000">${esc(proposalTemplate(it))}</textarea></label>
        <input name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" />
        <p class="error" id="applyError"></p>
        <div class="actions"><button type="button" class="btn ghost" data-aclose>Cancel</button><button type="submit" class="btn primary" id="applySubmit">Send application</button></div>
      </form>`));
  }

  function freelanceForm(it) {
    const prev = myApps[it.id] || {};
    return shell(header(it) + `
      <div class="callout">Freelancer.com only accepts bids from signed-in Freelancer.com accounts, so the final <b>Place bid</b> click happens there. Write and save your proposal here first. FreelanceHub copies it for you and keeps tracking it in <b>My Applications</b>.</div>
      <form class="apply-form" id="extApplyForm">
        <div class="row">
          <label>Your bid (₹)<input name="bid" type="number" min="100" value="${prev.bid ?? it.min ?? ""}" /></label>
          <label>Delivery (days)<input name="days" type="number" min="1" value="${prev.days ?? 7}" /></label>
        </div>
        <label>Proposal<textarea name="proposal" rows="9" maxlength="5000">${esc(prev.proposal || proposalTemplate(it))}</textarea></label>
        <ol class="steps">
          <li>Edit your proposal and click <b>Copy proposal & open Freelancer.com</b>.</li>
          <li>On Freelancer.com, sign in, paste the proposal, enter your bid and click <b>Place bid</b>.</li>
          <li>Come back and set the status in <b>My Applications</b>.</li>
        </ol>
        <p class="muted" id="copyNote" style="font-size:13px;margin:0"></p>
        <div class="apply-row">
          <button type="submit" class="btn primary">📋 Copy proposal & open Freelancer.com ↗</button>
          <button type="button" class="btn" data-ext-save>Save to My Applications</button>
        </div>
      </form>`);
  }

  function tenderForm(it) {
    const prev = myApps[it.id] || {};
    return shell(header(it) + `
      <div class="callout">Government e-tenders must be submitted by the bidder on the official e-procurement portal, with a registered account and a Digital Signature Certificate. FreelanceHub tracks the deadline and your preparation for you.</div>
      <dl class="facts">
        <dt>Notice ID</dt><dd class="idline">${esc(it.platformId)}</dd>
        ${it.reference ? `<dt>Bid reference no.</dt><dd class="idline">${esc(it.reference)}</dd>` : ""}
        <dt>Buyer</dt><dd>${esc(it.organization || "—")}</dd>
        <dt>Deadline</dt><dd>${fmtDate(it.closes)}${it.closes ? " · " + daysLeft(it.closes) : ""}</dd>
        <dt>Method</dt><dd>${esc(it.method || it.noticeType || "—")}</dd>
      </dl>
      <h4 class="sec">Bid checklist</h4>
      <ol class="steps">
        <li>Open the official notice and download the bidding document (RFB / RFP / EOI).</li>
        <li>Register on the e-procurement portal it names (CPPP, GeM or the state portal) if you haven't already.</li>
        <li>Get a Class 3 Digital Signature Certificate (DSC) for signing online bids.</li>
        <li>Check eligibility, then arrange the bid security / EMD and tender fee.</li>
        <li>Upload the technical and financial bids before the deadline, and keep the receipt.</li>
      </ol>
      <form class="apply-form" id="tenderForm" style="margin-top:12px">
        <label>Notes for this bid<textarea name="notes" rows="3" maxlength="2000" placeholder="EMD amount, pre-bid meeting date, documents pending…">${esc(prev.notes || "")}</textarea></label>
        <div class="apply-row">
          <button type="submit" class="btn primary">Track this tender & open the official notice ↗</button>
          <button type="button" class="btn" data-ext-save>Save to My Applications</button>
        </div>
      </form>`);
  }

  function openApply(it) {
    if (!it) return;
    cache.set(it.id, it);
    modal.dataset.id = it.id;
    modal.innerHTML = it.kind === "hub" ? hubForm(it) : it.kind === "tender" ? tenderForm(it) : freelanceForm(it);
    if (document.querySelector("#detail").open) document.querySelector("#detail").close();
    if (!modal.open) modal.showModal();
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch { /* ignore */ }
      ta.remove(); return ok;
    }
  }

  modal.addEventListener("click", e => {
    if (e.target === modal || e.target.closest("[data-aclose]")) return modal.close();
    if (e.target.closest("[data-view-apps]")) { modal.close(); window.FH.showView("saved"); return; }
    const it = cache.get(modal.dataset.id);
    if (e.target.closest("[data-ext-save]") && it) {
      const f = new FormData(e.target.closest("form"));
      track(it, it.kind === "tender" ? { status: myApps[it.id]?.status || "Preparing bid", notes: f.get("notes") || "" }
        : { status: myApps[it.id]?.status || "Proposal ready", bid: +f.get("bid") || null, days: +f.get("days") || null, proposal: f.get("proposal") || "" });
      modal.close(); renderMine();
    }
  });

  modal.addEventListener("submit", async e => {
    e.preventDefault();
    const form = e.target, it = cache.get(modal.dataset.id);
    if (!it) return;
    const f = Object.fromEntries(new FormData(form));

    if (form.id === "extApplyForm") {
      const ok = await copyText(f.proposal || "");
      track(it, { status: myApps[it.id]?.status && myApps[it.id].status !== "Proposal ready" ? myApps[it.id].status : "Proposal ready", bid: +f.bid || null, days: +f.days || null, proposal: f.proposal });
      $("#copyNote").textContent = ok ? "✓ Proposal copied. Paste it on Freelancer.com." : "Couldn't copy automatically. Select the proposal text and copy it.";
      window.open(it.url, "_blank", "noopener");
      renderMine();
      return;
    }
    if (form.id === "tenderForm") {
      track(it, { status: myApps[it.id]?.status || "Preparing bid", notes: f.notes || "" });
      window.open(it.url, "_blank", "noopener");
      modal.close(); renderMine();
      return;
    }
    if (form.id === "hubApplyForm") {
      const err = $("#applyError"), btn = $("#applySubmit");
      if (!form.checkValidity()) { err.textContent = "Please fill in your name, a valid email, your bid, delivery days and a proposal (at least 30 characters)."; form.reportValidity(); return; }
      btn.disabled = true; btn.textContent = "Sending…"; err.textContent = "";
      try {
        const d = await api("/api/applications", { method: "POST", body: JSON.stringify({ ...f, projectId: it.id }) });
        store.set(LS_PROFILE, { name: f.name, email: f.email, phone: f.phone, link: f.link });
        track(it, { status: "Applied", applicationId: d.applicationId, appliedAt: Date.now(), bid: +f.bid, days: +f.days, proposal: f.proposal });
        modal.innerHTML = shell(header(it) + `<div class="callout ok">✅ <b>Application sent.</b> ${esc(it.postedBy || "The client")} can now read your proposal and contact you at ${esc(f.email)}.</div>
          <div class="apply-row"><button class="btn primary" data-view-apps>Open My Applications</button><button class="btn ghost" data-aclose>Close</button></div>`);
        renderMine();
      } catch (ex) {
        err.textContent = ex.message; btn.disabled = false; btn.textContent = "Send application";
      }
    }
  });

  // ---------- Featured listings, paid with Razorpay ----------
  const isFeatured = it => !!(it.featuredUntil && it.featuredUntil > Date.now());
  let featureCfg = { enabled: false, priceInr: 499, days: 30 };
  api("/api/feature").then(c => { featureCfg = c; if (Object.keys(keys).length) renderMyProjects(); }).catch(() => {});
  function featureButton(p) {
    if (isFeatured(p)) return `<span class="badge feat" title="Shown at the top of Hub Jobs">⭐ Featured until ${fmtDate(p.featuredUntil)}</span>`;
    return featureCfg.enabled ? `<button class="btn sm" data-feature>⭐ Feature for ₹${featureCfg.priceInr} · ${featureCfg.days} days</button>` : "";
  }
  const loadRazorpay = () => new Promise(resolve => {
    if (window.Razorpay) return resolve(true);
    const sc = document.createElement("script");
    sc.src = "https://checkout.razorpay.com/v1/checkout.js";
    sc.onload = () => resolve(true); sc.onerror = () => resolve(false);
    document.body.appendChild(sc);
  });
  // Poster pays to pin their project to the top of Hub Jobs. The server sets the price
  // and only marks the project featured after Razorpay confirms the payment.
  async function payFeature(id, btn) {
    const label = btn.textContent; btn.disabled = true; btn.textContent = "Opening Razorpay…";
    const reset = () => { btn.disabled = false; btn.textContent = label; };
    try {
      if (!(await loadRazorpay())) throw new Error("Could not load Razorpay. Check your connection.");
      const o = await api("/api/feature", { method: "POST", headers: { "x-manage-key": keys[id] }, body: JSON.stringify({ action: "order", projectId: id }) });
      const rzp = new window.Razorpay({
        key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR",
        name: "FreelanceHub", description: `Feature “${o.title}” for ${o.days} days`.slice(0, 250),
        theme: { color: "#4f46e5" },
        handler: async resp => {
          btn.textContent = "Confirming payment…";
          try {
            const c = await api("/api/feature", { method: "POST", body: JSON.stringify({ action: "confirm", ...resp }) });
            cache.set(id, c.item);
            hub.items = hub.items.map(p => p.id === id ? c.item : p); renderHub(); renderMyProjects();
          } catch (ex) { alert(ex.message + " Payment ID: " + resp.razorpay_payment_id); reset(); }
        },
        modal: { ondismiss: reset }
      });
      rzp.on("payment.failed", r => alert("Payment failed: " + ((r.error && r.error.description) || "please try again")));
      rzp.open();
    } catch (ex) { alert(ex.message); reset(); }
  }

  // ---------- FreelanceHub jobs (posted here) ----------
  function hubCard(it) {
    cache.set(it.id, it);
    const t = tierOf(it.max), closed = it.closes && it.closes < Date.now();
    const on = window.FH.isSaved(it.id), applied = myApps[it.id]?.applicationId;
    const feat = isFeatured(it);
    return `<article class="card${feat ? " featured" : ""}" data-id="${esc(it.id)}" data-hub="1" tabindex="0">
      <div class="card-top"><span class="badge" style="--c:var(--t-${t.id})">${t.name}</span><span class="badge hub">FreelanceHub</span>${feat ? `<span class="badge feat">⭐ Featured</span>` : ""}</div>
      <h3>${esc(it.title)}</h3>
      <div class="budget">${budget(it)}</div>
      <div class="idline">FreelanceHub · ${esc(it.id)}</div>
      <div class="meta"><span>👤 ${esc(it.postedBy)}</span><span>📁 ${esc(it.category)}</span>${it.closes ? `<span>⏳ ${daysLeft(it.closes)}</span>` : ""}</div>
      <div class="skills">${(it.skills || []).slice(0, 4).map(s => `<span class="skill">${esc(s)}</span>`).join("")}</div>
      <div class="card-foot">
        <span class="muted">${ago(it.posted)}</span>
        <span class="card-actions"><button class="save ${on ? "on" : ""}" data-lsave="${esc(it.id)}" aria-label="Save">${on ? "★" : "☆"}</button>
        ${closed ? `<span class="badge tag-closed">Closed</span>` : `<button class="btn sm primary" data-apply="${esc(it.id)}">${applied ? "✓ Applied" : "Apply"}</button>`}</span>
      </div>
    </article>`;
  }
  function hubDetail(it) {
    cache.set(it.id, it);
    const d = $("#detail"), t = tierOf(it.max);
    d.innerHTML = `<div class="modal-body" style="position:relative">
      <button class="icon-btn close" data-close aria-label="Close">✕</button>
      <span class="badge" style="--c:var(--t-${t.id})">${t.name}</span> <span class="badge hub">Posted on FreelanceHub</span> <span class="badge soft">${esc(it.type)}</span>
      <h2>${esc(it.title)}</h2><div class="budget">${budget(it)}</div>
      <dl class="facts">
        <dt>Project ID</dt><dd class="idline">${esc(it.id)}</dd>
        <dt>Posted by</dt><dd>${esc(it.postedBy)}</dd>
        <dt>Budget</dt><dd>${budget(it)}</dd>
        <dt>Type</dt><dd>${esc(it.type)}</dd>
        <dt>Posted</dt><dd>${fmtDate(it.posted)}</dd>
        <dt>Applications close</dt><dd>${it.closes ? `${fmtDate(it.closes)} · ${daysLeft(it.closes)}` : "Open until filled"}</dd>
        <dt>Duration</dt><dd>${esc(it.duration || "Flexible")}</dd>
        <dt>Location</dt><dd>${esc(it.location || "Remote")}</dd>
        <dt>Category</dt><dd>${esc(it.category)}</dd>
        <dt>Skills</dt><dd>${(it.skills || []).map(esc).join(", ")}</dd>
      </dl>
      <h4 class="sec">Project details</h4><p class="desc">${esc(it.description)}</p>
      <div class="apply-row"><button class="btn primary" data-apply="${esc(it.id)}">${myApps[it.id]?.applicationId ? "✓ Applied" : "Apply on FreelanceHub"}</button></div>
    </div>`;
    if (!d.open) d.showModal();
  }
  function renderHub() {
    const st = $("#hstatus");
    if (hub.error && !hub.loaded) { $("#hlist").innerHTML = `<div class="empty">⚠️ ${esc(hub.error)}<br/><br/><button class="btn" data-hub-retry>Try again</button></div>`; st.textContent = ""; return; }
    if (!hub.loaded) { $("#hlist").innerHTML = Array.from({ length: 3 }, () => `<div class="skeleton"></div>`).join(""); st.textContent = ""; return; }
    let list = hub.items;
    if (hub.q) { const w = hub.q.toLowerCase().split(/\s+/); list = list.filter(it => { const t = [it.title, it.description, it.category, it.postedBy, ...(it.skills || [])].join(" ").toLowerCase(); return w.every(x => t.includes(x)); }); }
    list = sortItems(list, hub.sort);
    list = [...list.filter(isFeatured), ...list.filter(it => !isFeatured(it))]; // paid listings stay on top
    st.innerHTML = `<span class="live-dot"></span> ${hub.items.length} project${hub.items.length === 1 ? "" : "s"} posted on FreelanceHub · apply directly on this page`;
    $("#hlist").innerHTML = list.length ? list.map(hubCard).join("")
      : `<div class="empty">${hub.items.length ? "No FreelanceHub jobs match your search." : "No projects have been posted on FreelanceHub yet."}<br/><br/><button class="btn primary" data-post>+ Post the first project</button></div>`;
  }
  async function loadHub() {
    hub.loading = true; hub.error = ""; renderHub();
    try { hub.items = (await api("/api/projects")).items || []; hub.loaded = true; }
    catch (e) { hub.error = e.message; }
    hub.loading = false; renderHub();
  }
  $("#hq").addEventListener("input", e => { hub.q = e.target.value.trim(); renderHub(); });
  $("#hsort").addEventListener("change", e => { hub.sort = e.target.value; renderHub(); });
  $("#hlist").addEventListener("click", e => {
    if (e.target.closest("a, button")) return;
    const c = e.target.closest(".card"); if (c && cache.get(c.dataset.id)) hubDetail(cache.get(c.dataset.id));
  });

  // ---------- Post a project (to the server) ----------
  async function submitPost(form) {
    const err = $("#postError"), btn = $("#postSubmit");
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const f = Object.fromEntries(new FormData(form));
    if (+f.min > +f.max) { err.textContent = "Minimum budget can't be more than the maximum."; return; }
    btn.disabled = true; btn.textContent = "Publishing…"; err.textContent = "";
    try {
      const d = await api("/api/projects", { method: "POST", body: JSON.stringify(f) });
      keys[d.item.id] = d.manageKey; store.set(LS_KEYS, keys);
      hub.items.unshift(d.item); hub.loaded = true;
      const link = `${location.origin}/#manage=${d.item.id}.${d.manageKey}`;
      form.closest("dialog").close();
      $("#detail").innerHTML = `<div class="modal-body" style="position:relative">
        <button class="icon-btn close" data-close aria-label="Close">✕</button>
        <h2>✅ Your project is live</h2>
        <p>“${esc(d.item.title)}” is published on FreelanceHub. Freelancers can now apply to it right here.</p>
        <div class="callout"><b>Save your private manage link.</b> It's the only way to read applications on another device or browser:
          <div class="key-box" style="margin-top:8px">${esc(link)}</div>
          <div class="apply-row"><button class="btn" data-copy="${esc(link)}">📋 Copy link</button></div></div>
        <div class="apply-row"><button class="btn primary" data-view-mine>View applications</button><button class="btn" data-close>Done</button></div>
      </div>`;
      $("#detail").showModal();
      renderHub(); renderMine();
    } catch (ex) { err.textContent = ex.message; }
    btn.disabled = false; btn.textContent = "Publish";
  }

  // ---------- My Applications / Projects I posted ----------
  function renderMine() {
    const apps = Object.values(myApps).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    $("#myApps").innerHTML = apps.length ? apps.map(a => `
      <div class="app-row" data-app="${esc(a.id)}">
        <div>
          <h3>${esc(a.title)}</h3>
          <div class="meta">
            <span>${a.kind === "hub" ? "FreelanceHub" : a.kind === "tender" ? "Govt tender · " + esc(a.platformId) : "Freelancer.com · #" + esc(a.platformId)}</span>
            ${a.bid ? `<span>💰 bid ${money(a.bid)}${a.days ? " · " + a.days + " days" : ""}</span>` : ""}
            ${a.closes ? `<span>⏳ ${fmtDate(a.closes)} · ${daysLeft(a.closes)}</span>` : ""}
            <span>🕒 ${a.appliedAt ? "applied " + fmtDate(a.appliedAt) : "updated " + fmtDate(a.updatedAt)}</span>
          </div>
        </div>
        <div class="row-actions">
          <select data-status aria-label="Status">${(a.kind === "tender" ? ["Preparing bid", "Bid submitted", "Technically qualified", "Won", "Lost", "Withdrawn"] : STATUSES)
            .map(s => `<option ${s === a.status ? "selected" : ""}>${s}</option>`).join("")}</select>
          ${a.kind === "hub" && a.applicationId ? "" : `<button class="btn sm" data-reapply>${a.kind === "tender" ? "Checklist" : "Proposal"}</button>`}
          ${a.url ? `<a class="btn sm" href="${esc(a.url)}" target="_blank" rel="noopener">Open ↗</a>` : ""}
          <button class="btn sm ghost" data-remove title="Remove from list">✕</button>
        </div>
      </div>`).join("") : `<div class="empty">You haven't applied to anything yet. Press <b>Apply</b> on any project to get started.</div>`;
    renderMyProjects();
  }
  $("#myApps").addEventListener("change", e => {
    const row = e.target.closest("[data-app]"); if (!row || !e.target.matches("[data-status]")) return;
    myApps[row.dataset.app].status = e.target.value; myApps[row.dataset.app].updatedAt = Date.now(); saveApps();
  });
  $("#myApps").addEventListener("click", e => {
    const row = e.target.closest("[data-app]"); if (!row) return;
    const a = myApps[row.dataset.app];
    if (e.target.closest("[data-remove]")) { myApps = Object.fromEntries(Object.entries(myApps).filter(([k]) => k !== a.id)); saveApps(); renderMine(); }
    if (e.target.closest("[data-reapply]")) openApply(cache.get(a.id) || { ...a, skills: [] });
  });

  async function renderMyProjects() {
    const ids = Object.keys(keys), el = $("#myProjects");
    if (!ids.length) { el.innerHTML = `<div class="empty">Projects you post appear here with their applications. <button class="btn sm primary" data-post>+ Post a project</button></div>`; return; }
    el.innerHTML = ids.map(id => `<div class="app-row" data-mine="${esc(id)}"><div><h3>${esc(cache.get(id)?.title || id)}</h3><div class="meta"><span>Loading applications…</span></div></div></div>`).join("");
    for (const id of ids) {
      const row = el.querySelector(`[data-mine="${CSS.escape(id)}"]`);
      try {
        const d = await api(`/api/applications?projectId=${encodeURIComponent(id)}`, { headers: { "x-manage-key": keys[id] } });
        cache.set(id, d.project); applicantsCache.set(id, d.applications);
        row.innerHTML = `<div><h3>${esc(d.project.title)}</h3><div class="meta"><span>${budget(d.project)}</span><span>Posted ${fmtDate(d.project.posted)}</span>${d.project.closes ? `<span>⏳ ${daysLeft(d.project.closes)}</span>` : ""}</div></div>
          <div class="row-actions"><button class="btn sm primary" data-applicants>View applications (${d.applications.length})</button><button class="btn sm" data-manage-link>Manage link</button>${featureButton(d.project)}<button class="btn sm ghost" data-delete-project>Delete</button></div>`;
      } catch (e) {
        row.innerHTML = `<div><h3>${esc(id)}</h3><div class="meta"><span>⚠️ ${esc(e.message)}</span></div></div><div class="row-actions"><button class="btn sm ghost" data-forget>Remove</button></div>`;
      }
    }
  }
  const applicantsCache = new Map();
  function showApplicants(id) {
    const p = cache.get(id), apps = applicantsCache.get(id) || [];
    const d = $("#detail");
    d.innerHTML = `<div class="modal-body" style="position:relative"><button class="icon-btn close" data-close aria-label="Close">✕</button>
      <h2>Applications · ${esc(p.title)}</h2><p class="muted">${apps.length} application${apps.length === 1 ? "" : "s"}. Contact the freelancers you like directly by email or phone.</p>
      ${apps.length ? apps.map(a => `<div class="applicant">
        <h4>${esc(a.name)} · bid ${money(a.bid)} · ${a.days} days</h4>
        <div class="meta"><a href="mailto:${esc(a.email)}">${esc(a.email)}</a>${a.phone ? `<a href="tel:${esc(a.phone.replace(/\s/g, ""))}">${esc(a.phone)}</a>` : ""}${a.link ? `<a href="${esc(a.link)}" target="_blank" rel="noopener nofollow">Portfolio ↗</a>` : ""}<span>${fmtDate(a.submittedAt)}</span></div>
        <p class="desc" style="margin-top:8px">${esc(a.proposal)}</p></div>`).join("") : `<div class="empty">No applications yet. Share your project link to get more.</div>`}
    </div>`;
    if (!d.open) d.showModal();
  }
  $("#myProjects").addEventListener("click", async e => {
    const row = e.target.closest("[data-mine]"); if (!row) return;
    const id = row.dataset.mine;
    if (e.target.closest("[data-applicants]")) showApplicants(id);
    if (e.target.closest("[data-feature]")) payFeature(id, e.target.closest("[data-feature]"));
    if (e.target.closest("[data-manage-link]")) { const link = `${location.origin}/#manage=${id}.${keys[id]}`; const ok = await copyText(link); e.target.textContent = ok ? "✓ Link copied" : link; }
    if (e.target.closest("[data-forget]")) { keys = Object.fromEntries(Object.entries(keys).filter(([k]) => k !== id)); store.set(LS_KEYS, keys); renderMyProjects(); }
    if (e.target.closest("[data-delete-project]") && confirm("Delete this project and all its applications? This can't be undone.")) {
      try {
        await api(`/api/projects?id=${encodeURIComponent(id)}`, { method: "DELETE", headers: { "x-manage-key": keys[id] } });
        keys = Object.fromEntries(Object.entries(keys).filter(([k]) => k !== id)); store.set(LS_KEYS, keys);
        hub.items = hub.items.filter(p => p.id !== id); renderHub(); renderMyProjects();
      } catch (ex) { alert(ex.message); }
    }
  });

  // ---------- global wiring ----------
  // "Apply" buttons anywhere (capture phase so card handlers don't also fire).
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-apply]");
    if (b) {
      e.preventDefault(); e.stopPropagation();
      const id = b.dataset.apply;
      openApply(cache.get(id) || (window.FHLive && window.FHLive.get(id)));
      return;
    }
    if (e.target.closest("[data-post]")) { e.preventDefault(); $("#postBtn").click(); return; }
    if (e.target.closest("[data-hub-retry]")) { loadHub(); return; }
    if (e.target.closest("[data-view-mine]")) { $("#detail").close(); window.FH.showView("saved"); return; }
    const c = e.target.closest("[data-copy]");
    if (c) copyText(c.dataset.copy).then(ok => { c.textContent = ok ? "✓ Copied" : "Copy failed"; });
  }, true);

  // Manage link: #manage=<projectId>.<key> imports the key on this device.
  function importManageLink() {
    const m = location.hash.match(/^#manage=(hub-[a-z0-9]+)\.([A-Za-z0-9_-]{20,})$/);
    if (!m) return;
    keys[m[1]] = m[2]; store.set(LS_KEYS, keys);
    history.replaceState(null, "", location.pathname);
    window.FH.showView("saved");
  }

  window.FHApply = {
    open: openApply, card: hubCard, detail: hubDetail, get: id => cache.get(id), submitPost,
    count: () => Object.keys(myApps).length,
    onView(v) {
      if (v === "hub" && !hub.loaded && !hub.loading) loadHub();
      if (v === "saved") renderMine();
    }
  };
  renderMine();
  window.FH.render();
  importManageLink();
})();
