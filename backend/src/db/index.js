import Database from "better-sqlite3";
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

// Opens the database file (or ":memory:" for tests) and makes sure all tables exist.
export function openDb(path) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON"); // makes SQLite enforce the foreign keys in schema.sql
  db.exec(readFileSync(join(here, "schema.sql"), "utf8"));
  const userColumns = db.prepare("PRAGMA table_info(users)").all();
  if (!userColumns.some((column) => column.name === "avatar_data")) {
    db.exec("ALTER TABLE users ADD COLUMN avatar_data BLOB");
  }
  if (!userColumns.some((column) => column.name === "avatar_mime")) {
    db.exec("ALTER TABLE users ADD COLUMN avatar_mime TEXT");
  }
  return db;
}
