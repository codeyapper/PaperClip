import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, call, makeUser, makeProject } from "./helpers.js";
import { SELECT_PROJECT, shapeProjects } from "../src/utils/shape.js";

let s, lead, member, outsider, projectId;
before(async () => {
  s = await startServer();
  [lead, member, outsider] = ["Lena Lead", "Mo Member", "Olly Outsider"].map((n) => makeUser(s.db, n));
  projectId = makeProject(s.db, lead.id, "Workspace Test");
  s.db.prepare("INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, 'Member')").run(projectId, member.id);
});
after(() => s.close());

const add = (user, body) => call(s.base, `/projects/${projectId}/tasks`, { method: "POST", token: user.token, body });

test("team members can add tasks; outsiders and bad input are refused", async () => {
  const { status, body } = await add(member, { title: "Write tests", assignee: "Mo Member", due: "Friday" });
  assert.equal(status, 201);
  assert.deepEqual({ title: body.title, assignee: body.assignee, due: body.due, status: body.status, done: body.done }, { title: "Write tests", assignee: "Mo Member", due: "Friday", status: "pending", done: false });
  assert.equal((await add(outsider, { title: "Sneaky" })).status, 403);
  assert.equal((await add(member, { title: "" })).status, 400);
});

test("moving a task between columns updates its status, progress and the activity feed", async () => {
  const { body: [task] } = await call(s.base, "/tasks", { token: member.token });
  const done = await call(s.base, `/tasks/${task.id}`, { method: "PATCH", token: member.token, body: { status: "completed" } });
  assert.equal(done.body.done, true);
  assert.equal((await call(s.base, `/tasks/${task.id}`, { method: "PATCH", token: member.token, body: { status: "flying" } })).status, 400);
  assert.equal((await call(s.base, `/tasks/${task.id}`, { method: "PATCH", token: outsider.token, body: { status: "pending" } })).status, 403);
  // read the project straight from the database, so this test does not depend on the projects routes
  const [project] = shapeProjects(s.db, s.db.prepare(`${SELECT_PROJECT} WHERE p.id = ?`).all(projectId));
  assert.equal(project.progress, 100);
  const feed = (await call(s.base, "/activity", { token: lead.token })).body;
  assert.ok(feed.some((a) => a.text.includes("Completed task 'Write tests'")));
  assert.equal(feed[0].time, "Just now");
});

test("task lists are limited to my projects and can be filtered", async () => {
  assert.deepEqual((await call(s.base, "/tasks", { token: outsider.token })).body, []);
  const other = makeProject(s.db, lead.id, "Another One");
  await call(s.base, `/projects/${other}/tasks`, { method: "POST", token: lead.token, body: { title: "Other task" } });
  assert.equal((await call(s.base, "/tasks", { token: lead.token })).body.length, 2);
  assert.equal((await call(s.base, `/tasks?projectId=${other}`, { token: lead.token })).body.length, 1);
});

test("only the lead can delete tasks", async () => {
  const { body: [task] } = await call(s.base, "/tasks", { token: member.token });
  assert.equal((await call(s.base, `/tasks/${task.id}`, { method: "DELETE", token: member.token })).status, 403);
  assert.equal((await call(s.base, `/tasks/${task.id}`, { method: "DELETE", token: lead.token })).status, 204);
});

test("deadlines come only from my projects and carry a colour bar", async () => {
  const mine = (await call(s.base, "/deadlines", { token: member.token })).body;
  assert.equal(mine[0].project, "Workspace Test");
  assert.match(mine[0].bar, /^var\(--/);
  assert.deepEqual((await call(s.base, "/deadlines", { token: outsider.token })).body, []);
});

test("the assistant turns an idea into a blueprint", async () => {
  const { status, body } = await call(s.base, "/assistant/blueprint", { method: "POST", token: lead.token, body: { prompt: "Smart university attendance system" } });
  assert.equal(status, 200);
  assert.equal(body.field, "AI & Vision");
  assert.equal(body.tasks.length, 5);
  assert.equal((await call(s.base, "/assistant/blueprint", { method: "POST", token: lead.token, body: { prompt: "" } })).status, 400);
  assert.equal((await call(s.base, "/nothing-here", { token: lead.token })).status, 404);
});
