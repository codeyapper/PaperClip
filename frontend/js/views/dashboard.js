import { getCurrentUser, getProjects, getTasks, getDeadlines, setTaskDone } from "../services/api.js";
import { escapeHTML } from "../utils/text.js";

const fmt = (d) => d.toLocaleDateString("en", { month: "short", day: "numeric" });
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning," : h < 18 ? "Good afternoon," : "Good evening,";
};

function projectCard(p) {
  return `
    <article class="card">
      <div class="cover" data-tone="${p.tone}"><span class="chip" data-status="${p.status}">${escapeHTML(p.statusLabel)}</span></div>
      <div class="card-body stack">
        <h3 class="project-title">${escapeHTML(p.title)}</h3>
        <p class="muted">${escapeHTML(p.field)}, due ${fmt(p.due)}</p>
        <div class="progress" role="progressbar" aria-label="${escapeHTML(p.title)} progress" aria-valuenow="${p.progress}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p.progress}%"></span></div>
      </div>
      <div class="card-foot">
        <div class="avatars">${p.members.map((m) => `<span class="avatar">${escapeHTML(m)}</span>`).join("")}</div>
        <a class="btn btn-glass icon-btn" href="#explore" aria-label="Open ${escapeHTML(p.title)}">&rarr;</a>
      </div>
    </article>`;
}

export async function renderDashboard(root) {
  const [user, projects, tasks, deadlines] = await Promise.all([getCurrentUser(), getProjects(), getTasks(), getDeadlines()]);
  const firstName = user.name.split(" ")[0];

  const taskItems = tasks.map((t) => `
    <li><label><input type="checkbox" data-task="${t.id}" ${t.done ? "checked" : ""} /><span>${escapeHTML(t.title)}</span><small>${escapeHTML(t.due)}</small></label></li>`).join("");
  const deadlineItems = deadlines.map((d) => `
    <li class="deadline" style="--bar:${d.bar}"><div><b>${escapeHTML(d.title)}</b><small>${escapeHTML(d.project)}, ${fmt(d.due)}</small></div></li>`).join("");

  root.innerHTML = `
    <div class="dash">
      <section class="panel hero span-8" aria-label="Welcome">
        <div>
          <h1>${greeting()}<br /><em>${escapeHTML(firstName)}</em></h1>
          <p style="margin-top:12px"><span id="hero-open"></span> tasks left today. Keep creating, one project at a time.</p>
          <div class="row" style="margin-top:20px">
            <a class="btn btn-primary" href="#explore">New project</a>
            <a class="btn btn-glass" href="#explore">Find a team</a>
          </div>
        </div>
        <pre class="ascii-orb" data-ascii-orb aria-hidden="true"></pre>
      </section>

      <section class="span-4" aria-labelledby="overview-h">
        <h2 class="section-title" id="overview-h">Overview</h2>
        <div class="stats">
          <div class="stat"><b data-stat="projects"></b><span class="muted">Active projects</span></div>
          <div class="stat"><b data-stat="open"></b><span class="muted">Tasks to finish</span></div>
          <div class="stat"><b data-stat="done"></b><span class="muted">Completed tasks</span></div>
          <div class="stat"><b data-stat="members"></b><span class="muted">Team members</span></div>
        </div>
        <p class="sticky" style="margin:var(--s-6) auto 0">Small steps make big progress.</p>
      </section>

      <section class="span-8" aria-labelledby="projects-h">
        <div class="row" style="justify-content:space-between;margin-bottom:var(--s-4)">
          <h2 class="section-title" id="projects-h">Your projects</h2>
          <a href="#explore">See all</a>
        </div>
        <div class="grid-cards" id="project-grid">${projects.map(projectCard).join("")}</div>
      </section>

      <section class="window span-4" aria-labelledby="todo-h">
        <div class="window-bar"><h2 id="todo-h" style="font:inherit">To-do</h2><span aria-hidden="true"><i></i><i></i></span></div>
        <ul class="tasks">${taskItems}</ul>
      </section>

      <section class="span-8" aria-labelledby="deadlines-h">
        <h2 class="section-title" id="deadlines-h">Upcoming deadlines</h2>
        <ul style="list-style:none;margin:var(--s-3) 0 0;padding:0">${deadlineItems}</ul>
      </section>
    </div>`;

  // Stats are computed from the data, so they can never drift out of date.
  async function refreshStats() {
    const current = await getTasks();
    const open = current.filter((t) => !t.done).length;
    const set = (key, value) => (root.querySelector(`[data-stat="${key}"]`).textContent = value);
    set("projects", projects.length);
    set("open", open);
    set("done", current.length - open);
    set("members", new Set(projects.flatMap((p) => p.members)).size);
    root.querySelector("#hero-open").textContent = open;
  }
  refreshStats();

  // Ticking a task saves it through the api layer, then updates the numbers.
  root.querySelector(".tasks").addEventListener("change", async (event) => {
    const box = event.target.closest("input[data-task]");
    if (!box) return;
    await setTaskDone(Number(box.dataset.task), box.checked);
    refreshStats();
  });

  // The top-bar search filters the project cards on this page.
  const grid = root.querySelector("#project-grid");
  const search = document.getElementById("global-search");
  search.oninput = () => {
    const query = search.value.trim();
    const q = query.toLowerCase();
    const matches = projects.filter((p) => [p.title, p.field, p.statusLabel].some((s) => s.toLowerCase().includes(q)));
    grid.innerHTML = matches.length ? matches.map(projectCard).join("") : `<p class="muted">No projects match "${escapeHTML(query)}".</p>`;
  };
}
