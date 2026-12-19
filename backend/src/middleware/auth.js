import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { HttpError } from "./errors.js";

export const signToken = (userId) => jwt.sign({ sub: String(userId) }, config.jwtSecret, { expiresIn: "7d" });

// Protects a route: expects the header "Authorization: Bearer <token>" and sets req.userId.
export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new HttpError(401, "Please log in.");
  try {
    req.userId = Number(jwt.verify(token, config.jwtSecret).sub);
  } catch {
    throw new HttpError(401, "Your session expired. Please log in again.");
  }
  next();
}
