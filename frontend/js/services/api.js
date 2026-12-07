import { defaultState } from "../data/mock-data.js";
import { getUserInitials } from "../utils/text.js";

const STORAGE_KEY = "paperclip_state_v1";

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const seeded = structuredClone(defaultState);
    const savedName = localStorage.getItem("paperclipFullName");
    if (savedName) {
      seeded.user.name = savedName;
      seeded.projects.forEach((p) => {
        if (p.ownerId === "u1") p.ownerName = savedName;
        const m = p.members.find((mem) => mem.id === "u1");
        if (m) {
          m.name = savedName;
          m.initials = getUserInitials(savedName);
        }
      });
    }
    saveState(seeded);
    return seeded;
  }
  const parsed = JSON.parse(raw);
  const savedName = localStorage.getItem("paperclipFullName");
  if (savedName && parsed.user.name !== savedName) {
    parsed.user.name = savedName;
  }
  return parsed;
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function logActivity(state, text) {
  state.activity.unshift({ id: Date.now(), text, time: "Just now" });
  if (state.activity.length > 15) state.activity.pop();
}

function hydrateProject(p, allTasks) {
  const pTasks = allTasks.filter((t) => t.projectId === p.id);
  const progress = pTasks.length
    ? Math.round((pTasks.filter((t) => t.done).length / pTasks.length) * 100)
    : p.progress ?? 0;
  return {
    ...p,
    due: new Date(p.due),
    progress,
    memberInitials: p.members.map((m) => m.initials)
  };
}

// --- USER & PROFILE ---
export async function getCurrentUser() {
  return loadState().user;
}

export async function updateUserProfile(updates) {
  const state = loadState();
  state.user = { ...state.user, ...updates };
  localStorage.setItem("paperclipFullName", state.user.name);
  state.projects.forEach((p) => {
    if (p.ownerId === state.user.id) p.ownerName = state.user.name;
    const m = p.members.find((mem) => mem.id === state.user.id);
    if (m) {
      m.name = state.user.name;
      m.initials = getUserInitials(state.user.name);
      m.skills = [...state.user.skills];
    }
  });
  logActivity(state, "Updated student profile and skills");
  saveState(state);
  return state.user;
}

// --- PROJECTS & DISCOVERY ---
export async function getProjects() {
  const state = loadState();
  return state.projects.map((p) => hydrateProject(p, state.tasks));
}

export async function getMyProjects() {
  const state = loadState();
  return state.projects
    .filter((p) => p.members.some((m) => m.id === state.user.id))
    .map((p) => hydrateProject(p, state.tasks));
}

export async function createProject({ title, field, description, skillsNeeded, teamSize, dueDays = 14, initialTasks = [] }) {
  const state = loadState();
  const tones = ["lilac", "sky", "mint", "butter"];
  const newProject = {
    id: Date.now(),
    title,
    field: field || "Development",
    description: description || "Collaborative student academic project.",
    skillsNeeded: skillsNeeded.length ? skillsNeeded : ["HTML", "CSS", "JavaScript"],
    teamSize: Number(teamSize) || 4,
    ownerId: state.user.id,
    ownerName: state.user.name,
    status: "planning",
    statusLabel: "Planning",
    tone: tones[state.projects.length % tones.length],
    members: [
      {
        id: state.user.id,
        name: state.user.name,
        initials: getUserInitials(state.user.name),
        role: "Lead",
        skills: [...state.user.skills]
      }
    ],
    due: new Date(Date.now() + dueDays * 86400000).toISOString()
  };

  state.projects.unshift(newProject);

  initialTasks.forEach((taskTitle, idx) => {
    state.tasks.push({
      id: Date.now() + idx + 1,
      projectId: newProject.id,
      title: taskTitle,
      assignee: state.user.name,
      status: "pending",
      due: `In ${(idx + 1) * 3} days`,
      done: false
    });
  });

  logActivity(state, `Created project '${newProject.title}'`);
  saveState(state);
  return hydrateProject(newProject, state.tasks);
}

// --- TEAM FORMATION ---
export async function getJoinRequests() {
  return loadState().joinRequests;
}

export async function requestToJoinProject(projectId, note = "Excited to contribute my skills to this team!") {
  const state = loadState();
  const project = state.projects.find((p) => p.id === projectId);
  if (!project) return null;

  const alreadyMember = project.members.some((m) => m.id === state.user.id);
  const alreadyRequested = state.joinRequests.some(
    (r) => r.projectId === projectId && r.applicantId === state.user.id && r.status === "pending"
  );
  if (alreadyMember || alreadyRequested) return null;

  const req = {
    id: Date.now(),
    projectId,
    projectTitle: project.title,
    applicantId: state.user.id,
    applicantName: state.user.name,
    applicantSkills: [...state.user.skills],
    note,
    status: "pending"
  };
  state.joinRequests.unshift(req);
  logActivity(state, `Requested to join '${project.title}'`);
  saveState(state);
  return req;
}

export async function respondToJoinRequest(requestId, decision) {
  const state = loadState();
  const req = state.joinRequests.find((r) => r.id === requestId);
  if (!req) return;
  req.status = decision; // "accepted" or "rejected"

  if (decision === "accepted") {
    const project = state.projects.find((p) => p.id === req.projectId);
    if (project && !project.members.some((m) => m.id === req.applicantId)) {
      project.members.push({
        id: req.applicantId,
        name: req.applicantName,
        initials: getUserInitials(req.applicantName),
        role: "Member",
        skills: req.applicantSkills
      });
    }
    logActivity(state, `Accepted ${req.applicantName} into '${req.projectTitle}'`);
  } else {
    logActivity(state, `Declined ${req.applicantName}'s request for '${req.projectTitle}'`);
  }
  saveState(state);
}

// --- TASKS & WORKSPACE ---
export async function getTasks(projectId = null) {
  const state = loadState();
  return projectId ? state.tasks.filter((t) => t.projectId === projectId) : state.tasks;
}

export async function addTask({ projectId, title, assignee, due }) {
  const state = loadState();
  const newTask = {
    id: Date.now(),
    projectId: Number(projectId),
    title,
    assignee: assignee || state.user.name,
    status: "pending",
    due: due || "Next week",
    done: false
  };
  state.tasks.unshift(newTask);
  const proj = state.projects.find((p) => p.id === Number(projectId));
  logActivity(state, `Added task '${title}'${proj ? ` to ${proj.title}` : ""}`);
  saveState(state);
  return newTask;
}

export async function updateTaskStatus(id, status) {
  const state = loadState();
  const task = state.tasks.find((t) => t.id === Number(id));
  if (!task) return null;
  task.status = status;
  task.done = status === "completed";
  if (task.done) logActivity(state, `Completed task '${task.title}'`);
  saveState(state);
  return task;
}

export async function setTaskDone(id, done) {
  return updateTaskStatus(id, done ? "completed" : "pending");
}

// --- DEADLINES & ANALYTICS ---
export async function getDeadlines() {
  return loadState().deadlines.map((d) => ({ ...d, due: new Date(d.due) }));
}

export async function getActivity() {
  return loadState().activity;
}

export function resetDemoData() {
  localStorage.removeItem(STORAGE_KEY);
  return loadState();
}