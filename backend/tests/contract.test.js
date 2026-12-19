// Checks that the REAL frontend api modules work against the REAL backend and return the shapes the views read.
// It loads frontend/js/services/*.js in Node, so it needs those files to exist (they do in the repo).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.js";

let s, api;
before(async () => {
  s = await startServer();
  const store = new Map(); // a tiny stand-in for the browser's localStorage
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) } });
  globalThis.PAPERCLIP_API_BASE = s.base;
  api = await import("../../frontend/js/services/api.js");
});
after(() => s.close());

test("signup, profile and login", async () => {
  assert.equal(api.isLoggedIn(), false);
  const ann = await api.register({ name: "Ann Alpha", email: "ann@uni.edu", password: "Password123" });
  assert.equal(api.isLoggedIn(), true);
  assert.equal(ann.name, "Ann Alpha");
  const updated = await api.updateUserProfile({ name: "Ann Alpha", email: "ann@uni.edu", department: "CS", semester: "6th", bio: "Hi", skills: ["JS", "SQL"] });
  assert.deepEqual(updated.skills, ["JS", "SQL"]);
  assert.equal((await api.getCurrentUser()).department, "CS");
});

test("projects have the shape the views read", async () => {
  const p = await api.createProject({ title: "Contract Project", field: "Web", description: "d", skillsNeeded: ["HTML"], teamSize: "3", initialTasks: ["First task"] });
  assert.ok(p.due instanceof Date);
  assert.equal(typeof p.progress, "number");
  assert.deepEqual(p.memberInitials, ["AA"]);
  assert.equal(p.members[0].role, "Lead");
  assert.equal(typeof p.statusLabel, "string");
  const [mine] = await api.getMyProjects();
  assert.equal(mine.id, p.id);
  assert.equal((await api.getProject(p.id)).title, "Contract Project");
  assert.ok((await api.getProjects()).some((x) => x.id === p.id));
});

test("join request flow between two students", async () => {
  const [project] = await api.getMyProjects();
  const annToken = localStorage.getItem("paperclipToken");
  await api.register({ name: "Bo Beta", email: "bo@uni.edu", password: "Password123" });
  const sent = await api.requestToJoinProject(project.id, "Please!");
  assert.equal(sent.status, "pending");
  assert.equal(await api.requestToJoinProject(project.id), null); // the views rely on null for "not allowed"
  const [mineReq] = await api.getJoinRequests();
  assert.deepEqual(Object.keys(mineReq).sort(), ["applicantId", "applicantName", "applicantSkills", "id", "note", "projectId", "projectTitle", "status"]);

  localStorage.setItem("paperclipToken", annToken); // log back in as Ann (the lead)
  const [req] = await api.getJoinRequests();
  await api.respondToJoinRequest(req.id, "accepted");
  assert.equal((await api.getMyProjects())[0].members.length, 2);
});

test("tasks, deadlines, activity and the assistant", async () => {
  const [project] = await api.getMyProjects();
  const added = await api.addTask({ projectId: project.id, title: "Write docs", assignee: "Ann Alpha", due: "In 4 days" });
  assert.deepEqual(Object.keys(added).sort(), ["assignee", "done", "due", "id", "projectId", "status", "title"]);
  assert.equal((await api.updateTaskStatus(added.id, "progress")).status, "progress");
  assert.equal((await api.setTaskDone(added.id, true)).done, true);
  assert.equal((await api.getTasks(project.id)).length, 2);
  assert.ok((await api.getTasks()).length >= 2);

  const [deadline] = await api.getDeadlines();
  assert.ok(deadline.due instanceof Date);
  assert.ok(deadline.bar && deadline.project);
  const [item] = await api.getActivity();
  assert.equal(typeof item.time, "string");
  const bp = await api.requestBlueprint("Mobile study planner app");
  assert.equal(bp.field, "Mobile");
  assert.ok(Array.isArray(bp.tasks));
});

test("a bad token is rejected and cleared", async () => {
  localStorage.setItem("paperclipToken", "not-a-real-token");
  await assert.rejects(() => api.getProjects(), (err) => err.status === 401);
  assert.equal(api.isLoggedIn(), false);
});
