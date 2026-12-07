import { renderDashboard } from "./views/dashboard.js";
import { mountOrbs } from "./components/ascii-orb.js";
import { getCurrentUser } from "./services/api.js";
import { getUserInitials } from "./utils/text.js";

// One list drives the sidebar, the mobile tab bar and the router.
// "view" is the function that fills <main>. Pages not built yet use the placeholder.
const routes = [
  { id: "home", label: "Home", tab: true, view: renderDashboard },
  { id: "explore", label: "Explore", tab: true },
  { id: "teams", label: "My teams", tab: true },
  { id: "assistant", label: "Assistant", tab: true },
  { id: "analytics", label: "Analytics", tab: false },
  { id: "profile", label: "Profile", tab: true },
];
// The sidebar groups the same routes into collapsible sections.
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

function renderPlaceholder(root, label) {
  root.innerHTML = `<section class="panel stack"><h1 class="section-title">${label}</h1><p class="muted">This page is built in the next step.</p></section>`;
}

async function navigate() {
  const route = byId(location.hash.slice(1)) || routes[0];
  document.querySelectorAll("[data-route]").forEach((a) => {
    if (a.dataset.route === route.id) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.title = `${route.label} | PaperClip`;
  search.oninput = null; // each view decides what the search box does
  search.value = "";
  if (route.view) await route.view(view);
  else renderPlaceholder(view, route.label);
  mountOrbs(view);
  view.focus({ preventScroll: true }); // keyboard and screen-reader users land on the new page
}

getCurrentUser().then((u) => {
  const initials = getUserInitials(u.name);
  document.getElementById("topbar-avatar").textContent = initials;
  document.getElementById("rail-avatar").textContent = initials;
  document.querySelector("#rail-name b").textContent = u.name;
});
window.addEventListener("hashchange", navigate);
navigate();
