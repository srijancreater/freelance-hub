// Temporary: checks which upstream data sources are reachable from Vercel.
const SOURCES = {
  freelancer: "https://www.freelancer.com/api/projects/0.1/projects/active/?query=react&limit=2&full_description=true&job_details=true&user_details=true&user_country_details=true&user_reputation=true",
  wb_notices: "https://search.worldbank.org/api/v2/procnotices?format=json&rows=2&srce=both&countryshortname_exact=India",
  wb_awards: "https://finances.worldbank.org/resource/kdui-wcs3.json?$limit=2&borrower_country=India",
  cppp: "https://eprocure.gov.in/cppp/latestactivetendersnew/cpppdata",
  gem: "https://bidplus.gem.gov.in/all-bids",
  ukcf: "https://www.contractsfinder.service.gov.uk/Published/Notices/OCDS/Search?limit=1&stages=award"
};
module.exports = async (req, res) => {
  const only = req.query.s;
  const out = {};
  await Promise.all(Object.entries(SOURCES).filter(([k]) => !only || k === only).map(async ([k, u]) => {
    try {
      const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 FreelanceHub", Accept: "application/json,text/html" }, signal: AbortSignal.timeout(15000) });
      const t = await r.text();
      out[k] = { status: r.status, type: r.headers.get("content-type"), body: t.slice(0, only ? 12000 : 1500) };
    } catch (e) { out[k] = { error: String(e) }; }
  }));
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(out, null, 1));
};
