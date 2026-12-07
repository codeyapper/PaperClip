import { getCurrentUser, getMyProjects, getTasks, getDeadlines, setTaskDone } from "../services/api.js";
import { escapeHTML } from "../utils/text.js";

const fmt = (d) => d.toLocaleDateString("en", { month: "short", day: "numeric" });
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning," : h < 18 ? "Good afternoon," : "Good evening,";
};
const progressLevel = (pct) => (pct >= 80 ? "high" : pct >= 40 ? "mid" : "low");

function projectCard(p) {
  return `
    <article class="card">
      <div class="cover" data-tone="${p.tone}"><span class="chip" data-status="${p.status}">${escapeHTML(p.statusLabel)}</span></div>
      <div class="card-body stack">
        <h3 class="project-title">${escapeHTML(p.title)}</h3>
        <p class="muted" style="font-size:13px">${escapeHTML(p.field)} &middot; due ${fmt(p.due)}</p>
        <div class="progress" role="progressbar" aria-label="${escapeHTML(p.title)} progress" aria-valuenow="${p.progress}" aria-valuemin="0" aria-valuemax="100">
          <span data-level="${progressLevel(p.progress)}" style="width:${p.progress}%"></span>
        </div>
      </div>
      <div class="card-foot">
        <div class="avatars">${p.members.map((m) => `<span class="avatar" title="${escapeHTML(m.name)}">${escapeHTML(m.initials || m)}</span>`).join("")}</div>
        <a class="btn btn-glass icon-btn" href="#teams" aria-label="Open ${escapeHTML(p.title)}">&rarr;</a>
      </div>
    </article>`;
}

export async function renderDashboard(root) {
  const [user, projects, tasks, deadlines] = await Promise.all([getCurrentUser(), getMyProjects(), getTasks(), getDeadlines()]);
  const firstName = user.name.split(" ")[0];
  const openCount = tasks.filter((t) => !t.done).length;

  const taskItems = tasks.map((t) => `
    <li><label><input type="checkbox" data-task="${t.id}" ${t.done ? "checked" : ""} /><span>${escapeHTML(t.title)}</span><small>${escapeHTML(t.due)}</small></label></li>`).join("");
  const deadlineItems = deadlines.map((d) => `
    <li class="deadline" style="--bar:${d.bar}"><div><b>${escapeHTML(d.title)}</b><small>${escapeHTML(d.project)}, ${fmt(d.due)}</small></div></li>`).join("");

  root.innerHTML = `
    <div class="dash">
      <section class="panel hero span-8" aria-label="Welcome">
        <div>
          <h1>${greeting()}<br /><em>${escapeHTML(firstName)}</em></h1>
          <p style="margin-top:8px"><span id="hero-open">${openCount}</span> tasks left today. Keep creating, one project at a time.</p>
          <div class="row" style="margin-top:14px">
            <a class="btn btn-primary" href="#explore">New project</a>
            <a class="btn btn-glass" href="#explore">Find a team</a>
          </div>
        </div>
        <pre class="ascii-orb" data-ascii-orb aria-hidden="true"></pre>
      </section>

      <div class="span-4 stack" style="display:flex;flex-direction:column;align-items:center">
        <p class="sticky">Small steps make big progress.</p>
        <section class="window" style="width:100%" aria-labelledby="todo-h">
          <div class="window-bar"><h2 id="todo-h" style="font:inherit">To-do</h2><span aria-hidden="true"><i></i><i></i></span></div>
          <ul class="tasks">${taskItems}</ul>
        </section>
      </div>

      <section class="span-8" aria-labelledby="projects-h" style="margin-top:-40px">
        <div class="row" style="justify-content:space-between;margin-bottom:var(--s-3)">
          <h2 class="section-title" id="projects-h">Your projects</h2>
          <a href="#explore" style="font-size:13px;font-weight:600">See all</a>
        </div>
        <div class="grid-cards" id="project-grid">${projects.map(projectCard).join("")}</div>
      </section>

      <section class="span-8" aria-labelledby="deadlines-h">
        <h2 class="section-title" id="deadlines-h">Upcoming deadlines</h2>
        <ul style="list-style:none;margin:var(--s-2) 0 0;padding:0">${deadlineItems}</ul>
      </section>
    </div>`;

  root.querySelector(".tasks").addEventListener("change", async (event) => {
    const box = event.target.closest("input[data-task]");
    if (!box) return;
    await setTaskDone(Number(box.dataset.task), box.checked);
    const current = await getTasks();
    root.querySelector("#hero-open").textContent = current.filter((t) => !t.done).length;
  });

  const grid = root.querySelector("#project-grid");
  const search = document.getElementById("global-search");
  search.oninput = () => {
    const query = search.value.trim();
    const q = query.toLowerCase();
    const matches = projects.filter((p) => [p.title, p.field, p.statusLabel].some((s) => s.toLowerCase().includes(q)));
    grid.innerHTML = matches.length ? matches.map(projectCard).join("") : `<p class="muted">No projects match "${escapeHTML(query)}".</p>`;
  };
}