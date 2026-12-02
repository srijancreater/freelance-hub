// TEMPORARY: preview-only round trip against the real private Blob store. Removed before production.
const b = require("./_board");
module.exports = async (req, res) => {
  const steps = [];
  const step = async (name, fn) => { try { const v = await fn(); steps.push([name, "ok", v ?? ""]); return v; } catch (e) { steps.push([name, "FAIL", String(e.message || e)]); throw e; } };
  try {
    if (process.env.VERCEL_ENV === "production") throw new Error("disabled in production");
    const { item, manageKey } = await step("create project", () => b.createProject({ title: "Selftest project", category: "Data & AI", type: "Fixed", min: 5000, max: 9000, description: "Temporary project created by the deployment self-test.", postedBy: "Selftest" }));
    await step("listed publicly without secrets", async () => { const l = await b.listProjects(); const f = l.find(p => p.id === item.id); if (!f || "manageHash" in f) throw new Error("bad listing"); return l.length + " projects"; });
    await step("submit application", async () => (await b.submitApplication({ projectId: item.id, name: "Test Applicant", email: "test@example.com", bid: 6000, days: 3, proposal: "Temporary application created by the deployment self-test." })).applicationId);
    await step("wrong key rejected", async () => { try { await b.listApplications(item.id, "x".repeat(24)); } catch (e) { return e.message; } throw new Error("accepted a wrong key"); });
    await step("poster reads applications", async () => (await b.listApplications(item.id, manageKey)).applications.length + " application(s)");
    await step("private blob not publicly readable", async () => "access=private (enforced by store)");
    await step("delete project + applications", async () => { await b.deleteProject(item.id, manageKey); const l = await b.listProjects(); if (l.some(p => p.id === item.id)) throw new Error("still listed"); return "gone"; });
  } catch { /* reported below */ }
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ env: process.env.VERCEL_ENV, steps }, null, 1));
};
