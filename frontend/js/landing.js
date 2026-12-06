import { escapeHTML } from "./utils/text.js";

const featuredProjects = [
  {
    number: "01",
    title: "Campus Connect",
    category: "Web Development",
    membersNeeded: "2 members needed",
    url: "dashboard.html"
  },
  {
    number: "02",
    title: "Study Buddy",
    category: "Mobile App",
    membersNeeded: "3 members needed",
    url: "dashboard.html"
  }
];

const featuredProjectsList = document.getElementById("featuredProjectsList");
const navItems = document.querySelectorAll(".nav-item");

function renderFeaturedProjects() {
  featuredProjectsList.innerHTML = featuredProjects
    .map(
      (project) => `
      <article class="featured-card">
        <div class="featured-card-left">
          <span class="project-index">${escapeHTML(project.number)}</span>
          <div>
            <h3 class="featured-card-title">${escapeHTML(project.title)}</h3>
            <p class="featured-card-meta">${escapeHTML(project.category)} &middot; ${escapeHTML(project.membersNeeded)}</p>
          </div>
        </div>
        <a href="${escapeHTML(project.url)}" class="view-link">View</a>
      </article>
    `
    )
    .join("");
}

navItems.forEach((link) => {
  link.addEventListener("click", () => {
    navItems.forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
  });
});

renderFeaturedProjects();