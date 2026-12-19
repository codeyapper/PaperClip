import { request } from "./http.js";

export const getTasks = (projectId = null) => request(projectId ? `/tasks?projectId=${projectId}` : "/tasks");

export const addTask = ({ projectId, title, assignee, due }) =>
  request(`/projects/${projectId}/tasks`, { method: "POST", body: { title, assignee, due } });

export const updateTaskStatus = (id, status) => request(`/tasks/${id}`, { method: "PATCH", body: { status } });
export const setTaskDone = (id, done) => updateTaskStatus(id, done ? "completed" : "pending");
