import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, call, makeUser, makeProject } from "./helpers.js";

let s, lead, bob, cat, dan, projectId;
before(async () => {
  s = await startServer();
  [lead, bob, cat, dan] = ["Lead Person", "Bob Brown", "Cat Chen", "Dan Dole"].map((n) => makeUser(s.db, n));
  projectId = makeProject(s.db, lead.id, "Two Seat Team", 2); // lead + room for exactly one more
});
after(() => s.close());

const send = (user, id = projectId) => call(s.base, `/projects/${id}/join-requests`, { method: "POST", token: user.token, body: { note: "Let me in" } });

test("a student can request to join, but only once", async () => {
  assert.equal((await send(bob)).status, 201);
  assert.equal((await send(bob)).status, 409);
  assert.equal((await send(lead)).status, 409); // the lead is already on the team
  assert.equal((await send(bob, 9999)).status, 404);
});

test("the applicant and the team can see the request", async () => {
  const mine = await call(s.base, "/join-requests", { token: bob.token });
  const team = await call(s.base, "/join-requests", { token: lead.token });
  assert.equal(mine.body[0].applicantName, "Bob Brown");
  assert.equal(team.body[0].projectTitle, "Two Seat Team");
  assert.equal(team.body[0].status, "pending");
  assert.deepEqual((await call(s.base, "/join-requests", { token: cat.token })).body, []); // strangers see nothing
});

test("only the lead can answer, and accepting adds the member", async () => {
  const { body: [request] } = await call(s.base, "/join-requests", { token: lead.token });
  assert.equal((await call(s.base, `/join-requests/${request.id}`, { method: "PATCH", token: bob.token, body: { decision: "accepted" } })).status, 403);
  assert.equal((await call(s.base, `/join-requests/${request.id}`, { method: "PATCH", token: lead.token, body: { decision: "maybe" } })).status, 400);
  assert.equal((await call(s.base, `/join-requests/${request.id}`, { method: "PATCH", token: lead.token, body: { decision: "accepted" } })).status, 200);
  assert.equal((await call(s.base, `/join-requests/${request.id}`, { method: "PATCH", token: lead.token, body: { decision: "accepted" } })).status, 409); // already answered
  const mine = await call(s.base, "/projects/mine", { token: bob.token });
  assert.equal(mine.body[0].members.length, 2);
});

test("a full team refuses new requests, and a declined request adds nobody", async () => {
  assert.equal((await send(cat)).status, 409);
  const roomy = makeProject(s.db, lead.id, "Roomy Team", 4);
  const { body: made } = await send(dan, roomy);
  assert.equal((await call(s.base, `/join-requests/${made.id}`, { method: "PATCH", token: lead.token, body: { decision: "rejected" } })).status, 200);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM project_members WHERE project_id = ?").get(roomy).n, 1);
  assert.equal((await send(dan, roomy)).status, 201); // after a decision, a new request is allowed
});
