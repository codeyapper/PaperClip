import { openDb } from "../src/db/index.js";
import { createApp } from "../src/app.js";
import { signToken } from "../src/middleware/auth.js";

// Starts the real app on a random port with a throw-away in-memory database.
export async function startServer() {
  const db = openDb(":memory:");
  const app = createApp({ db, config: { corsOrigin: ["http://localhost"], rateLimit: false } });
  const server = await new Promise((resolve) => { const s = app.listen(0, "127.0.0.1", () => resolve(s)); });
  return { db, base: `http://127.0.0.1:${server.address().port}/api`, close: () => new Promise((r) => server.close(r)) };
}

// Calls the API like the browser would. Returns { status, body }.
export async function call(base, path, { method = "GET", body, token } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

// Test shortcuts that insert rows directly, so each test file only depends on its own routes.
export function makeUser(db, name, email = `${name.toLowerCase().replace(/\W+/g, ".")}@test.edu`) {
  const id = db.prepare("INSERT INTO users (email, password_hash, name) VALUES (?, 'x', ?)").run(email, name).lastInsertRowid;
  return { id, token: signToken(id), name };
}

export function makeProject(db, ownerId, title = "Test Project", teamSize = 3) {
  const due = new Date(Date.now() + 5 * 86400000).toISOString();
  const id = db.prepare("INSERT INTO projects (owner_id, title, team_size, due_date) VALUES (?,?,?,?)").run(ownerId, title, teamSize, due).lastInsertRowid;
  db.prepare("INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, 'Lead')").run(id, ownerId);
  db.prepare("INSERT INTO deadlines (project_id, title, due_date) VALUES (?, 'Final submission', ?)").run(id, due);
  return id;
}
