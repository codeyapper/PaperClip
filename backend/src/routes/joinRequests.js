import { Router } from "express";
import { HttpError } from "../middleware/errors.js";
import { text, idParam } from "../utils/validate.js";
import { logActivity } from "../utils/activity.js";

// Mounted at /api (paths below are complete)
export default function joinRequestRoutes(db) {
  const r = Router();
  const memberCount = (projectId) => db.prepare("SELECT COUNT(*) AS n FROM project_members WHERE project_id = ?").get(projectId).n;

  // Requests I sent, plus requests for projects I belong to (members see them too, only the lead can decide)
  r.get("/join-requests", (req, res) => {
    const rows = db.prepare(
      `SELECT jr.*, p.title AS project_title, u.name AS applicant_name, u.skills AS applicant_skills
       FROM join_requests jr JOIN projects p ON p.id = jr.project_id JOIN users u ON u.id = jr.applicant_id
       WHERE jr.applicant_id = ? OR jr.project_id IN (SELECT project_id FROM project_members WHERE user_id = ?)
       ORDER BY jr.id DESC`
    ).all(req.userId, req.userId);
    res.json(rows.map((q) => ({
      id: q.id, projectId: q.project_id, projectTitle: q.project_title, applicantId: q.applicant_id,
      applicantName: q.applicant_name, applicantSkills: JSON.parse(q.applicant_skills), note: q.note, status: q.status,
    })));
  });

  r.post("/projects/:id/join-requests", (req, res) => {
    const projectId = idParam(req.params.id);
    const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(projectId);
    if (!project) throw new HttpError(404, "Project not found.");
    if (db.prepare("SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?").get(projectId, req.userId)) throw new HttpError(409, "You are already on this team.");
    if (db.prepare("SELECT 1 FROM join_requests WHERE project_id = ? AND applicant_id = ? AND status = 'pending'").get(projectId, req.userId)) throw new HttpError(409, "You already have a pending request for this project.");
    if (memberCount(projectId) >= project.team_size) throw new HttpError(409, "This team is full.");

    const note = text(req.body.note || "Excited to contribute my skills to this team!", "Note", { max: 300 });
    const { lastInsertRowid } = db.prepare("INSERT INTO join_requests (project_id, applicant_id, note) VALUES (?, ?, ?)").run(projectId, req.userId, note);
    logActivity(db, { actorId: req.userId, projectId, text: `Requested to join '${project.title}'` });
    res.status(201).json({ id: lastInsertRowid, projectId, status: "pending", note });
  });

  // The project lead accepts or declines
  r.patch("/join-requests/:id", (req, res) => {
    const request = db.prepare(
      `SELECT jr.*, p.owner_id, p.title, p.team_size, u.name AS applicant_name
       FROM join_requests jr JOIN projects p ON p.id = jr.project_id JOIN users u ON u.id = jr.applicant_id WHERE jr.id = ?`
    ).get(idParam(req.params.id));
    if (!request) throw new HttpError(404, "Request not found.");
    if (request.owner_id !== req.userId) throw new HttpError(403, "Only the project lead can answer join requests.");
    if (request.status !== "pending") throw new HttpError(409, "This request was already answered.");
    const decision = req.body.decision;
    if (!["accepted", "rejected"].includes(decision)) throw new HttpError(400, "Decision must be accepted or rejected.");

    db.transaction(() => {
      if (decision === "accepted") {
        if (memberCount(request.project_id) >= request.team_size) throw new HttpError(409, "This team is full.");
        db.prepare("INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, 'Member')").run(request.project_id, request.applicant_id);
      }
      db.prepare("UPDATE join_requests SET status = ?, decided_at = datetime('now') WHERE id = ?").run(decision, request.id);
      logActivity(db, {
        actorId: req.userId, projectId: request.project_id,
        text: decision === "accepted" ? `Accepted ${request.applicant_name} into '${request.title}'` : `Declined ${request.applicant_name}'s request for '${request.title}'`,
      });
    })();
    res.json({ id: request.id, status: decision });
  });

  return r;
}
