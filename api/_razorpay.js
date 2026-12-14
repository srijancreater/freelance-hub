// Server-only Razorpay helpers. Keys come from Vercel environment variables:
//   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET   (rzp_test_… while testing, rzp_live_… for real money)
//   FEATURE_PRICE_INR                      (optional, price to feature a project; default 499)
const crypto = require("crypto");

function keys() {
  const keyId = process.env.RAZORPAY_KEY_ID, keySecret = process.env.RAZORPAY_KEY_SECRET;
  return keyId && keySecret ? { keyId, keySecret } : null;
}
const auth = k => "Basic " + Buffer.from(`${k.keyId}:${k.keySecret}`).toString("base64");

async function rzp(k, path, init = {}) {
  const r = await fetch("https://api.razorpay.com/v1" + path, {
    ...init,
    headers: { "content-type": "application/json", authorization: auth(k), ...(init.headers || {}) },
    signal: AbortSignal.timeout(10000)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && d.error.description) || `Razorpay returned ${r.status}`);
  return d;
}

// amount in paise (₹1 = 100). notes are stored on Razorpay's side with the order.
const createOrder = (k, { amount, receipt, notes }) =>
  rzp(k, "/orders", { method: "POST", body: JSON.stringify({ amount, currency: "INR", receipt, notes }) });
const fetchOrder = (k, orderId) => rzp(k, "/orders/" + encodeURIComponent(orderId));

// Razorpay signs "order_id|payment_id" with the key secret.
function validSignature(keySecret, orderId, paymentId, signature) {
  if (!orderId || !paymentId || !signature) return false;
  const expected = crypto.createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const featurePriceInr = () => {
  const n = parseInt(process.env.FEATURE_PRICE_INR, 10);
  return Number.isFinite(n) && n >= 1 && n <= 100000 ? n : 499;
};

module.exports = { keys, createOrder, fetchOrder, validSignature, featurePriceInr };
