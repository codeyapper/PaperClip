import { Router } from "express";
import { HttpError } from "../middleware/errors.js";
import { text, idParam } from "../utils/validate.js";
import { shapeTask } from "../utils/shape.js";
import { logActivity } from "../utils/activity.js";

const STATUSES = ["pending", "progress", "completed"];

// Mounted at /api (paths below are complete)
export default function taskRoutes(db) {
  const r = Router();
  const isMember = (projectId, userId) => db.prepare("SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?").get(projectId, userId);

  // Tasks of every project I am on. Add ?projectId=3 to narrow it down.
  r.get("/tasks", (req, res) => {
    const where = req.query.projectId ? "AND t.project_id = ?" : "";
    const params = req.query.projectId ? [req.userId, idParam(req.query.projectId)] : [req.userId];
    const rows = db.prepare(`SELECT t.* FROM tasks t WHERE t.project_id IN (SELECT project_id FROM project_members WHERE user_id = ?) ${where} ORDER BY t.id DESC`).all(...params);
    res.json(rows.map(shapeTask));
  });

  r.post("/projects/:id/tasks", (req, res) => {
    const projectId = idParam(req.params.id);
    const project = db.prepare("SELECT title FROM projects WHERE id = ?").get(projectId);
    if (!project) throw new HttpError(404, "Project not found.");
    if (!isMember(projectId, req.userId)) throw new HttpError(403, "Only team members can add tasks.");
    const me = db.prepare("SELECT name FROM users WHERE id = ?").get(req.userId);
    const title = text(req.body.title, "Task title", { max: 120 });
    const assignee = text(req.body.assignee || me.name, "Assignee", { max: 80 });
    const due = text(req.body.due || "Next week", "Due", { max: 40 });
    const { lastInsertRowid } = db.prepare("INSERT INTO tasks (project_id, title, assignee_name, due_label, created_by) VALUES (?,?,?,?,?)").run(projectId, title, assignee, due, req.userId);
    logActivity(db, { actorId: req.userId, projectId, text: `Added task '${title}' to ${project.title}` });
    res.status(201).json(shapeTask(db.prepare("SELECT * FROM tasks WHERE id = ?").get(lastInsertRowid)));
  });

  r.patch("/tasks/:id", (req, res) => {
    const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(idParam(req.params.id));
    if (!task) throw new HttpError(404, "Task not found.");
    if (!isMember(task.project_id, req.userId)) throw new HttpError(403, "Only team members can update tasks.");
    if (!STATUSES.includes(req.body.status)) throw new HttpError(400, "Status must be pending, progress or completed.");
    db.prepare("UPDATE tasks SET status = ? WHERE id = ?").run(req.body.status, task.id);
    if (req.body.status === "completed" && task.status !== "completed") logActivity(db, { actorId: req.userId, projectId: task.project_id, text: `Completed task '${task.title}'` });
    res.json(shapeTask(db.prepare("SELECT * FROM tasks WHERE id = ?").get(task.id)));
  });

  // Only the project lead can delete a task
  r.delete("/tasks/:id", (req, res) => {
    const task = db.prepare("SELECT t.id, p.owner_id FROM tasks t JOIN projects p ON p.id = t.project_id WHERE t.id = ?").get(idParam(req.params.id));
    if (!task) throw new HttpError(404, "Task not found.");
    if (task.owner_id !== req.userId) throw new HttpError(403, "Only the project lead can delete tasks.");
    db.prepare("DELETE FROM tasks WHERE id = ?").run(task.id);
    res.status(204).end();
  });

  return r;
}
