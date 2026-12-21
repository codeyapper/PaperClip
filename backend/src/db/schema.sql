-- PaperClip database schema (SQLite). Safe to run many times.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,                       -- bcrypt hash, never the password
  name          TEXT NOT NULL,
  department    TEXT NOT NULL DEFAULT '',
  semester      TEXT NOT NULL DEFAULT '',
  bio           TEXT NOT NULL DEFAULT '',
  skills        TEXT NOT NULL DEFAULT '[]',          -- JSON array of strings
  interests     TEXT NOT NULL DEFAULT '[]',
  avatar_data BLOB,
  avatar_mime TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS personal_todos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  completed  INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_personal_todos_user
ON personal_todos(user_id);
CREATE TABLE IF NOT EXISTS projects (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  field         TEXT NOT NULL DEFAULT 'Development',
  description   TEXT NOT NULL DEFAULT '',
  skills_needed TEXT NOT NULL DEFAULT '[]',          -- JSON array of strings
  team_size     INTEGER NOT NULL DEFAULT 4 CHECK (team_size BETWEEN 2 AND 8),
  status        TEXT NOT NULL DEFAULT 'planning' CHECK (status IN ('planning','progress','ontrack')),
  tone          TEXT NOT NULL DEFAULT 'lilac',       -- card colour used by the frontend
  due_date      TEXT NOT NULL,                       -- ISO date-time
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS project_members (
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL DEFAULT 'Member',         -- 'Lead' or 'Member'
  joined_at  TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (project_id, user_id)
);

CREATE TABLE IF NOT EXISTS join_requests (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id   INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  applicant_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note         TEXT NOT NULL DEFAULT '',
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected')),
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at   TEXT
);
-- A student can have only ONE pending request per project
CREATE UNIQUE INDEX IF NOT EXISTS one_pending_request ON join_requests(project_id, applicant_id) WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS tasks (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id    INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  assignee_name TEXT NOT NULL DEFAULT '',            -- free text, matches what the UI sends today
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','progress','completed')),
  due_label     TEXT NOT NULL DEFAULT 'Next week',   -- free text such as "Friday" (a real date column is a future improvement)
  created_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS deadlines (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  due_date   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activity (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id   INTEGER REFERENCES users(id) ON DELETE SET NULL,
  project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
  text       TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_members_user  ON project_members(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_activity_project ON activity(project_id, id);
