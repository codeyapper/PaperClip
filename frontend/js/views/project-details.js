
import { getCurrentUser, getProject, getJoinRequests, requestToJoinProject } from "../services/api.js";
import { escapeHTML } from "../utils/text.js";

const fmt = (d) => d.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });

export async function renderProjectDetails(root) {
  const id = Number(sessionStorage.getItem("paperclipViewProject"));
  const project = id ? await getProject(id).catch(() => null) : null;

  if (!project) {
    root.innerHTML = `<section class="panel stack"><h1 class="section-title">Project not found</h1><p class="muted">Pick a project from Explore to see its details.</p><div><a class="btn btn-primary" href="#explore">Back to Explore</a></div></section>`;
    return;
  }

  const [user, requests] = await Promise.all([getCurrentUser(), getJoinRequests()]);
  const isMember = project.members.some((m) => m.id === user.id);
  const isPending = requests.some((r) => r.projectId === project.id && r.applicantId === user.id && r.status === "pending");
  const openSpots = Math.max(0, project.teamSize - project.members.length);

  let action = `<button class="btn btn-primary" data-join>Request to join</button>`;
  if (isMember) action = `<a class="btn btn-glass" href="#teams">Open workspace</a>`;
  else if (isPending) action = `<span class="chip" data-status="planning">Request sent</span>`;
  else if (openSpots === 0) action = `<span class="chip">Team full</span>`;

  root.innerHTML = `
    <div class="stack">
      <a href="#explore" class="muted">&larr; Back to Explore</a>
      <section class="panel stack">
        <div class="row" style="justify-content:space-between">
          <div>
            <span class="chip" data-status="${project.status}">${escapeHTML(project.statusLabel)}</span>
            <h1 class="section-title" style="margin-top:8px">${escapeHTML(project.title)}</h1>
            <small class="muted">${escapeHTML(project.field)} &middot; Led by ${escapeHTML(project.ownerName)} &middot; Due ${fmt(project.due)}</small>
          </div>
          ${action}
        </div>
        <p>${escapeHTML(project.description)}</p>
        <div class="row" style="gap:6px">${project.skillsNeeded.map((s) => `<span class="chip">${escapeHTML(s)}</span>`).join("")}</div>
      </section>
      <section class="panel stack">
        <h2 class="section-title">Team (${project.members.length}/${project.teamSize})</h2>
        <div class="grid-cards">
          ${project.members.map((m) => `
            <div class="card" style="padding:var(--s-4)">
              <div class="row"><span class="avatar" style="margin:0">${escapeHTML(m.initials)}</span><div><b>${escapeHTML(m.name)}</b><p class="muted" style="font-size:12px">${escapeHTML(m.role)}</p></div></div>
              <div class="row" style="margin-top:10px;gap:6px">${(m.skills || []).map((s) => `<span class="chip">${escapeHTML(s)}</span>`).join("")}</div>
            </div>`).join("")}
        </div>
      </section>
    </div>`;

  root.querySelector("[data-join]")?.addEventListener("click", async () => {
    await requestToJoinProject(project.id);
    renderProjectDetails(root);
  });
}
