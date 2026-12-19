// Adds one line to the "recent activity" feed (shown on the Analytics page).
export function logActivity(db, { actorId = null, projectId = null, text }) {
  db.prepare("INSERT INTO activity (actor_id, project_id, text) VALUES (?, ?, ?)").run(actorId, projectId, text);
}
