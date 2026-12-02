// Projects posted on FreelanceHub.
// GET    /api/projects                -> all posted projects (public fields)
// GET    /api/projects?id=hub-...     -> one project
// POST   /api/projects  {title,...}   -> create; returns { item, manageKey } (key shown to the poster once)
// DELETE /api/projects?id=..&key=..   -> remove the project and its applications
const b = require("./_board");

module.exports = b.route({
  GET: async (req, res) => {
    if (req.query.id) {
      const p = await b.getProject(req.query.id);
      return p ? b.reply(res, 200, { item: b.publicProject(p) }) : b.reply(res, 404, { error: "Project not found" });
    }
    b.reply(res, 200, { items: await b.listProjects() }, "s-maxage=15, stale-while-revalidate=60");
  },
  POST: async (req, res) => b.reply(res, 201, await b.createProject(b.readBody(req))),
  DELETE: async (req, res) => {
    await b.deleteProject(req.query.id, req.headers["x-manage-key"] || req.query.key);
    b.reply(res, 200, { ok: true });
  }
});
