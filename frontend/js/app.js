
import { renderDashboard } from "./views/dashboard.js";
import { renderExplore } from "./views/explore.js";
import { renderProjectDetails } from "./views/project-details.js";
import { renderTeams } from "./views/teams.js";
import { renderAssistant } from "./views/assistant.js";
import { renderAnalytics } from "./views/analytics.js";
import { renderProfile } from "./views/profile.js";
import { mountOrbs } from "./components/ascii-orb.js";
import { getCurrentUser, getProfileAvatar, isLoggedIn, logout } from "./services/api.js";
import { getUserInitials, escapeHTML } from "./utils/text.js";

if (!isLoggedIn()) {
  location.replace("login.html");
  await new Promise(() => {});
}

const routes = [
  { id: "home", label: "Home", tab: true, view: renderDashboard },
  { id: "explore", label: "Explore", tab: true, view: renderExplore },
  { id: "project", label: "Project", tab: false, view: renderProjectDetails },
  { id: "teams", label: "My teams", tab: true, view: renderTeams },
  { id: "assistant", label: "Assistant", tab: true, view: renderAssistant },
  { id: "analytics", label: "Analytics", tab: false, view: renderAnalytics },
  { id: "profile", label: "Profile", tab: true, view: renderProfile },
];

const groups = [
  { label: "Workspace", ids: ["home", "explore", "teams", "assistant"] },
  { label: "Your space", ids: ["profile", "analytics"] },
];

const view = document.getElementById("view");
const search = document.getElementById("global-search");
const byId = (id) => routes.find((r) => r.id === id);
const link = (r) => `<a class="nav-item" href="#${r.id}" data-route="${r.id}">${r.label}</a>`;

document.getElementById("main-nav").innerHTML = groups
  .map((g) => `<details class="nav-group" open><summary>${g.label}</summary>${g.ids.map((id) => link(byId(id))).join("")}</details>`)
  .join("");
document.getElementById("tab-nav").innerHTML = routes.filter((r) => r.tab).map(link).join("");

const topbar = document.querySelector(".topbar");
const menu = document.createElement("div");
menu.className = "account-menu";
menu.hidden = true;
menu.innerHTML = `
  <a href="#profile" id="menu-profile">Profile &amp; settings</a>
  <button type="button" class="danger" id="menu-logout">Log out</button>
`;
topbar.appendChild(menu);

const topAvatar = document.getElementById("topbar-avatar");
const railUser = document.querySelector(".rail-user");

topAvatar.setAttribute("role", "button");
topAvatar.setAttribute("tabindex", "0");
topAvatar.setAttribute("title", "Account menu");

topAvatar.addEventListener("click", (e) => {
  e.stopPropagation();
  menu.hidden = !menu.hidden;
});
railUser.addEventListener("click", () => {
  location.hash = "#profile";
});
document.addEventListener("click", () => {
  menu.hidden = true;
});
menu.querySelector("#menu-logout").addEventListener("click", () => {
  logout();
  window.location.href = "login.html";
});

async function navigate() {
  const route = byId(location.hash.slice(1)) || routes[0];
  document.querySelectorAll("[data-route]").forEach((a) => {
    if (a.dataset.route === route.id) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.title = `${route.label} | PaperClip`;
  search.oninput = null;
  search.value = "";
  try {
    if (route.view) await route.view(view);
  } catch (err) {
    view.innerHTML = `<section class="panel stack"><h1 class="section-title">We could not load this page</h1><p class="muted">${escapeHTML(err.message)}</p></section>`;
  }
  mountOrbs(view);
  view.focus({ preventScroll: true });
}

getCurrentUser().then(async (u) => {
  const initials = getUserInitials(u.name);
  const avatarUrl = u.hasAvatar ? await getProfileAvatar() : null;

  const avatarContent = avatarUrl
    ? `<img src="${avatarUrl}" alt="Profile photo" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`
    : escapeHTML(initials);

  topAvatar.innerHTML = avatarContent;
  document.getElementById("rail-avatar").innerHTML = avatarContent;
  document.querySelector("#rail-name b").textContent = u.name;
}).catch(() => {});

window.addEventListener("hashchange", navigate);
navigate();
