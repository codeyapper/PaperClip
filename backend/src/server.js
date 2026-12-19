import "dotenv/config"; // loads backend/.env into process.env (must run before config.js is read)
import { config } from "./config.js";
import { openDb } from "./db/index.js";
import { createApp } from "./app.js";
import { seedDemo } from "./db/seed.js";

const db = openDb(config.dbPath);
if (config.seedDemo && db.prepare("SELECT COUNT(*) AS n FROM users").get().n === 0) {
  seedDemo(db);
  console.log("Demo data created (login: eman@demo.edu / Password123)");
}

createApp({ db, config }).listen(config.port, () => console.log(`PaperClip API listening on http://localhost:${config.port}`));
