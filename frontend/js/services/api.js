// The ONLY place views get data from. Today it returns mock data; in Phase 5 these
// functions will call the backend instead, and no view has to change.
import { user, projects, tasks, deadlines } from "../data/mock-data.js";

export async function getCurrentUser() {
  const saved = localStorage.getItem("paperclipFullName"); // set by the signup/login form
  return { ...user, name: saved || user.name };
}
export async function getProjects() { return projects; }
export async function getTasks() { return tasks; }
export async function getDeadlines() { return deadlines; }
export async function setTaskDone(id, done) {
  const task = tasks.find((t) => t.id === id);
  if (task) task.done = done;
  return task;
}
