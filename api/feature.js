// Paid "Featured" listings for projects posted on FreelanceHub, paid with Razorpay.
// GET  /api/feature                                   -> { enabled, priceInr, days }
// POST /api/feature {action:"order", projectId}       (header x-manage-key) -> Razorpay order for the poster to pay
// POST /api/feature {action:"confirm", razorpay_order_id, razorpay_payment_id, razorpay_signature}
//                                                      -> checks the payment with Razorpay, then features the project
const b = require("./_board");

module.exports = b.route({
  GET: async (req, res) => b.reply(res, 200, b.featureInfo()),
  POST: async (req, res) => {
    const body = b.readBody(req);
    if (body.action === "order") return b.reply(res, 200, await b.featureOrder(body.projectId, req.headers["x-manage-key"]));
    if (body.action === "confirm") return b.reply(res, 200, await b.confirmFeature(body));
    throw new b.InputError("Unknown action.");
  }
});
