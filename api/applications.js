// Applications to projects posted on FreelanceHub.
// POST /api/applications {projectId,name,email,phone,bid,days,proposal,link} -> { applicationId }
// GET  /api/applications?projectId=..  (header x-manage-key) -> applications, for the project's poster only
const b = require("./_board");

module.exports = b.route({
  POST: async (req, res) => b.reply(res, 201, await b.submitApplication(b.readBody(req))),
  GET: async (req, res) => b.reply(res, 200, await b.listApplications(req.query.projectId, req.headers["x-manage-key"]))
});
