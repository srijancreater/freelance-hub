// Shared helpers for the live-data API routes.
const UA = "Mozilla/5.0 (compatible; FreelanceHub/1.0)";

async function getJSON(url, timeoutMs = 12000) {
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(timeoutMs) });
  if (!r.ok) throw new Error(`Upstream ${new URL(url).hostname} returned ${r.status}`);
  return r.json();
}

function send(res, status, body, cacheSeconds = 300) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  if (status === 200) res.setHeader("cache-control", `s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 4}`);
  res.end(JSON.stringify(body));
}

function handler(fn) {
  return async (req, res) => {
    try { await fn(req, res); }
    catch (e) { send(res, 502, { error: "Could not load live data right now. Please try again shortly.", detail: String(e.message || e) }); }
  };
}

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " ", apos: "'", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…", bull: "•", rupee: "₹" };
function htmlToText(html = "") {
  return String(html)
    .replace(/<\s*(br|\/p|\/div|\/li|\/h\d|\/tr)\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#?\w+);/g, (m, e) => ENT[e] ?? (e[0] === "#" ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : m))
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*/g, "\n\n")
    .trim();
}

// USD -> INR using Freelancer's published exchange rates (cached per instance for 6h).
let fx = { rate: 84, at: 0 };
async function inrPerUsd() {
  if (Date.now() - fx.at < 6 * 3600e3) return fx.rate;
  try {
    const d = await getJSON("https://www.freelancer.com/api/projects/0.1/currencies/", 6000);
    const inr = (d.result.currencies || []).find(c => c.code === "INR");
    if (inr && inr.exchange_rate > 0) fx = { rate: 1 / inr.exchange_rate, at: Date.now() };
  } catch { /* keep last known rate */ }
  return fx.rate;
}

const int = (v, d, lo, hi) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

// Matches artificial-intelligence work: AI, ML, LLMs, chatbots, computer vision, NLP, data science…
const AI_RE = /\b(a\.?i\.?|artificial[- ]intelligence|machine[- ]learning|deep[- ]learning|llms?|gpt[-\w]*|chat ?bots?|computer[- ]vision|nlp|natural[- ]language|neural[- ]networks?|generative|gen ?ai|data[- ]science|predictive[- ]analytics|openai|claude|gemini|langchain|ai[- ]?(powered|agents?|automation|integration|development|model)|prompt[- ]engineering|image[- ]recognition|speech[- ]recognition|ocr|recommendation[- ]engine)\b/i;
const isAI = text => AI_RE.test(text || "");

module.exports = { isAI, getJSON, send, handler, htmlToText, inrPerUsd, int };
