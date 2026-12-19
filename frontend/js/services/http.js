import { API_BASE } from "../config.js";

const TOKEN_KEY = "paperclipToken";
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// An error that carries the HTTP status, so callers can react to 409 (conflict), 403 (forbidden) and so on.
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// The one place that talks to the backend. Every api module calls this.
export async function request(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Is the backend running?");
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (res.status === 401 && token) { // the saved login is no longer valid
    clearToken();
    if (typeof location !== "undefined") location.href = "login.html";
  }
  if (!res.ok) throw new ApiError(res.status, data?.error || "Something went wrong.");
  return data;
}
