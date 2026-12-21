import {
  getCurrentUser,
  getMyProjects,
  getJoinRequests,
  respondToJoinRequest,
  getTasks,
  addTask,
  updateTaskStatus,
  deleteProject,
  updateProject
} from "../services/api.js";
import { escapeHTML } from "../utils/text.js";

export async function renderTeams(root) {
  const [user, myProjects, allRequests] = await Promise.all([getCurrentUser(), getMyProjects(), getJoinRequests()]);

  if (!myProjects.length) {
    root.innerHTML = `
      <section class="panel stack" style="text-align:center;padding:var(--s-7)">
        <h1 class="section-title" style="justify-content:center">No active teams yet</h1>
        <p class="muted">Join an existing project or create your own to unlock your team workspace.</p>
        <div><a class="btn btn-primary" href="#explore">Explore projects</a></div>
      </section>`;
    return;
  }

  let selectedId = Number(sessionStorage.getItem("paperclipActiveProject")) || myProjects[0].id;
  if (!myProjects.some((p) => p.id === selectedId)) selectedId = myProjects[0].id;

  const activeProject = myProjects.find((p) => p.id === selectedId);
  const isOwner = activeProject.ownerId === user.id;
  const tasks = await getTasks(activeProject.id);
  const pendingRequests = allRequests.filter((r) => r.projectId === activeProject.id && r.status === "pending");

  const renderColumn = (title, statusKey, badgeStatus, query = "") => {
  const colTasks = tasks.filter((t) =>
    t.status === statusKey &&
    [t.title, t.assignee].some((value) =>
      String(value || "").toLowerCase().includes(query.toLowerCase())
    )
  );
    return `
      <div class="panel stack" style="padding:var(--s-4)">
  <h3 class="section-title" style="margin-bottom:var(--s-2)">${title}</h3>
        ${
          colTasks.length
            ? colTasks
                .map(
                  (t) => `
              <div class="card" style="padding:var(--s-3)">
                <p style="font-weight:700;font-size:14px">${escapeHTML(t.title)}</p>
                <p class="muted" style="font-size:12px;margin-top:4px">${escapeHTML(t.assignee)} &middot; ${escapeHTML(t.due)}</p>
                <div class="row" style="margin-top:10px;gap:6px">
                  ${statusKey !== "pending" ? `<button class="btn btn-glass" data-move="${t.id}:pending" style="min-height:30px;padding:0 10px;font-size:12px">Pending</button>` : ""}
                  ${statusKey !== "progress" ? `<button class="btn btn-glass" data-move="${t.id}:progress" style="min-height:30px;padding:0 10px;font-size:12px">In progress</button>` : ""}
                  ${statusKey !== "completed" ? `<button class="btn btn-primary" data-move="${t.id}:completed" style="min-height:30px;padding:0 10px;font-size:12px">Done</button>` : ""}
                </div>
              </div>`
                )
                .join("")
            : `<p class="muted" style="font-size:13px;padding:var(--s-3) 0">No tasks in ${title.toLowerCase()}.</p>`
        }
      </div>`;
  };

  root.innerHTML = `
    <div class="stack">
      <!-- Project Switcher -->
      <section class="panel stack">
        <div class="row" style="justify-content:space-between">
          <h1 class="section-title">My Teams & Workspace</h1>
          <div class="row">
            ${myProjects
              .map(
                (p) =>
                  `<button class="btn ${p.id === activeProject.id ? "btn-primary" : "btn-glass"}" data-select-proj="${p.id}" style="min-height:38px">${escapeHTML(p.title)}</button>`
              )
              .join("")}
          </div>
        </div>
       <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap">
  <p class="muted">${escapeHTML(activeProject.description)}</p>
  ${isOwner ? `<button type="button" class="btn btn-glass" data-edit-project>Edit Project</button>` : ""}
</div>
        <div class="row" style="justify-content:space-between">
          <span class="chip" data-status="${activeProject.status}">${activeProject.progress}% complete</span>
          <small class="muted">Role: <b>${isOwner ? "Project Lead (Owner)" : "Team Member"}</b></small>
        </div>
        <div class="progress"><span style="width:${activeProject.progress}%"></span></div>
      </section>

      <!-- Team Roster & Join Requests -->
      <div class="dash">
        <section class="panel span-8 stack">
          <h2 class="section-title">Team roster (${activeProject.members.length}/${activeProject.teamSize})</h2>
          <div class="grid-cards">
            ${activeProject.members
              .map(
                (m) => `
              <div class="card" style="padding:var(--s-4)">
                <div class="row">
                  <span class="avatar" style="margin:0">${escapeHTML(m.initials)}</span>
                  <div>
                    <b>${escapeHTML(m.name)}</b>
                    <p class="muted" style="font-size:12px">${escapeHTML(m.role)}</p>
                  </div>
                </div>
                <div class="row" style="margin-top:10px;gap:6px">
                  ${(m.skills || []).map((s) => `<span class="chip">${escapeHTML(s)}</span>`).join("")}
                </div>
              </div>`
              )
              .join("")}
          </div>
        </section>

        <section class="panel span-4 stack">
          <h2 class="section-title">Join requests (${pendingRequests.length})</h2>
          ${
            pendingRequests.length
              ? pendingRequests
                  .map(
                    (r) => `
                <div class="card" style="padding:var(--s-3)">
                  <b>${escapeHTML(r.applicantName)}</b>
                  <p class="muted" style="font-size:13px;margin:4px 0">${escapeHTML(r.note)}</p>
                  <div class="row" style="gap:4px;margin-bottom:10px">
                    ${r.applicantSkills.map((s) => `<span class="chip">${escapeHTML(s)}</span>`).join("")}
                  </div>
                  ${
                    isOwner
                      ? `<div class="row">
                          <button class="btn btn-primary" data-req="${r.id}:accepted" style="min-height:34px;padding:0 14px">Accept</button>
                          <button class="btn btn-glass" data-req="${r.id}:rejected" style="min-height:34px;padding:0 14px">Decline</button>
                        </div>`
                      : `<small class="muted">Waiting for Team Lead approval</small>`
                  }
                </div>`
                  )
                  .join("")
              : `<p class="muted" style="font-size:14px">No pending join requests right now.</p>`
          }
        </section>
      </div>

      <!-- Workspace Task Board -->
      <section class="panel stack">
       <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap">
  <h2 class="section-title">Project workspace</h2>
  ${isOwner ? `<button type="button" class="btn btn-glass" data-delete-project style="color:#d45b70">Delete project</button>` : ""}
</div>
        <form id="add-task-form" class="row">
          <div class="field" style="flex:2;min-width:200px">
            <label class="sr-only" for="t-title">New task</label>
            <input id="t-title" required placeholder="Add a new task (e.g., Build login endpoint)" />
          </div>
          <div class="field" style="flex:1;min-width:150px">
            <label class="sr-only" for="t-assignee">Assign to</label>
            <input id="t-assignee" list="member-options" placeholder="Assign member" value="${escapeHTML(user.name)}" />
            <datalist id="member-options">
              ${activeProject.members.map((m) => `<option value="${escapeHTML(m.name)}"></option>`).join("")}
            </datalist>
          </div>
          <div class="field" style="flex:1;min-width:130px">
            <label class="sr-only" for="t-due">Due</label>
            <input id="t-due" placeholder="Due (e.g., Friday)" value="In 4 days" />
          </div>
          <button type="submit" class="btn btn-primary">+ Add task</button>
        </form>

        <div class="grid-cards" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">
          ${renderColumn("Pending", "pending", "planning")}
          ${renderColumn("In progress", "progress", "progress")}
          ${renderColumn("Completed", "completed", "ontrack")}
        </div>
      </section>
    </div>`;

 const search = document.getElementById("global-search");

search.oninput = () => {
  const query = search.value.trim();
  root.querySelector(".grid-cards[style*='grid-template-columns']").innerHTML = `
    ${renderColumn("Pending", "pending", "planning", query)}
    ${renderColumn("In progress", "progress", "progress", query)}
    ${renderColumn("Completed", "completed", "ontrack", query)}
  `;
};
    root.querySelectorAll("[data-select-proj]").forEach((btn) => {
      const editButton = root.querySelector("[data-edit-project]");

if (editButton) {
  editButton.onclick = async () => {
    const title = window.prompt("Project name:", activeProject.title);
    if (title === null) return;

    const description = window.prompt("Project description:", activeProject.description);
    if (description === null) return;

    if (title.trim().length < 3 || !description.trim()) {
      window.alert("Enter a project name (at least 3 characters) and description.");
      return;
    }

    try {
      await updateProject(activeProject.id, {
        title: title.trim(),
        description: description.trim()
      });

      await renderTeams(root);
    } catch (error) {
      window.alert(error.message || "Could not update project.");
    }
  };
}  
      const deleteButton = root.querySelector("[data-delete-project]");

  if (deleteButton) {
    deleteButton.onclick = async () => {
      const confirmed = window.confirm(
        `Are you sure you want to delete "${activeProject.title}"? This will permanently delete its tasks, team members, join requests, and deadlines. This cannot be undone.`
      );

      if (!confirmed) return;

      await deleteProject(activeProject.id);
      sessionStorage.removeItem("paperclipActiveProject");
      renderTeams(root);
    };
  }
    btn.onclick = () => {
      sessionStorage.setItem("paperclipActiveProject", btn.dataset.selectProj);
      renderTeams(root);
    };
  });

  root.querySelectorAll("[data-req]").forEach((btn) => {
    btn.onclick = async () => {
      const [reqId, decision] = btn.dataset.req.split(":");
      await respondToJoinRequest(Number(reqId), decision);
      renderTeams(root);
    };
  });

  root.querySelector("#add-task-form").onsubmit = async (e) => {
    e.preventDefault();
    await addTask({
      projectId: activeProject.id,
      title: root.querySelector("#t-title").value.trim(),
      assignee: root.querySelector("#t-assignee").value.trim(),
      due: root.querySelector("#t-due").value.trim()
    });
    renderTeams(root);
  };

  root.querySelectorAll("[data-move]").forEach((btn) => {
    btn.onclick = async () => {
      const [taskId, nextStatus] = btn.dataset.move.split(":");
      await updateTaskStatus(Number(taskId), nextStatus);
      renderTeams(root);
    };
  });
}