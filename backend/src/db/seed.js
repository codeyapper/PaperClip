import bcrypt from "bcryptjs";
import { fileURLToPath } from "node:url";

// DEMO DATA ONLY. These are made-up accounts for trying the app, not real students.
// All demo accounts use the password "Password123".
export function seedDemo(db) {
  const hash = bcrypt.hashSync("Password123", 10);
  const addUser = db.prepare("INSERT INTO users (email, password_hash, name, department, semester, bio, skills) VALUES (?,?,?,?,?,?,?)");
  const user = (email, name, skills, bio = "") =>
    addUser.run(email, hash, name, "Computer Science", "6th Semester", bio, JSON.stringify(skills)).lastInsertRowid;

  const eman = user("eman@demo.edu", "Eman Fatima", ["HTML", "CSS", "JavaScript", "SQL", "Java"], "Full-stack student developer focused on clean UI systems and database design.");
  const ali = user("ali@demo.edu", "Ali Raza", ["Node.js", "SQL"]);
  const sara = user("sara@demo.edu", "Sara Ahmed", ["Python", "OpenCV"]);
  const hamza = user("hamza@demo.edu", "Muhammad Hamza", ["Flask", "SQL"]);
  const zainab = user("zainab@demo.edu", "Zainab Tariq", ["React", "CSS", "Figma"]);

  const days = (n) => new Date(Date.now() + n * 86400000).toISOString();
  const addProject = db.prepare("INSERT INTO projects (owner_id, title, field, description, skills_needed, team_size, status, tone, due_date) VALUES (?,?,?,?,?,?,?,?,?)");
  const addMember = db.prepare("INSERT INTO project_members (project_id, user_id, role) VALUES (?,?,?)");
  const addDeadline = db.prepare("INSERT INTO deadlines (project_id, title, due_date) VALUES (?,?,?)");
  const addTask = db.prepare("INSERT INTO tasks (project_id, title, assignee_name, status, due_label) VALUES (?,?,?,?,?)");

  const redesign = addProject.run(eman, "PaperClip Redesign", "UI and UX", "A unified student project-collaboration workspace with frosted-glass design tokens.", JSON.stringify(["HTML", "CSS", "JavaScript"]), 3, "progress", "lilac", days(13)).lastInsertRowid;
  const portal = addProject.run(eman, "Web Lab Portal", "Development", "Semester project management and lab submission tracker for 6th-semester courses.", JSON.stringify(["JavaScript", "Node.js", "PostgreSQL"]), 4, "planning", "sky", days(18)).lastInsertRowid;
  const attendance = addProject.run(sara, "Smart Attendance System", "AI & Vision", "Facial recognition classroom attendance tracker with automated CSV export.", JSON.stringify(["Python", "OpenCV", "HTML/CSS"]), 4, "ontrack", "mint", days(22)).lastInsertRowid;

  addMember.run(redesign, eman, "Lead"); addMember.run(redesign, ali, "Member");
  addMember.run(portal, eman, "Lead");
  addMember.run(attendance, sara, "Lead"); addMember.run(attendance, hamza, "Member");

  addDeadline.run(portal, "Team presentation", days(2));
  addDeadline.run(redesign, "Web Lab final submission", days(13));
  addDeadline.run(attendance, "Final term exams", days(22));

  addTask.run(redesign, "Finish web project UI", "Eman Fatima", "progress", "Today");
  addTask.run(redesign, "Review project requirements", "Ali Raza", "pending", "Tomorrow");
  addTask.run(portal, "Design database schema", "Eman Fatima", "pending", "In 3 days");
  addTask.run(redesign, "Prepare team presentation", "Eman Fatima", "completed", "Yesterday");

  db.prepare("INSERT INTO join_requests (project_id, applicant_id, note) VALUES (?,?,?)").run(portal, zainab, "I can handle the frontend components and wireframes!");
  const log = db.prepare("INSERT INTO activity (actor_id, project_id, text) VALUES (?,?,?)");
  log.run(eman, redesign, "Completed 'Prepare team presentation' in PaperClip Redesign");
  log.run(zainab, portal, "Zainab Tariq requested to join Web Lab Portal");
  log.run(eman, portal, "Created project 'Web Lab Portal'");
}

export function clearAll(db) {
  for (const t of ["activity", "deadlines", "tasks", "join_requests", "project_members", "projects", "users"]) db.exec(`DELETE FROM ${t}`);
}

// Run directly:  npm run seed   (adds demo data)   or   npm run seed:reset   (wipes everything first)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { default: dotenv } = await import("dotenv");
  dotenv.config();
  const { config } = await import("../config.js");
  const { openDb } = await import("./index.js");
  const db = openDb(config.dbPath);
  if (process.argv.includes("--reset")) clearAll(db);
  if (db.prepare("SELECT COUNT(*) AS n FROM users").get().n > 0) {
    console.log("Database already has users. Use `npm run seed:reset` to wipe it and start over.");
  } else {
    seedDemo(db);
    console.log("Demo data created. Log in with eman@demo.edu / Password123");
  }
}
