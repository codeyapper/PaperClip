import { escapeHTML } from "../utils/text.js";
import { mountCat } from "../components/ascii-cat.js";

// Sample cards for the landing page. Later these come from services/api.js.
const featuredProjects = [
  { number: "01", title: "Campus Connect", category: "Web Development", membersNeeded: "2 members needed", url: "app.html#explore" },
  { number: "02", title: "Study Buddy", category: "Mobile App", membersNeeded: "3 members needed", url: "app.html#explore" },
];

const featuredProjectsList = document.getElementById("featuredProjectsList");
const navItems = document.querySelectorAll(".nav-item");

featuredProjectsList.innerHTML = featuredProjects
  .map(
    (project) => `
  <article class="featured-item">
      <div class="row">
        <span class="project-index">${escapeHTML(project.number)}</span>
        <div>
          <h3 style="font-size:14.5px">${escapeHTML(project.title)}</h3>
          <p class="muted" style="font-size:12.5px">${escapeHTML(project.category)} &middot; ${escapeHTML(project.membersNeeded)}</p>
        </div>
      </div>
      <a href="login.html" class="btn btn-glass" style="min-height:32px;padding:0 12px">View</a>
    </article>`
  )

  .join("");

navItems.forEach((link) => {
  link.addEventListener("click", () => {
    navItems.forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
  });
});


mountCat();

