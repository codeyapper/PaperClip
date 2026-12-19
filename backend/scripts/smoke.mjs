// A quick live check of a RUNNING backend (local or deployed).
//   Local:     npm run smoke
//   Deployed:  API=https://your-api.onrender.com/api npm run smoke
const base = process.env.API || "http://localhost:4000/api";
let failed = 0;

async function step(name, fn) {
  try { await fn(); console.log(`PASS  ${name}`); }
  catch (err) { failed++; console.log(`FAIL  ${name}: ${err.message}`); }
}
const call = async (path, options = {}) => {
  const res = await fetch(base + path, { ...options, headers: { "Content-Type": "application/json", ...options.headers } });
  return { status: res.status, body: await res.json().catch(() => null) };
};
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

console.log(`Checking ${base}\n`);
let token;
await step("health endpoint answers", async () => { const r = await call("/health"); expect(r.status === 200 && r.body.status === "ok", `status ${r.status}`); });
await step("protected route refuses a visitor", async () => { const r = await call("/projects"); expect(r.status === 401, `expected 401, got ${r.status}`); });
await step("demo login works (needs SEED_DEMO=true)", async () => {
  const r = await call("/auth/login", { method: "POST", body: JSON.stringify({ email: "eman@demo.edu", password: "Password123" }) });
  expect(r.status === 200 && r.body.token, `status ${r.status}: ${r.body?.error}`); token = r.body.token;
});
const auth = () => ({ headers: { Authorization: `Bearer ${token}` } });
await step("explore lists projects", async () => { const r = await call("/projects", auth()); expect(r.status === 200 && r.body.length > 0, `status ${r.status}`); });
await step("my tasks load", async () => { const r = await call("/tasks", auth()); expect(r.status === 200 && Array.isArray(r.body), `status ${r.status}`); });
await step("deadlines and activity load", async () => {
  const [d, a] = await Promise.all([call("/deadlines", auth()), call("/activity", auth())]);
  expect(d.status === 200 && a.status === 200, `statuses ${d.status}/${a.status}`);
});

console.log(failed ? `\n${failed} check(s) failed.` : "\nAll checks passed.");
process.exit(failed ? 1 : 0);
