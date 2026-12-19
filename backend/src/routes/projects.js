import { Router } from "express";
import { HttpError } from "../middleware/errors.js";
import { text, list, int, idParam } from "../utils/validate.js";
import { SELECT_PROJECT, shapeProjects } from "../utils/shape.js";
import { logActivity } from "../utils/activity.js";

const TONES = ["lilac", "sky", "mint", "butter"];
const STATUSES = ["planning", "progress", "ontrack"];

// Mounted at /api/projects
export default function projectRoutes(db) {
  const r = Router();
  const row = (id) => db.prepare(`${SELECT_PROJECT} WHERE p.id = ?`).get(id);
  const ordered = "ORDER BY p.created_at DESC, p.id DESC";

  // Explore page: every project
  r.get("/", (_req, res) => res.json(shapeProjects(db, db.prepare(`${SELECT_PROJECT} ${ordered}`).all())));

  // Dashboard, Teams, Analytics: only projects I belong to (must come before "/:id")
  r.get("/mine", (req, res) => {
    const rows = db.prepare(`${SELECT_PROJECT} WHERE p.id IN (SELECT project_id FROM project_members WHERE user_id = ?) ${ordered}`).all(req.userId);
    res.json(shapeProjects(db, rows));
  });

  r.get("/:id", (req, res) => {
    const found = row(idParam(req.params.id));
    if (!found) throw new HttpError(404, "Project not found.");
    res.json(shapeProjects(db, [found])[0]);
  });

  // Creating a project makes you its Lead (owner) automatically
  r.post("/", (req, res) => {
    const b = req.body;
    const title = text(b.title, "Title", { min: 3, max: 80 });
    const field = text(b.field || "Development", "Category", { max: 40 });
    const description = text(b.description || "Collaborative student academic project.", "Description", { max: 500 });
    const skills = list(b.skillsNeeded);
    const teamSize = int(b.teamSize, "Team size", { min: 2, max: 8, fallback: 4 });
    const dueDays = int(b.dueDays, "Due days", { min: 1, max: 365, fallback: 14 });
    const tasks = Array.isArray(b.initialTasks) ? b.initialTasks.slice(0, 10).map((t) => text(t, "Task", { max: 120 })) : [];
    const me = db.prepare("SELECT name FROM users WHERE id = ?").get(req.userId);

    const create = db.transaction(() => { // all-or-nothing: if any insert fails, nothing is saved
      const tone = TONES[db.prepare("SELECT COUNT(*) AS n FROM projects").get().n % TONES.length];
      const due = new Date(Date.now() + dueDays * 86400000).toISOString();
      const id = db.prepare("INSERT INTO projects (owner_id, title, field, description, skills_needed, team_size, tone, due_date) VALUES (?,?,?,?,?,?,?,?)")
        .run(req.userId, title, field, description, JSON.stringify(skills.length ? skills : ["HTML", "CSS", "JavaScript"]), teamSize, tone, due).lastInsertRowid;
      db.prepare("INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, 'Lead')").run(id, req.userId);
      db.prepare("INSERT INTO deadlines (project_id, title, due_date) VALUES (?, 'Final submission', ?)").run(id, due);
      tasks.forEach((t) => db.prepare("INSERT INTO tasks (project_id, title, assignee_name, due_label, created_by) VALUES (?,?,?,?,?)").run(id, t, me.name, "Soon", req.userId));
      logActivity(db, { actorId: req.userId, projectId: id, text: `Created project '${title}'` });
      return id;
    });
    res.status(201).json(shapeProjects(db, [row(create())])[0]);
  });

  // Only the owner can edit or delete
  function ownedBy(req) {
    const found = row(idParam(req.params.id));
    if (!found) throw new HttpError(404, "Project not found.");
    if (found.owner_id !== req.userId) throw new HttpError(403, "Only the project lead can do that.");
    return found;
  }

  r.put("/:id", (req, res) => {
    const cur = ownedBy(req);
    const b = req.body;
    const members = db.prepare("SELECT COUNT(*) AS n FROM project_members WHERE project_id = ?").get(cur.id).n;
    const teamSize = int(b.teamSize, "Team size", { min: 2, max: 8, fallback: cur.team_size });
    if (teamSize < members) throw new HttpError(400, "Team size cannot be smaller than the current number of members.");
    const status = b.status ?? cur.status;
    if (!STATUSES.includes(status)) throw new HttpError(400, "Status must be planning, progress or ontrack.");
    db.prepare("UPDATE projects SET title=?, field=?, description=?, skills_needed=?, team_size=?, status=? WHERE id=?").run(
      text(b.title ?? cur.title, "Title", { min: 3, max: 80 }), text(b.field ?? cur.field, "Category", { max: 40 }),
      text(b.description ?? cur.description, "Description", { max: 500 }),
      JSON.stringify(b.skillsNeeded ? list(b.skillsNeeded) : JSON.parse(cur.skills_needed)), teamSize, status, cur.id
    );
    res.json(shapeProjects(db, [row(cur.id)])[0]);
  });

  r.delete("/:id", (req, res) => {
    db.prepare("DELETE FROM projects WHERE id = ?").run(ownedBy(req).id); // cascades to members, tasks, requests
    res.status(204).end();
  });

  return r;
}
