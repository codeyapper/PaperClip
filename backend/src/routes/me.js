import express, { Router } from "express";
import { HttpError } from "../middleware/errors.js";
import { text, list, isEmail } from "../utils/validate.js";
import { toUser } from "../utils/shape.js";
import { logActivity } from "../utils/activity.js";

// Mounted at /api/me: the logged-in student's own profile
export default function meRoutes(db) {
  const r = Router();
  const load = (id) => db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  // Retrieve the logged-in student's saved profile photo.
  r.get("/avatar", (req, res) => {
    const user = db.prepare(
      "SELECT avatar_data, avatar_mime FROM users WHERE id = ?"
    ).get(req.userId);

    if (!user?.avatar_data || !user.avatar_mime) {
      throw new HttpError(404, "No profile photo found.");
    }

    res.set("Content-Type", user.avatar_mime);
    res.set("Cache-Control", "private, no-store");
    res.send(user.avatar_data);
  });

  // Save a profile photo (maximum 2 MB).
  r.put(
    "/avatar",
    express.raw({
      type: ["image/jpeg", "image/png", "image/webp"],
      limit: "2mb"
    }),
    (req, res) => {
      const mime = req.headers["content-type"];
      const data = req.body;

      if (!Buffer.isBuffer(data) || !data.length) {
        throw new HttpError(400, "Please select a valid image.");
      }

      const validImage =
        (mime === "image/jpeg" &&
          data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) ||
        (mime === "image/png" &&
          data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
        (mime === "image/webp" &&
          data.toString("ascii", 0, 4) === "RIFF" &&
          data.toString("ascii", 8, 12) === "WEBP");

      if (!validImage) {
        throw new HttpError(400, "Only valid JPEG, PNG or WebP images are allowed.");
      }

      db.prepare(
        "UPDATE users SET avatar_data = ?, avatar_mime = ? WHERE id = ?"
      ).run(data, mime, req.userId);

      res.json({ message: "Profile photo saved successfully." });
    }
  );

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
