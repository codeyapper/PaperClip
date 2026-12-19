import { Router } from "express";
import { HttpError } from "../middleware/errors.js";
import { text, list, isEmail } from "../utils/validate.js";
import { toUser } from "../utils/shape.js";
import { logActivity } from "../utils/activity.js";

// Mounted at /api/me: the logged-in student's own profile
export default function meRoutes(db) {
  const r = Router();
  const load = (id) => db.prepare("SELECT * FROM users WHERE id = ?").get(id);

  r.get("/", (req, res) => {
    const user = load(req.userId);
    if (!user) throw new HttpError(401, "Account no longer exists.");
    res.json(toUser(user));
  });

  r.put("/", (req, res) => {
    const cur = load(req.userId);
    if (!cur) throw new HttpError(401, "Account no longer exists.");
    const b = req.body;
    const name = text(b.name ?? cur.name, "Name", { min: 2, max: 80 });
    const email = text(b.email ?? cur.email, "Email", { max: 120 }).toLowerCase();
    if (!isEmail(email)) throw new HttpError(400, "Enter a valid email address.");
    if (db.prepare("SELECT 1 FROM users WHERE email = ? AND id != ?").get(email, req.userId)) throw new HttpError(409, "That email is already used by another account.");
    const department = text(b.department ?? cur.department, "Department", { min: 0, max: 80 });
    const semester = text(b.semester ?? cur.semester, "Semester", { min: 0, max: 40 });
    const bio = text(b.bio ?? cur.bio, "Introduction", { min: 0, max: 300 });
    const skills = list(b.skills ?? JSON.parse(cur.skills));
    const interests = list(b.interests ?? JSON.parse(cur.interests));

    db.prepare("UPDATE users SET name=?, email=?, department=?, semester=?, bio=?, skills=?, interests=? WHERE id=?")
      .run(name, email, department, semester, bio, JSON.stringify(skills), JSON.stringify(interests), req.userId);
    logActivity(db, { actorId: req.userId, text: "Updated student profile and skills" });
    res.json(toUser(load(req.userId)));
  });

  return r;
}
