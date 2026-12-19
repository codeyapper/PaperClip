import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, call } from "./helpers.js";

let s;
before(async () => { s = await startServer(); });
after(() => s.close());

const signup = { name: "Test Student", email: "test@uni.edu", password: "Password123" };

test("register creates an account and returns a token without leaking the password", async () => {
  const { status, body } = await call(s.base, "/auth/register", { method: "POST", body: signup });
  assert.equal(status, 201);
  assert.ok(body.token);
  assert.equal(body.user.email, "test@uni.edu");
  assert.equal(JSON.stringify(body).includes("password"), false);
});

test("register rejects duplicates, bad emails and weak passwords", async () => {
  assert.equal((await call(s.base, "/auth/register", { method: "POST", body: signup })).status, 409);
  assert.equal((await call(s.base, "/auth/register", { method: "POST", body: { ...signup, email: "nope" } })).status, 400);
  assert.equal((await call(s.base, "/auth/register", { method: "POST", body: { ...signup, email: "b@uni.edu", password: "short" } })).status, 400);
  assert.equal((await call(s.base, "/auth/register", { method: "POST", body: { ...signup, email: "c@uni.edu", name: "" } })).status, 400);
});

test("login works with the right password and fails with a wrong one", async () => {
  const ok = await call(s.base, "/auth/login", { method: "POST", body: { email: "TEST@uni.edu", password: "Password123" } });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);
  const bad = await call(s.base, "/auth/login", { method: "POST", body: { email: "test@uni.edu", password: "wrong-password" } });
  assert.equal(bad.status, 401);
  assert.equal(bad.body.error, "Incorrect email or password.");
});

test("protected routes need a valid token", async () => {
  assert.equal((await call(s.base, "/me")).status, 401);
  assert.equal((await call(s.base, "/me", { token: "garbage" })).status, 401);
});

test("GET /me returns the profile and PUT /me edits it", async () => {
  const { body: { token } } = await call(s.base, "/auth/login", { method: "POST", body: { email: "test@uni.edu", password: "Password123" } });
  const me = await call(s.base, "/me", { token });
  assert.equal(me.body.name, "Test Student");
  assert.deepEqual(me.body.skills, []);

  const put = await call(s.base, "/me", { method: "PUT", token, body: { name: "Test Student", department: "Software Eng", semester: "4th", bio: "Hi", skills: ["JS", "SQL", "JS"] } });
  assert.equal(put.status, 200);
  assert.deepEqual(put.body.skills, ["JS", "SQL"]); // duplicates removed
  assert.equal(put.body.department, "Software Eng");
});

test("PUT /me refuses an email that belongs to someone else", async () => {
  await call(s.base, "/auth/register", { method: "POST", body: { name: "Other One", email: "other@uni.edu", password: "Password123" } });
  const { body: { token } } = await call(s.base, "/auth/login", { method: "POST", body: { email: "test@uni.edu", password: "Password123" } });
  assert.equal((await call(s.base, "/me", { method: "PUT", token, body: { email: "other@uni.edu" } })).status, 409);
});
