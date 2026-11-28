// Live freelance projects from Freelancer.com's public API.
// GET /api/freelance?q=react&type=fixed|hourly&offset=0  -> list
// GET /api/freelance?id=40839444                         -> full project detail
const { getJSON, send, handler, inrPerUsd, int } = require("./_lib");

const BASE = "https://www.freelancer.com/api/projects/0.1/projects";

function normalize(p, rate, full) {
  const toInr = v => (v == null ? null : p.currency?.code === "INR" ? Math.round(v) : Math.round(v * (p.currency?.exchange_rate || 1) * rate));
  const closes = p.time_submitted && p.bidperiod ? (p.time_submitted + p.bidperiod * 86400) * 1000 : null;
  const up = p.upgrades || {};
  return {
    id: "fl-" + p.id,
    platformId: String(p.id),
    source: "Freelancer.com",
    kind: "freelance",
    title: p.title,
    description: full ? p.description : p.preview_description,
    url: `https://www.freelancer.com/projects/${p.seo_url}`,
    type: p.type === "hourly" ? "Hourly" : "Fixed",
    currency: p.currency?.code,
    budgetOriginal: p.budget ? { min: p.budget.minimum, max: p.budget.maximum ?? null, sign: p.currency?.sign || "" } : null,
    min: toInr(p.budget?.minimum),
    max: toInr(p.budget?.maximum ?? p.budget?.minimum),
    bids: p.bid_stats?.bid_count ?? 0,
    avgBid: toInr(p.bid_stats?.bid_avg),
    skills: (p.jobs || []).map(j => j.name),
    category: p.jobs?.[0]?.category?.name || "Freelance",
    posted: (p.time_submitted || 0) * 1000,
    closes,
    status: p.frontend_project_status || p.status,
    location: p.local && p.location?.city ? `${p.location.city}, ${p.location.country?.name || ""}` : "Remote",
    flags: Object.entries({ Featured: up.featured, Urgent: up.urgent, Sealed: up.sealed, NDA: up.NDA, "Full-time": up.fulltime, Recruiter: up.qualified })
      .filter(([, v]) => v).map(([k]) => k),
    hourly: p.hourly_project_info ? { hoursPerWeek: p.hourly_project_info.commitment?.hours, interval: p.hourly_project_info.commitment?.interval } : null,
    language: p.language
  };
}

module.exports = handler(async (req, res) => {
  const rate = await inrPerUsd();
  const q = req.query;

  if (q.id) {
    const id = String(q.id).replace(/\D/g, "");
    if (!id) return send(res, 400, { error: "Invalid id" });
    const d = await getJSON(`${BASE}/${id}/?full_description=true&job_details=true&compact=true`);
    return send(res, 200, { item: normalize(d.result, rate, true), inrPerUsd: rate }, 120);
  }

  const offset = int(q.offset, 0, 0, 2000);
  const params = new URLSearchParams({ limit: "40", offset: String(offset), job_details: "true", compact: "true", sort_field: "time_updated" });
  if (q.q) params.set("query", String(q.q).slice(0, 100));
  if (q.type === "fixed" || q.type === "hourly") params.append("project_types[]", q.type);
  const d = await getJSON(`${BASE}/active/?${params}`);
  const items = (d.result.projects || []).map(p => normalize(p, rate, false));
  send(res, 200, { items, total: d.result.total_count, offset, inrPerUsd: rate, source: "Freelancer.com public API" });
});
module.exports.normalize = normalize;
module.exports.BASE = BASE;
