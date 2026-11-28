// AI section: artificial-intelligence work from every live source, in one list.
// GET /api/ai -> { freelance: [...], tenders: [...] }
// Freelance: several AI searches on Freelancer.com, merged and de-duplicated.
// Tenders: AI / ML / analytics searches on World Bank-financed Indian tenders.
// Everything is re-checked against the AI keyword matcher so unrelated hits drop out.
const { getJSON, send, handler, inrPerUsd, isAI, htmlToText } = require("./_lib");
const fl = require("./freelance");
const tn = require("./tenders");

const FL_QUERIES = ["artificial intelligence", "machine learning", "AI", "chatbot", "LLM", "computer vision", "data science", "AI agent", "generative AI", "NLP"];
const TN_QUERIES = ["artificial intelligence", "machine learning", "AI", "AI based", "chatbot", "analytics", "computer vision", "natural language", "deep learning", "predictive", "intelligent", "generative AI"];
// In long notice text, only unambiguous AI phrases count (a bare "AI" could be noise there).
const STRONG_AI = /\b(artificial[- ]intelligence|machine[- ]learning|deep[- ]learning|ai[- ](based|enabled|driven|powered|tools?|models?|solutions?|analytics|chatbot)|computer[- ]vision|chat ?bots?|llms?|large language models?|generative ai|gen ?ai|natural[- ]language processing|nlp|neural networks?|predictive (analytics|models?|maintenance))\b/i;

// A notice-text match only counts when the tender itself is digital / data / technology work.
const DIGITAL = /\b(software|system|digital|data|analytics|it|ict|portal|platform|mis|e-?governance|technology|application|app|integrat\w*|cloud|cyber|dashboard|monitoring|imaging|surveillance|smart|automation|command (and|&) control)\b/i;
const NOT_AI = /\bno[- ]ai\b|\bwithout ai\b|\bnot ai\b/i;

module.exports = handler(async (req, res) => {
  const rate = await inrPerUsd();

  const flResults = await Promise.allSettled(FL_QUERIES.map(q => {
    const p = new URLSearchParams({ query: q, limit: "60", job_details: "true", compact: "true", sort_field: "time_updated" });
    return getJSON(`${fl.BASE}/active/?${p}`);
  }));
  const freelance = new Map();
  for (const r of flResults) {
    if (r.status !== "fulfilled") continue;
    for (const p of r.value.result.projects || []) {
      const it = fl.normalize(p, rate, false);
      const text = [it.title, ...it.skills].join(" ");
      if ((it.category === "Artificial Intelligence" || isAI(text)) && !NOT_AI.test(it.title)) freelance.set(it.id, it);
    }
  }

  const tnResults = await Promise.allSettled(TN_QUERIES.map(q => {
    const p = new URLSearchParams({
      format: "json", rows: "50", fl: tn.FIELDS + ",notice_text", qterm: q,
      project_ctry_name_exact: "India",
      notice_type_exact: "Invitation for Bids^Request for Expression of Interest",
      srt: "noticedate", order: "desc"
    });
    return getJSON(`${tn.API}?${p}`);
  }));
  const tenders = new Map();
  for (const r of tnResults) {
    if (r.status !== "fulfilled") continue;
    for (const n of r.value.procnotices || []) {
      const it = tn.normalize(n);
      const m = isAI(it.title) ? ["title"] : DIGITAL.test(it.title) ? htmlToText(n.notice_text).match(STRONG_AI) : null;
      if (m) { it.aiMatch = m[0]; tenders.set(it.id, it); }
    }
  }

  if (!freelance.size && !tenders.size && flResults.every(r => r.status === "rejected")) {
    throw new Error("All upstream sources failed");
  }
  send(res, 200, {
    freelance: [...freelance.values()],
    tenders: [...tenders.values()],
    inrPerUsd: rate,
    sources: ["Freelancer.com public API", "World Bank procurement notices API (India)"]
  }, 600);
});
