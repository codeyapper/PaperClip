
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, call, makeUser } from "./helpers.js";

let s, iman, sara;

before(async () => {
  s = await startServer();
  iman = makeUser(s.db, "Iman");
  sara = makeUser(s.db, "Sara");
});

after(() => s.close());

test("users can create, complete and delete their personal todos", async () => {
  const created = await call(s.base, "/personal-todos", {
    method: "POST",
    token: iman.token,
    body: { title: "Study Web Technology" },
  });

  assert.equal(created.status, 201);
  assert.equal(created.body.title, "Study Web Technology");
  assert.equal(created.body.completed, false);

  const id = created.body.id;

  const completed = await call(s.base, `/personal-todos/${id}`, {
    method: "PATCH",
    token: iman.token,
    body: { completed: true },
  });

  assert.equal(completed.status, 200);
  assert.equal(completed.body.completed, true);

  const deleted = await call(s.base, `/personal-todos/${id}`, {
    method: "DELETE",
    token: iman.token,
  });

  assert.equal(deleted.status, 204);

  const list = await call(s.base, "/personal-todos", {
    token: iman.token,
  });

  assert.deepEqual(list.body, []);
});

test("personal todos remain private to each user", async () => {
  await call(s.base, "/personal-todos", {
    method: "POST",
    token: iman.token,
    body: { title: "Private task" },
  });

  const imanTodos = await call(s.base, "/personal-todos", {
    token: iman.token,
  });

  const saraTodos = await call(s.base, "/personal-todos", {
    token: sara.token,
  });

  assert.equal(imanTodos.body.length, 1);
  assert.equal(saraTodos.body.length, 0);

  const id = imanTodos.body[0].id;

  const attempt = await call(s.base, `/personal-todos/${id}`, {
    method: "PATCH",
    token: sara.token,
    body: { completed: true },
  });

  assert.equal(attempt.status, 404);
});

test("personal todos reject empty titles and invalid completion values", async () => {
  const empty = await call(s.base, "/personal-todos", {
    method: "POST",
    token: iman.token,
    body: { title: "" },
  });

  assert.equal(empty.status, 400);

  const created = await call(s.base, "/personal-todos", {
    method: "POST",
    token: iman.token,
    body: { title: "Revise Java" },
  });

  const invalid = await call(s.base, `/personal-todos/${created.body.id}`, {
    method: "PATCH",
    token: iman.token,
    body: { completed: "yes" },
  });

  assert.equal(invalid.status, 400);
});
