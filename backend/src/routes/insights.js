import { Router } from "express";
import { relativeTime } from "../utils/shape.js";

const BAR_COLORS = ["var(--pink)", "var(--blue)", "var(--mint)"];

// Mounted at /api: deadlines (Dashboard) and the activity feed (Analytics)
export default function insightRoutes(db) {
  const r = Router();
  const mine = "project_id IN (SELECT project_id FROM project_members WHERE user_id = ?)";

  r.get("/deadlines", (req, res) => {
    const rows = db.prepare(
      `SELECT d.*, p.title AS project_title FROM deadlines d JOIN projects p ON p.id = d.project_id
       WHERE d.${mine} AND d.due_date >= datetime('now', '-1 day') ORDER BY d.due_date LIMIT 10`
    ).all(req.userId);
    res.json(rows.map((d, i) => ({ id: d.id, title: d.title, project: d.project_title, due: d.due_date, bar: BAR_COLORS[i % BAR_COLORS.length] })));
  });

  r.get("/activity", (req, res) => {
    const rows = db.prepare(`SELECT * FROM activity WHERE actor_id = ? OR ${mine} ORDER BY id DESC LIMIT 15`).all(req.userId, req.userId);
    res.json(rows.map((a) => ({ id: a.id, text: a.text, time: relativeTime(a.created_at) })));
  });

  return r;
}
