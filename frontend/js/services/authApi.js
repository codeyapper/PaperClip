
import {
  request,
  getToken,
  setToken,
  clearToken
} from "./http.js";
import { API_BASE } from "../config.js";

// Check whether a student is logged in.
export function isLoggedIn() {
  return Boolean(getToken());
}

// Register a new student.
export async function register({ name, email, password }) {
  const result = await request("/auth/register", {
    method: "POST",
    body: { name, email, password }
  });

  setToken(result.token);
  return result.user;
}

// Log in an existing student.
export async function login({ email, password }) {
  const result = await request("/auth/login", {
    method: "POST",
    body: { email, password }
  });

  setToken(result.token);
  return result.user;
}

// Log out the current student.
export function logout() {
  clearToken();
  localStorage.removeItem("paperclipFullName");
}

// Get the logged-in student's profile.
export async function getCurrentUser() {
  return request("/me");
}

// Update the logged-in student's profile.
export async function updateUserProfile(updates) {
  return request("/me", {
    method: "PUT",
    body: updates
  });
}

// Upload a profile photo.
export async function uploadProfileAvatar(file) {
  const token = getToken();

  const response = await fetch(`${API_BASE}/me/avatar`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": file.type
    },
    body: file
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || "Could not upload profile photo.");
  }

  return data;
}
// Retrieve the saved profile photo.
export async function getProfileAvatar() {
  const token = getToken();

  const response = await fetch(`${API_BASE}/me/avatar`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!response.ok) return null;

  return URL.createObjectURL(await response.blob());
}