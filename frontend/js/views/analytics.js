import { getMyProjects, getTasks, getActivity, resetDemoData } from "../services/api.js";
import { escapeHTML } from "../utils/text.js";

export async function renderAnalytics(root) {
  const [projects, tasks, activity] = await Promise.all([getMyProjects(), getTasks(), getActivity()]);
  const completed = tasks.filter((t) => t.done).length;
  const total = tasks.length;
  const overallPct = total ? Math.round((completed / total) * 100) : 0;

  root.innerHTML = `
    <div class="stack">
      <section class="panel stack">
        <div class="row" style="justify-content:space-between">
          <h1 class="section-title">Progress & Analytics</h1>
          <button class="btn btn-glass" id="reset-demo" style="min-height:36px">Reset sample data</button>
        </div>
        <div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">
          <div class="stat"><b>${projects.length}</b><span class="muted">Active projects</span></div>
          <div class="stat"><b>${total - completed}</b><span class="muted">Pending tasks</span></div>
          <div class="stat"><b>${completed}</b><span class="muted">Completed tasks</span></div>
          <div class="stat"><b>${overallPct}%</b><span class="muted">Overall completion</span></div>
        </div>
      </section>

      <div class="dash">
        <section class="panel span-8 stack">
          <h2 class="section-title">Project completion breakdown</h2>
          ${projects
            .map(
              (p) => `
            <div class="stack" style="gap:8px">
              <div class="row" style="justify-content:space-between">
                <b>${escapeHTML(p.title)}</b>
                <span class="muted">${p.progress}%</span>
              </div>
              <div class="progress"><span data-level="${p.progress >= 80 ? "high" : p.progress >= 40 ? "mid" : "low"}" style="width:${p.progress}%"></span></div>
            </div>`
            )
            .join("")}
        </section>

        <section class="panel span-4 stack">
          <h2 class="section-title">Recent activity</h2>
          <ul style="list-style:none;margin:0;padding:0">
            ${activity
              .map(
                (a) => `
              <li class="deadline" style="--bar:var(--primary)">
                <div><b style="font-weight:500;font-size:14px">${escapeHTML(a.text)}</b><small>${escapeHTML(a.time)}</small></div>
              </li>`
              )
              .join("")}
          </ul>
        </section>
      </div>
    </div>`;

  root.querySelector("#reset-demo").onclick = () => {
    resetDemoData();
    location.reload();
  };
}