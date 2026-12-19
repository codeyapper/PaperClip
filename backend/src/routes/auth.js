import { Router } from "express";
import bcrypt from "bcryptjs";
import { HttpError } from "../middleware/errors.js";
import { signToken } from "../middleware/auth.js";
import { text, isEmail } from "../utils/validate.js";
import { toUser } from "../utils/shape.js";

// Public routes mounted at /api/auth
export default function authRoutes(db) {
  const r = Router();

  r.post("/register", async (req, res) => {
    const name = text(req.body.name, "Name", { min: 2, max: 80 });
    const email = text(req.body.email, "Email", { max: 120 }).toLowerCase();
    if (!isEmail(email)) throw new HttpError(400, "Enter a valid email address.");
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (password.length < 8 || password.length > 72) throw new HttpError(400, "Password must be 8 to 72 characters.");
    if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) throw new HttpError(409, "An account with this email already exists.");

    const hash = await bcrypt.hash(password, 10); // slow on purpose, so stolen hashes are hard to crack
    const { lastInsertRowid } = db.prepare("INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)").run(email, hash, name);
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(lastInsertRowid);
    res.status(201).json({ token: signToken(user.id), user: toUser(user) });
  });

  r.post("/login", async (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    const ok = user && (await bcrypt.compare(String(req.body.password || ""), user.password_hash));
    if (!ok) throw new HttpError(401, "Incorrect email or password."); // same message for both cases, so attackers learn nothing
    res.json({ token: signToken(user.id), user: toUser(user) });
  });

  return r;
}
