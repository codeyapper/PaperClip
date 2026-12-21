import { request, ApiError } from "./http.js";

// The views expect "due" to be a Date object
const hydrate = (p) => ({ ...p, due: new Date(p.due) });

export const getProjects = async () => (await request("/projects")).map(hydrate);
export const getMyProjects = async () => (await request("/projects/mine")).map(hydrate);
export const getProject = async (id) => hydrate(await request(`/projects/${id}`));

export async function createProject({ title, field, description, skillsNeeded, teamSize, dueDays, initialTasks = [] }) {
  return hydrate(await request("/projects", { method: "POST", body: { title, field, description, skillsNeeded, teamSize: Number(teamSize), dueDays, initialTasks } }));
}

export const getJoinRequests = () => request("/join-requests");

// Returns null when the request is not allowed (already a member, already requested, team full)
export async function requestToJoinProject(projectId, note) {
  try {
    return await request(`/projects/${projectId}/join-requests`, { method: "POST", body: { note } });
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) return null;
    throw err;
  }
}

export const respondToJoinRequest = (requestId, decision) => request(`/join-requests/${requestId}`, { method: "PATCH", body: { decision } });
export const deleteProject = (id) =>
  request(`/projects/${id}`, { method: "DELETE" });
export const updateProject = (id, updates) =>
  request(`/projects/${id}`, { method: "PUT", body: updates });