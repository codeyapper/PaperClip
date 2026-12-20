import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, call, makeUser } from "./helpers.js";

let s, ana, ben;
before(async () => { s = await startServer(); ana = makeUser(s.db, "Ana Lopez"); ben = makeUser(s.db, "Ben Carter"); });
after(() => s.close());

test("creating a project makes the creator its Lead, with tasks and a deadline", async () => {
  const { status, body } = await call(s.base, "/projects", { method: "POST", token: ana.token, body: { title: "Campus Map", field: "Mobile", description: "Maps", skillsNeeded: ["Flutter", "Dart"], teamSize: 3, initialTasks: ["Sketch screens", "Pick stack"] } });
  assert.equal(status, 201);
  assert.equal(body.ownerId, ana.id);
  assert.equal(body.members[0].role, "Lead");
  assert.equal(body.members[0].initials, "AL");
  assert.deepEqual(body.skillsNeeded, ["Flutter", "Dart"]);
  assert.equal(body.statusLabel, "Planning");
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM tasks WHERE project_id = ?").get(body.id).n, 2);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM deadlines WHERE project_id = ?").get(body.id).n, 1);
});

test("project input is validated", async () => {
  assert.equal((await call(s.base, "/projects", { method: "POST", token: ana.token, body: { title: "ab" } })).status, 400);
  assert.equal((await call(s.base, "/projects", { method: "POST", token: ana.token, body: { title: "Valid title", teamSize: 99 } })).status, 400);
  assert.equal((await call(s.base, "/projects", { method: "POST", body: { title: "Valid title" } })).status, 401);
});

test("explore lists everything, mine lists only my projects, one project can be fetched", async () => {
  const all = await call(s.base, "/projects", { token: ben.token });
  const mine = await call(s.base, "/projects/mine", { token: ben.token });
  assert.ok(all.body.length >= 1);
  assert.equal(mine.body.length, 0);
  const one = await call(s.base, `/projects/${all.body[0].id}`, { token: ben.token });
  assert.equal(one.body.title, "Campus Map");
  assert.equal((await call(s.base, "/projects/9999", { token: ben.token })).status, 404);
  assert.equal((await call(s.base, "/projects/abc", { token: ben.token })).status, 400);
});

test("only the owner can edit or delete a project", async () => {
  const { body: p } = await call(s.base, "/projects", { method: "POST", token: ana.token, body: { title: "Edit Me Now", initialTasks: ["Test cascade task"] } });  assert.equal((await call(s.base, `/projects/${p.id}`, { method: "PUT", token: ben.token, body: { title: "Hacked title" } })).status, 403);
  const edit = await call(s.base, `/projects/${p.id}`, { method: "PUT", token: ana.token, body: { title: "Edited Title", status: "progress" } });
  assert.equal(edit.body.title, "Edited Title");
  assert.equal(edit.body.statusLabel, "In progress");
  assert.equal((await call(s.base, `/projects/${p.id}`, { method: "DELETE", token: ben.token })).status, 403);
  assert.equal((await call(s.base, `/projects/${p.id}`, { method: "DELETE", token: ana.token })).status, 204);
    assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM tasks WHERE project_id = ?").get(p.id).n, 0);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM deadlines WHERE project_id = ?").get(p.id).n, 0);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM project_members WHERE project_id = ?").get(p.id).n, 0);
  assert.equal((await call(s.base, `/projects/${p.id}`, { token: ana.token })).status, 404);
});
