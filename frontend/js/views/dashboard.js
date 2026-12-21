import {
  getCurrentUser,
  getMyProjects,
  getTasks,
  getDeadlines,
  getPersonalTodos,
  addPersonalTodo,
  updatePersonalTodo,
  deletePersonalTodo,
} from "../services/api.js";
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
  const [user, projects, tasks, deadlines, personalTodos] = await Promise.all([
  getCurrentUser(),
  getMyProjects(),
  getTasks(),
  getDeadlines(),
  getPersonalTodos(),
]);
const firstName = user.name?.trim().split(/\s+/)[0] || "there";
  const openCount = tasks.filter((t) => !t.done).length;

  const personalTodoItems = personalTodos.map((todo) => `
  <li class="personal-todo-item">
    <label>
      <input type="checkbox" data-personal-todo="${todo.id}" ${todo.completed ? "checked" : ""} />
      <span>${escapeHTML(todo.title)}</span>
    </label>
    <button type="button" class="todo-delete" data-delete-todo="${todo.id}" aria-label="Delete ${escapeHTML(todo.title)}">&times;</button>
  </li>
`).join("");
  const deadlineItems = deadlines.map((d) => `
    <li class="deadline" style="--bar:${d.bar}"><div><b>${escapeHTML(d.title)}</b><small>${escapeHTML(d.project)}, ${fmt(d.due)}</small></div></li>`).join("");

  root.innerHTML = `
    <div class="dash">
      <section class="panel hero span-8" aria-label="Welcome">
        <div>
          <h1>${greeting()}<br /><em>${escapeHTML(firstName)}</em></h1>
          <p style="margin-top:8px"><span id="hero-open">${openCount}</span> open tasks. Keep creating, one project at a time.</p>
          <div class="row" style="margin-top:14px">
            <a class="btn btn-primary" href="#explore">New project</a>
            <a class="btn btn-glass" href="#explore">Find a team</a>
          </div>
        </div>
        <pre class="ascii-orb" data-ascii-orb aria-hidden="true"></pre>
      </section>

      <div class="span-4 stack" style="display:flex;flex-direction:column;align-items:center">
        <p class="sticky">Small steps make big progress.</p>
        <section class="window personal-todo-window" style="width:100%" aria-labelledby="todo-h">
  <div class="window-bar">
    <h2 id="todo-h" style="font:inherit">My To-do</h2>
    <span aria-hidden="true"><i></i><i></i></span>
  </div>

  <form id="personal-todo-form" class="personal-todo-form">
    <input
      type="text"
      id="personal-todo-input"
      placeholder="Add a personal task..."
      maxlength="120"
      required
      aria-label="New personal task"
    />
    <button type="submit" aria-label="Add task">+</button>
  </form>

  <ul class="tasks personal-todo-list" id="personal-todo-list">
    ${personalTodoItems || '<li class="muted">No personal tasks yet. Add one above!</li>'}
  </ul>
</section>
      </div>

      <section class="span-8" aria-labelledby="projects-h" style="margin-top:0"
      >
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

  const todoList = root.querySelector("#personal-todo-list");
  const todoForm = root.querySelector("#personal-todo-form");
  const todoInput = root.querySelector("#personal-todo-input");

  function renderPersonalTodos() {
    todoList.innerHTML = personalTodos.length
      ? personalTodos.map((todo) => `
          <li class="personal-todo-item">
            <label>
              <input type="checkbox" data-personal-todo="${todo.id}" ${todo.completed ? "checked" : ""} />
              <span>${escapeHTML(todo.title)}</span>
            </label>
            <button type="button" class="todo-delete" data-delete-todo="${todo.id}" aria-label="Delete ${escapeHTML(todo.title)}">&times;</button>
          </li>
        `).join("")
      : '<li class="muted">No personal tasks yet. Add one above!</li>';
  }

  todoForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const title = todoInput.value.trim();
    if (!title) return;

    const todo = await addPersonalTodo(title);
    personalTodos.unshift(todo);
    todoInput.value = "";
    renderPersonalTodos();
  });

  todoList.addEventListener("change", async (event) => {
    const checkbox = event.target.closest("[data-personal-todo]");
    if (!checkbox) return;

    const todo = personalTodos.find((item) => item.id === Number(checkbox.dataset.personalTodo));
    if (!todo) return;

    await updatePersonalTodo(todo.id, checkbox.checked);
    todo.completed = checkbox.checked;
    renderPersonalTodos();
  });

  todoList.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-delete-todo]");
    if (!button) return;

    const id = Number(button.dataset.deleteTodo);
    await deletePersonalTodo(id);

    const index = personalTodos.findIndex((todo) => todo.id === id);
    if (index !== -1) personalTodos.splice(index, 1);

    renderPersonalTodos();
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