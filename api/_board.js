// FreelanceHub's own job board: projects posted here, and applications sent here.
// Stored in a PRIVATE Vercel Blob store (BLOB_READ_WRITE_TOKEN), readable only by these functions.
//   projects/<id>.json                 public project fields + a hash of the poster's manage key
//   applications/<projectId>/<id>.json applicant details (only the project's poster can read them)
const crypto = require("crypto");
const { put, get, list, del } = require("@vercel/blob");

const ACCESS = { access: "private" };
const MIN = 1000, MAX = 1000000000;
const TYPES = ["Fixed", "Hourly", "Tender"];

class InputError extends Error {}

// ---------- storage ----------
async function readJSON(pathname) {
  const r = await get(pathname, { ...ACCESS, useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return JSON.parse(await new Response(r.stream).text());
}
async function writeJSON(pathname, obj, overwrite = false) {
  await put(pathname, JSON.stringify(obj), { ...ACCESS, contentType: "application/json", addRandomSuffix: false, allowOverwrite: overwrite });
}
async function listAll(prefix) {
  const out = [];
  let cursor;
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    out.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

// ---------- validation helpers ----------
const str = (v, field, { min = 0, max = 200, required = false } = {}) => {
  const s = typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim();
  if (required && !s) throw new InputError(`${field} is required.`);
  if (s && s.length < min) throw new InputError(`${field} must be at least ${min} characters.`);
  if (s.length > max) throw new InputError(`${field} must be at most ${max} characters.`);
  return s;
};
const num = (v, field, lo, hi) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < lo || n > hi) throw new InputError(`${field} must be between ${lo.toLocaleString("en-IN")} and ${hi.toLocaleString("en-IN")}.`);
  return Math.round(n);
};
const newId = prefix => prefix + "-" + Date.now().toString(36) + crypto.randomBytes(4).toString("hex");
const sha256 = s => crypto.createHash("sha256").update(String(s)).digest("hex");
const safeEqual = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const validProjectId = id => /^hub-[a-z0-9]{8,30}$/.test(String(id || ""));

function publicProject(p, applications) {
  const { manageHash, featurePayments, ...pub } = p;
  return applications == null ? pub : { ...pub, applications };
}

// ---------- projects ----------
async function createProject(body) {
  if (body.website) throw new InputError("Rejected."); // honeypot field, invisible to people
  const min = num(body.min, "Minimum budget", MIN, MAX);
  const max = num(body.max, "Maximum budget", MIN, MAX);
  if (min > max) throw new InputError("Minimum budget can't be more than the maximum.");
  let closes = null;
  if (body.closes) {
    closes = Date.parse(body.closes);
    if (!Number.isFinite(closes) || closes < Date.now() - 86400e3 || closes > Date.now() + 366 * 86400e3)
      throw new InputError("Application deadline must be a date within the next year.");
    closes = closes + 86399e3; // end of that day
  }
  const type = TYPES.includes(body.type) ? body.type : "Fixed";
  const skills = String(body.skills || "").split(",").map(s => s.trim()).filter(Boolean).slice(0, 12).map(s => s.slice(0, 40));
  const manageKey = crypto.randomBytes(18).toString("base64url");
  const p = {
    id: newId("hub"),
    kind: "hub",
    source: "FreelanceHub",
    title: str(body.title, "Title", { min: 5, max: 120, required: true }),
    category: str(body.category, "Category", { max: 60, required: true }),
    type, min, max,
    duration: str(body.duration, "Duration", { max: 60 }),
    location: str(body.location, "Location", { max: 80 }) || "Remote",
    skills: skills.length ? skills : [str(body.category, "Category", { max: 40 })],
    description: str(body.description, "Description", { min: 20, max: 5000, required: true }),
    postedBy: str(body.postedBy, "Your name / company", { min: 2, max: 80, required: true }),
    posted: Date.now(),
    closes,
    manageHash: sha256(manageKey)
  };
  await writeJSON(`projects/${p.id}.json`, p);
  return { item: publicProject(p), manageKey };
}

async function getProject(id) {
  if (!validProjectId(id)) return null;
  return readJSON(`projects/${id}.json`);
}

async function listProjects() {
  const blobs = (await listAll("projects/"))
    .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))
    .slice(0, 300);
  const items = await Promise.all(blobs.map(b => readJSON(b.pathname).catch(() => null)));
  return items.filter(Boolean).map(p => publicProject(p));
}

async function checkKey(project, key) {
  if (!project || !key || !safeEqual(project.manageHash, sha256(key))) throw new InputError("That manage key doesn't match this project.");
}

async function deleteProject(id, key) {
  const p = await getProject(id);
  if (!p) throw new InputError("Project not found.");
  await checkKey(p, key);
  const apps = await listAll(`applications/${id}/`);
  await del([`projects/${id}.json`, ...apps.map(a => a.pathname)]);
}

// ---------- applications ----------
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;

async function submitApplication(body) {
  if (body.website) throw new InputError("Rejected."); // honeypot
  const project = await getProject(body.projectId);
  if (!project) throw new InputError("This project no longer exists.");
  if (project.closes && project.closes < Date.now()) throw new InputError("Applications for this project have closed.");
  const email = str(body.email, "Email", { max: 120, required: true });
  if (!EMAIL.test(email)) throw new InputError("Please enter a valid email address.");
  const phone = str(body.phone, "Phone", { max: 20 });
  if (phone && !/^[+\d][\d\s-]{6,19}$/.test(phone)) throw new InputError("Please enter a valid phone number.");
  const link = str(body.link, "Portfolio link", { max: 300 });
  if (link && !/^https?:\/\/\S+$/i.test(link)) throw new InputError("Portfolio link must start with http:// or https://");
  const a = {
    id: newId("app"),
    projectId: project.id,
    name: str(body.name, "Name", { min: 2, max: 80, required: true }),
    email, phone, link,
    bid: num(body.bid, "Your bid", 100, MAX),
    days: num(body.days, "Delivery time (days)", 1, 3650),
    proposal: str(body.proposal, "Proposal", { min: 30, max: 5000, required: true }),
    submittedAt: Date.now()
  };
  await writeJSON(`applications/${project.id}/${a.id}.json`, a);
  return { applicationId: a.id, project: publicProject(project) };
}

async function listApplications(projectId, key) {
  const project = await getProject(projectId);
  if (!project) throw new InputError("Project not found.");
  await checkKey(project, key);
  const blobs = await listAll(`applications/${projectId}/`);
  const apps = (await Promise.all(blobs.map(b => readJSON(b.pathname).catch(() => null)))).filter(Boolean);
  apps.sort((a, b) => b.submittedAt - a.submittedAt);
  return { project: publicProject(project), applications: apps };
}

// ---------- paid "Featured" listings (Razorpay) ----------
const rz = require("./_razorpay");
const FEATURE_DAYS = 30;

function featureInfo() {
  return { enabled: !!rz.keys(), priceInr: rz.featurePriceInr(), days: FEATURE_DAYS };
}

// Poster asks to feature their project: check the manage key, then create a
// Razorpay order whose notes carry the project id. Price is set here, never by the browser.
async function featureOrder(id, key) {
  const k = rz.keys();
  if (!k) throw new InputError("Payments are not set up yet.");
  const p = await getProject(id);
  if (!p) throw new InputError("Project not found.");
  await checkKey(p, key);
  const amount = rz.featurePriceInr() * 100;
  const order = await rz.createOrder(k, { amount, receipt: ("feat_" + p.id).slice(0, 40), notes: { projectId: p.id, purpose: "feature" } });
  return { orderId: order.id, amount: order.amount, keyId: k.keyId, priceInr: amount / 100, days: FEATURE_DAYS, title: p.title };
}

// After checkout: verify Razorpay's signature, then ask Razorpay for the order
// itself so the project id and the amount come from Razorpay, not the browser.
async function confirmFeature(body) {
  const k = rz.keys();
  if (!k) throw new InputError("Payments are not set up yet.");
  const orderId = String(body.razorpay_order_id || ""), paymentId = String(body.razorpay_payment_id || "");
  if (!rz.validSignature(k.keySecret, orderId, paymentId, body.razorpay_signature)) throw new InputError("Payment could not be verified.");
  const order = await rz.fetchOrder(k, orderId);
  const projectId = order.notes && order.notes.projectId;
  if (!order.notes || order.notes.purpose !== "feature" || !projectId) throw new InputError("This payment is not for a featured listing.");
  if (!(order.amount_paid >= order.amount)) throw new InputError("Payment is not complete yet.");
  const p = await getProject(projectId);
  if (!p) throw new InputError("Project not found.");
  const paid = Array.isArray(p.featurePayments) ? p.featurePayments : [];
  if (!paid.includes(paymentId)) {            // same payment confirmed twice extends only once
    const from = Math.max(Date.now(), p.featuredUntil || 0);
    p.featuredUntil = from + FEATURE_DAYS * 864e5;
    p.featurePayments = [...paid, paymentId].slice(-50);
    await writeJSON(`projects/${p.id}.json`, p, true);
  }
  return { ok: true, featuredUntil: p.featuredUntil, item: publicProject(p) };
}

// ---------- HTTP helpers ----------
function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try { return JSON.parse(req.body || "{}"); } catch { throw new InputError("Invalid request body."); }
}
function reply(res, status, body, cache = "no-store") {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", cache);
  res.end(JSON.stringify(body));
}
function route(handlers) {
  return async (req, res) => {
    const h = handlers[req.method];
    if (!h) { res.setHeader("allow", Object.keys(handlers).join(", ")); return reply(res, 405, { error: "Method not allowed" }); }
    try { await h(req, res); }
    catch (e) {
      if (e instanceof InputError) return reply(res, 400, { error: e.message });
      console.error(e);
      reply(res, 500, { error: "Something went wrong saving your request. Please try again." });
    }
  };
}

module.exports = {
  InputError, createProject, getProject, listProjects, deleteProject,
  submitApplication, listApplications, publicProject, readBody, reply, route,
  featureInfo, featureOrder, confirmFeature
};
