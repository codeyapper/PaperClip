
import { getMyProjects, getTasks } from "../services/api.js";
import { escapeHTML } from "../utils/text.js";

export async function renderAnalytics(root) {
  const [projects, tasks] = await Promise.all([
    getMyProjects(),
    getTasks(),
  ]);

  const statuses = ["pending", "progress", "completed"];

  const statusCounts = {
    pending: tasks.filter((t) => t.status === "pending").length,
    progress: tasks.filter((t) => t.status === "progress").length,
    completed: tasks.filter((t) => t.status === "completed").length,
  };

  const total = tasks.length;
  const completedPct = total
    ? Math.round((statusCounts.completed / total) * 100)
    : 0;

  const selectedTasks = (projectId) =>
    projectId === "all"
      ? tasks
      : tasks.filter((t) => String(t.projectId) === projectId);

  function renderDonut(filteredTasks) {
    const counts = {
      pending: filteredTasks.filter((t) => t.status === "pending").length,
      progress: filteredTasks.filter((t) => t.status === "progress").length,
      completed: filteredTasks.filter((t) => t.status === "completed").length,
    };

    const count = filteredTasks.length;
    const percentage = count
      ? Math.round((counts.completed / count) * 100)
      : 0;

    const pendingEnd = count ? (counts.pending / count) * 100 : 0;
    const progressEnd = count
      ? pendingEnd + (counts.progress / count) * 100
      : 0;

    const gradient = count
      ? `conic-gradient(
          #b9b0d8 0% ${pendingEnd}%,
          #5b8def ${pendingEnd}% ${progressEnd}%,
          #22b088 ${progressEnd}% 100%
        )`
      : "#e8e5f2";

    return `
      <div class="analytics-donut-wrap">
        <div class="analytics-donut" style="background:${gradient}">
          <div class="analytics-donut-center">
            <strong>${percentage}%</strong>
            <span>Completed</span>
          </div>
        </div>
      </div>

      <div class="analytics-legend">
        ${statuses.map((status) => `
          <div class="analytics-legend-item">
            <span class="analytics-legend-label">
              <span class="analytics-dot ${status}"></span>
              ${status === "progress" ? "In progress" :
                status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
            <b>${counts[status]}</b>
          </div>
        `).join("")}
      </div>

      <p class="analytics-subtitle">${count} tasks in total</p>
    `;
  }

  function renderWorkload(filteredTasks, projectId) {
    const relevantProjects = projectId === "all"
      ? projects
      : projects.filter((p) => String(p.id) === projectId);

    const members = new Map();

    relevantProjects.forEach((project) => {
      (project.members || []).forEach((member) => {
        if (!members.has(member.name)) {
          members.set(member.name, {
            name: member.name,
            pending: 0,
            progress: 0,
            completed: 0,
          });
        }
      });
    });

    filteredTasks.forEach((task) => {
      const name = task.assignee || "Unassigned";

      if (!members.has(name)) {
        members.set(name, {
          name,
          pending: 0,
          progress: 0,
          completed: 0,
        });
      }

      if (statuses.includes(task.status)) {
        members.get(name)[task.status]++;
      }
    });

    const people = [...members.values()].sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    const maxTasks = Math.max(
      1,
      ...people.map((person) =>
        person.pending + person.progress + person.completed
      )
    );

    if (!people.length) {
      return `<div class="analytics-empty">No teammates or tasks to display yet.</div>`;
    }

    return `
      <div class="analytics-workload-list">
        ${people.map((person) => {
          const personTotal =
            person.pending + person.progress + person.completed;

          return `
            <div class="analytics-person">
              <div class="analytics-person-heading">
                <span class="analytics-person-name">${escapeHTML(person.name)}</span>
                <span class="analytics-person-total">${personTotal} tasks</span>
              </div>

              <div
                class="analytics-stacked-bar"
                role="img"
                aria-label="${escapeHTML(person.name)}: ${person.pending} pending, ${person.progress} in progress, ${person.completed} completed"
              >
                <span class="pending" style="width:${(person.pending / maxTasks) * 100}%"></span>
                <span class="progress" style="width:${(person.progress / maxTasks) * 100}%"></span>
                <span class="completed" style="width:${(person.completed / maxTasks) * 100}%"></span>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  root.innerHTML = `
    <div class="analytics-page">
      <div>
        <h1 class="section-title">Progress & Analytics</h1>
        <p class="muted" style="font-size:13px;margin-top:6px">
          Understand task progress and team workload.
        </p>
      </div>

      <div class="analytics-grid">
        <section class="panel analytics-panel">
          <div>
            <h2 class="section-title">Task status</h2>
            <p class="analytics-subtitle">Overall task completion</p>
          </div>
          <div id="analytics-donut"></div>
        </section>

        <section class="panel analytics-panel">
          <div class="row" style="justify-content:space-between;flex-wrap:wrap">
            <div>
              <h2 class="section-title">Team workload</h2>
              <p class="analytics-subtitle">Tasks assigned to each teammate</p>
            </div>

            <label>
              <span class="sr-only">Filter workload by project</span>
              <select id="analytics-project-filter" class="analytics-filter">
                <option value="all">All projects</option>
                ${projects.map((p) => `
                  <option value="${p.id}">${escapeHTML(p.title)}</option>
                `).join("")}
              </select>
            </label>
          </div>

          <div class="analytics-bar-legend">
            <span><i class="analytics-dot pending"></i> Pending</span>
            <span><i class="analytics-dot progress"></i> In progress</span>
            <span><i class="analytics-dot completed"></i> Completed</span>
          </div>

          <div id="analytics-workload"></div>
        </section>
      </div>
    </div>
  `;

  const donut = root.querySelector("#analytics-donut");
  const workload = root.querySelector("#analytics-workload");
  const filter = root.querySelector("#analytics-project-filter");

  function updateCharts(projectId = "all") {
    const filtered = selectedTasks(projectId);

    donut.innerHTML = renderDonut(filtered);
    workload.innerHTML = renderWorkload(filtered, projectId);
  }

  filter.addEventListener("change", () => {
    updateCharts(filter.value);
  });

  updateCharts();
}
