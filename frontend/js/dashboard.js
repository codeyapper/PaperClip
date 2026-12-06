import { escapeHTML, getUserInitials } from "./utils/text.js";

function getGreetingPrefix() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function loadLoggedInUser() {
  const savedName =
    localStorage.getItem("paperclipFullName") ||
    localStorage.getItem("paperclipCurrentUser") ||
    localStorage.getItem("paperclipUserName");

  const fullName = savedName && savedName.trim() ? savedName.trim() : "there";
  const initials = getUserInitials(fullName);
  const savedAvatar = localStorage.getItem("paperclipUserAvatar");

  const greetingHeading = document.getElementById("greetingHeading");
  if (greetingHeading) {
    greetingHeading.innerHTML = `${getGreetingPrefix()}, <span id="userGreetingName">${escapeHTML(fullName)}</span> &#9728;&#65039;`;
  }

  const sidebarUserName = document.querySelector(".user-name");
  if (sidebarUserName && savedName && savedName.trim()) {
    sidebarUserName.textContent = savedName.trim();
  }

  const avatarCircle = document.querySelector(".avatar-circle");
  if (avatarCircle) {
    if (savedAvatar) {
      avatarCircle.innerHTML = `<img src="${escapeHTML(savedAvatar)}" alt="${escapeHTML(fullName)}" class="avatar-img" />`;
    } else if (savedName && savedName.trim()) {
      avatarCircle.textContent = initials;
    }
  }
}

const projectsData = [
  { id: 1, category: "WEB DEVELOPMENT", title: "PaperClip", description: "Student collaboration platform", progress: 68 },
  { id: 2, category: "MOBILE APP", title: "Study Buddy", description: "A small idea, growing together", progress: 42 },
  { id: 3, category: "PERSONAL", title: "Portfolio refresh", description: "Your work, in one place", progress: 85 }
];

const upcomingTasks = [
  { id: 101, title: "Finish dashboard wireframe", due: "Today", completed: false },
  { id: 102, title: "Review project requirements", due: "Tomorrow", completed: false },
  { id: 103, title: "Meet with your team", due: "Thu, 26 Nov", completed: false }
];

const projectsGrid = document.getElementById("projectsGrid");
const taskList = document.getElementById("taskList");
const searchInput = document.getElementById("projectSearch");
const navLinks = document.querySelectorAll(".nav-link");
const tasksToFinishCount = document.getElementById("tasksToFinishCount");
const completedTasksCount = document.getElementById("completedTasksCount");

function renderProjects(filterQuery = "") {
  const normalizedQuery = filterQuery.trim().toLowerCase();
  const filtered = projectsData.filter(
    (project) =>
      project.title.toLowerCase().includes(normalizedQuery) ||
      project.category.toLowerCase().includes(normalizedQuery) ||
      project.description.toLowerCase().includes(normalizedQuery)
  );

  if (filtered.length === 0) {
    projectsGrid.innerHTML = `<div class="empty-state">No projects match "${escapeHTML(filterQuery)}".</div>`;
    return;
  }

  projectsGrid.innerHTML = filtered
    .map(
      (project) => `
      <article class="project-card">
        <div>
          <p class="project-category">${escapeHTML(project.category)}</p>
          <h3 class="project-title">${escapeHTML(project.title)}</h3>
          <p class="project-desc">${escapeHTML(project.description)}</p>
        </div>

        <div class="project-progress-wrap">
          <div class="progress-meta">
            <span>Project progress</span>
            <span class="progress-percent">${project.progress}%</span>
          </div>
          <div class="progress-bar" role="progressbar" aria-valuenow="${project.progress}" aria-valuemin="0" aria-valuemax="100">
            <div class="progress-fill" style="width: ${project.progress}%;"></div>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

function updateTaskCounters() {
  const remaining = upcomingTasks.filter((t) => !t.completed).length;
  const newlyCompleted = upcomingTasks.filter((t) => t.completed).length;
  const totalCompleted = 12 + newlyCompleted;

  tasksToFinishCount.textContent = String(remaining).padStart(2, "0");
  completedTasksCount.textContent = String(totalCompleted).padStart(2, "0");
}

function renderTasks() {
  taskList.innerHTML = upcomingTasks
    .map(
      (task) => `
      <li class="task-item ${task.completed ? "completed" : ""}">
        <input
          type="checkbox"
          class="task-checkbox"
          data-task-id="${task.id}"
          ${task.completed ? "checked" : ""}
          aria-label="Mark '${escapeHTML(task.title)}' as completed"
        />
        <span class="task-title">${escapeHTML(task.title)}</span>
        <span class="task-due">&middot; ${escapeHTML(task.due)}</span>
      </li>
    `
    )
    .join("");

  document.querySelectorAll(".task-checkbox").forEach((checkbox) => {
    checkbox.addEventListener("change", (event) => {
      const taskId = Number(event.target.dataset.taskId);
      const targetTask = upcomingTasks.find((item) => item.id === taskId);
      if (targetTask) {
        targetTask.completed = event.target.checked;
        renderTasks();
        updateTaskCounters();
      }
    });
  });
}

searchInput.addEventListener("input", (event) => {
  renderProjects(event.target.value);
});

navLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    navLinks.forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
  });
});

// Initial render
loadLoggedInUser();
renderProjects();
renderTasks();
updateTaskCounters();