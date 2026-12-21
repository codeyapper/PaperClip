// Turns database rows into the exact JSON shapes the frontend views already use.
const STATUS_LABEL = { planning: "Planning", progress: "In progress", ontrack: "On track" };

export function initials(name) {
  const parts = name.trim().split(/\s+/);
  const letters = parts.length > 1 ? parts[0][0] + parts.at(-1)[0] : (parts[0] || "?").slice(0, 2);
  return letters.toUpperCase();
}

export const toUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  department: u.department,
  semester: u.semester,
  bio: u.bio,
  skills: JSON.parse(u.skills),
  interests: JSON.parse(u.interests),
  hasAvatar: Boolean(u.avatar_data && u.avatar_mime),
});
// "2 hours ago" style labels. SQLite stores UTC as "YYYY-MM-DD HH:MM:SS".
export function relativeTime(sqliteDate) {
  const seconds = Math.max(0, (Date.now() - new Date(sqliteDate.replace(" ", "T") + "Z").getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const [n, unit] = seconds < 3600 ? [seconds / 60, "minute"] : seconds < 86400 ? [seconds / 3600, "hour"] : [seconds / 86400, "day"];
  const v = Math.floor(n);
  return `${v} ${unit}${v === 1 ? "" : "s"} ago`;
}

export const SELECT_PROJECT = `SELECT p.*, u.name AS owner_name FROM projects p JOIN users u ON u.id = p.owner_id`;

// rows come from SELECT_PROJECT. Two extra queries fetch members and task counts for all rows at once.
export function shapeProjects(db, rows) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const marks = ids.map(() => "?").join(",");
  const members = db.prepare(
    `SELECT pm.project_id, pm.role, u.id, u.name, u.skills FROM project_members pm
     JOIN users u ON u.id = pm.user_id WHERE pm.project_id IN (${marks}) ORDER BY pm.joined_at, u.id`
  ).all(...ids);
  const counts = db.prepare(
    `SELECT project_id, COUNT(*) AS total, SUM(status = 'completed') AS done FROM tasks WHERE project_id IN (${marks}) GROUP BY project_id`
  ).all(...ids);

  return rows.map((r) => {
    const team = members.filter((m) => m.project_id === r.id)
      .map((m) => ({ id: m.id, name: m.name, initials: initials(m.name), role: m.role, skills: JSON.parse(m.skills) }));
    const c = counts.find((x) => x.project_id === r.id);
    return {
      id: r.id, title: r.title, field: r.field, description: r.description, skillsNeeded: JSON.parse(r.skills_needed),
      teamSize: r.team_size, ownerId: r.owner_id, ownerName: r.owner_name, status: r.status, statusLabel: STATUS_LABEL[r.status],
      tone: r.tone, due: r.due_date, progress: c?.total ? Math.round((100 * c.done) / c.total) : 0,
      members: team, memberInitials: team.map((m) => m.initials),
    };
  });
}

export const shapeTask = (t) => ({
  id: t.id, projectId: t.project_id, title: t.title, assignee: t.assignee_name, status: t.status, due: t.due_label, done: t.status === "completed",
});
