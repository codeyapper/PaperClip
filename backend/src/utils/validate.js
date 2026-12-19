import { HttpError } from "../middleware/errors.js";

// Every helper either returns a clean value or throws a 400 with a friendly message.
export function text(value, label, { min = 1, max = 200 } = {}) {
  const s = typeof value === "string" ? value.trim() : "";
  if (s.length < min || s.length > max) throw new HttpError(400, `${label} must be between ${min} and ${max} characters.`);
  return s;
}

export function list(value, max = 15) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((x) => String(x).trim().slice(0, 40)).filter(Boolean))].slice(0, max);
}

export function int(value, label, { min, max, fallback }) {
  if (value === undefined || value === null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `${label} must be a whole number from ${min} to ${max}.`);
  return n;
}

export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

export function idParam(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "Invalid id.");
  return n;
}
