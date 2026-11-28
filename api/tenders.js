// Live government tenders: World Bank-financed procurement in India
// (state & central agencies), from the World Bank procurement notices API.
// GET /api/tenders?q=software&offset=0        -> open invitations (IFB / EOI)
// GET /api/tenders?id=OP00473843               -> full notice + past winners on the same project
const { getJSON, send, handler, htmlToText, inrPerUsd, int } = require("./_lib");

const API = "https://search.worldbank.org/api/v2/procnotices";
const GROUPS = { CW: "Civil Works", GO: "Goods", CS: "Consulting Services", NC: "Non-consulting Services" };
const FIELDS = "id,notice_type,noticedate,submission_deadline_date,project_ctry_name,project_id,project_name,bid_reference_no,bid_description,procurement_group,procurement_method_name,contact_organization,contact_name,contact_address,contact_email,contact_phone_no,contact_web_url,notice_lang_name,notice_status";

const detailUrl = id => `https://projects.worldbank.org/en/projects-operations/procurement-detail/${id}`;
const projectUrl = pid => `https://projects.worldbank.org/en/projects-operations/project-detail/${pid}`;

function normalize(n) {
  const deadline = n.submission_deadline_date ? Date.parse(n.submission_deadline_date) : null;
  return {
    id: "wb-" + n.id,
    platformId: n.id,
    reference: n.bid_reference_no || null,
    source: "World Bank procurement (India)",
    kind: "tender",
    noticeType: n.notice_type,
    title: (n.bid_description || n.project_name || "").replace(/\s+/g, " ").trim(),
    projectId: n.project_id,
    projectName: n.project_name,
    projectUrl: n.project_id ? projectUrl(n.project_id) : null,
    url: detailUrl(n.id),
    category: GROUPS[n.procurement_group] || n.procurement_group || "Procurement",
    method: n.procurement_method_name,
    country: n.project_ctry_name,
    organization: n.contact_organization || null,
    contact: [n.contact_name, n.contact_address, n.contact_email, n.contact_phone_no].filter(Boolean).join(" · ") || null,
    contactWeb: n.contact_web_url || null,
    posted: n.noticedate ? Date.parse(n.noticedate) : null,
    closes: deadline,
    open: deadline ? deadline >= Date.now() - 86400e3 : null,
    type: "Tender"
  };
}

// Pulls winners, prices and competing bidders out of a Contract Award notice.
function parseAward(n, rate) {
  const html = String(n.notice_text || "");
  const sectionAfter = (label, stops) => {
    const i = html.search(new RegExp(label, "i"));
    if (i < 0) return "";
    const rest = html.slice(i + label.length);
    const ends = stops.map(s => rest.search(new RegExp(s, "i"))).filter(x => x >= 0);
    return ends.length ? rest.slice(0, Math.min(...ends)) : rest;
  };
  const bidderRe = /<b>\s*([^<]+?)\s*\((\d+)\)\s*<\/b>([\s\S]*?)(?=<b>[^<]+?\(\d+\)\s*<\/b>|$)/g;
  const parseBidders = sec => [...sec.matchAll(bidderRe)].map(m => {
    const body = m[3];
    const price = body.match(/Signed Contract price\s*(?:<[^>]+>\s*)*([A-Z]{3})\s*([\d,.]+)/i)
      || body.match(/Evaluated Bid Price\s*(?:<[^>]+>\s*)*([A-Z]{3})\s*([\d,.]+)/i);
    const country = body.match(/Country:\s*([^<]+)/i);
    return {
      name: htmlToText(m[1]),
      country: country ? country[1].trim() : null,
      currency: price ? price[1] : null,
      amount: price ? parseFloat(price[2].replace(/,/g, "")) : null
    };
  });
  const dedupe = list => Object.values(list.reduce((m, b) => {
    const k = b.name.toUpperCase();
    m[k] = m[k] ? { ...m[k], country: m[k].country || b.country, currency: m[k].currency || b.currency, amount: m[k].amount ?? b.amount } : b;
    return m;
  }, {}));
  const winners = dedupe(parseBidders(sectionAfter("Awarded Bidder\\(s\\):", ["Evaluated Bidder", "Rejected Bidder"])));
  const evaluated = parseBidders(sectionAfter("Evaluated Bidder\\(s\\):", ["Rejected Bidder", "Awarded Bidder"]));
  const rejected = parseBidders(sectionAfter("Rejected Bidder\\(s\\):", ["Evaluated Bidder", "Awarded Bidder"]));
  const date = html.match(/Date Notification of Award Issued[\s\S]*?(\d{4}\/\d{2}\/\d{2})/i);
  const dur = html.match(/Duration of Contract\s*<\/b>\s*(?:<br\s*\/?>\s*)+([^<]+)/i);
  const scope = html.match(/Scope of Contract:\s*<\/b>\s*(?:<span[^>]*>)?([\s\S]*?)<\/span>/i);
  const w = winners[0];
  const inr = w && w.amount != null ? (w.currency === "INR" ? w.amount : w.currency === "USD" ? w.amount * rate : null) : null;
  return {
    noticeId: n.id,
    url: detailUrl(n.id),
    reference: n.bid_reference_no || null,
    scope: scope ? htmlToText(scope[1]) : (n.bid_description || "").trim(),
    awardDate: date ? date[1].replace(/\//g, "-") : null,
    duration: dur ? dur[1].trim() : null,
    winners,
    contractValueInr: inr != null ? Math.round(inr) : null,
    competitors: evaluated.filter(b => !winners.some(x => x.name === b.name)).length + rejected.length,
    otherBidders: [...evaluated.filter(b => !winners.some(x => x.name === b.name)), ...rejected].slice(0, 8)
  };
}

module.exports = handler(async (req, res) => {
  const q = req.query;
  const rate = await inrPerUsd();

  if (q.id) {
    const id = String(q.id).replace(/[^A-Za-z0-9]/g, "");
    const d = await getJSON(`${API}?format=json&rows=1&id=${id}&fl=${FIELDS},notice_text`);
    const n = (d.procnotices || [])[0];
    if (!n) return send(res, 404, { error: "Notice not found" });
    const item = normalize(n);
    item.noticeText = htmlToText(n.notice_text).slice(0, 8000);

    let pastAwards = [];
    if (n.project_id) {
      const a = await getJSON(`${API}?format=json&rows=40&project_id=${encodeURIComponent(n.project_id)}&notice_type_exact=Contract%20Award&srt=noticedate&order=desc&fl=id,project_id,bid_reference_no,bid_description,notice_text,noticedate`).catch(() => ({ procnotices: [] }));
      pastAwards = (a.procnotices || [])
        .filter(x => x.project_id === n.project_id) // safety: only awards under this exact funding project
        .map(x => parseAward(x, rate)).filter(x => x.winners.length).slice(0, 25);
      // If this notice itself was awarded, surface it first.
      const own = pastAwards.findIndex(x => item.reference && x.reference === item.reference);
      if (own > 0) pastAwards.unshift(...pastAwards.splice(own, 1));
      item.awardedSameRef = own >= 0;
    }
    return send(res, 200, { item, pastAwards, inrPerUsd: rate }, 600);
  }

  const offset = int(q.offset, 0, 0, 5000);
  const params = new URLSearchParams({
    format: "json", rows: "30", os: String(offset), fl: FIELDS,
    project_ctry_name_exact: "India",
    notice_type_exact: "Invitation for Bids^Request for Expression of Interest",
    srt: "noticedate", order: "desc"
  });
  if (q.q) params.set("qterm", String(q.q).slice(0, 100));
  if (GROUPS[q.group]) params.set("procurement_group_exact", q.group);
  const d = await getJSON(`${API}?${params}`);
  const items = (d.procnotices || []).map(normalize);
  send(res, 200, { items, total: parseInt(d.total, 10) || items.length, offset, source: "World Bank procurement notices API" }, 600);
});
module.exports.normalize = normalize;
module.exports.API = API;
module.exports.FIELDS = FIELDS;
