// Temporary: inspect upstream data shapes (allowlisted hosts only).
const ALLOW = ["www.freelancer.com", "search.worldbank.org", "www.contractsfinder.service.gov.uk"];
module.exports = async (req, res) => {
  const out = {};
  const urls = [].concat(req.query.u || []);
  await Promise.all(urls.map(async (u, i) => {
    try {
      if (!ALLOW.includes(new URL(u).hostname)) throw new Error("host not allowed");
      const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 FreelanceHub", Accept: "application/json" }, signal: AbortSignal.timeout(15000) });
      out[i] = { status: r.status, body: (await r.text()).slice(0, +(req.query.n || 6000)) };
    } catch (e) { out[i] = { error: String(e) }; }
  }));
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(out, null, 1));
};
