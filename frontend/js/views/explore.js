import { getCurrentUser, getProjects, getJoinRequests, createProject, requestToJoinProject } from "../services/api.js";
import { escapeHTML } from "../utils/text.js";

const fmt = (d) => d.toLocaleDateString("en", { month: "short", day: "numeric" });

export async function renderExplore(root) {
  const [user, projects, requests] = await Promise.all([getCurrentUser(), getProjects(), getJoinRequests()]);
  let activeFilter = "All";

  function renderList(query = "") {
    const q = query.toLowerCase();
    const filtered = projects.filter((p) => {
      const matchesTab = activeFilter === "All" || p.field.toLowerCase().includes(activeFilter.toLowerCase());
      const matchesSearch =
        !q ||
        [p.title, p.field, p.description, ...p.skillsNeeded].some((s) => s.toLowerCase().includes(q));
      return matchesTab && matchesSearch;
    });

    const grid = root.querySelector("#explore-grid");
    if (!filtered.length) {
      grid.innerHTML = `
        <div class="panel span-8" style="grid-column:1/-1;text-align:center;padding:var(--s-6)">
          <h3>No matching projects found</h3>
          <p class="muted" style="margin-top:8px">Try clearing your filters or launch a new project idea above.</p>
        </div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((p) => {
        const isMember = p.members.some((m) => m.id === user.id);
        const isPending = requests.some((r) => r.projectId === p.id && r.applicantId === user.id && r.status === "pending");
        const openSpots = Math.max(0, p.teamSize - p.members.length);

        let actionBtn = `<button class="btn btn-primary" data-join="${p.id}">Request to join</button>`;
        if (isMember) actionBtn = `<a class="btn btn-glass" href="#teams">Open workspace</a>`;
        else if (isPending) actionBtn = `<span class="chip" data-status="planning">Request sent</span>`;
        else if (openSpots === 0) actionBtn = `<span class="chip">Team full</span>`;

        return `
          <article class="card" style="display:flex;flex-direction:column;justify-content:space-between">
            <div>
              <div class="cover" data-tone="${p.tone}">
                <span class="chip" data-status="${p.status}">${openSpots} spot${openSpots === 1 ? "" : "s"} left</span>
              </div>
          <div class="card-body stack">
  <div>
    <h3 class="project-title"><a href="#project" data-view-project="${p.id}" style="color:inherit;text-decoration:none">${escapeHTML(p.title)}</a></h3>
    <small class="muted">Led by ${escapeHTML(p.ownerName)} &middot; Due ${fmt(p.due)}</small>
                </div>
                <p style="font-size:14px">${escapeHTML(p.description)}</p>
                <div class="row" style="gap:6px">
                  ${p.skillsNeeded.map((s) => `<span class="chip">${escapeHTML(s)}</span>`).join("")}
                </div>
              </div>
            </div>
            <div class="card-foot" style="padding-top:var(--s-2)">
              <div class="avatars">
                ${p.members.map((m) => `<span class="avatar" title="${escapeHTML(m.name)}">${escapeHTML(m.initials)}</span>`).join("")}
              </div>
              ${actionBtn}
            </div>
          </article>`;
      })
      .join("");
  }

  root.innerHTML = `
    <div class="stack">
      <section class="panel stack">
        <div class="row" style="justify-content:space-between">
          <div>
            <h1 class="section-title">Explore academic projects</h1>
            <p class="muted" style="margin-top:4px">Find teammates with complementary skills or pitch your own semester project.</p>
          </div>
          <button class="btn btn-primary" id="toggle-new-project">+ Post a project</button>
        </div>

        <form id="new-project-form" class="panel stack" hidden style="background:rgba(255,255,255,0.75)">
          <h2 style="font-size:16px">Launch a new project (you become Team Lead)</h2>
          <div class="grid-cards">
            <div class="field"><label for="p-title">Project title</label><input id="p-title" required placeholder="e.g., Campus Lost & Found" /></div>
            <div class="field"><label for="p-field">Category</label><input id="p-field" required placeholder="e.g., Web Development, AI & Vision" /></div>
            <div class="field"><label for="p-skills">Skills needed (comma-separated)</label><input id="p-skills" required placeholder="HTML, CSS, Node.js, SQL" /></div>
            <div class="field"><label for="p-size">Target team size</label><input id="p-size" type="number" min="2" max="8" value="4" required /></div>
          </div>
          <div class="field"><label for="p-desc">Description</label><input id="p-desc" required placeholder="What problem does it solve and what are you building?" /></div>
          <div class="row">
            <button type="submit" class="btn btn-primary">Publish project</button>
            <button type="button" class="btn btn-glass" id="cancel-new-project">Cancel</button>
          </div>
        </form>

        <div class="row" id="filter-chips">
          ${["All", "Development", "UI and UX", "AI & Vision", "Mobile"]
            .map((cat) => `<button class="btn ${cat === "All" ? "btn-primary" : "btn-glass"}" data-filter="${cat}" style="min-height:36px;padding:0 16px">${cat}</button>`)
            .join("")}
        </div>
      </section>

      <section class="grid-cards" id="explore-grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))"></section>
    </div>`;

  renderList();

  const form = root.querySelector("#new-project-form");
  root.querySelector("#toggle-new-project").onclick = () => (form.hidden = !form.hidden);
  root.querySelector("#cancel-new-project").onclick = () => (form.hidden = true);

  form.onsubmit = async (e) => {
    e.preventDefault();
    await createProject({
      title: root.querySelector("#p-title").value.trim(),
      field: root.querySelector("#p-field").value.trim(),
      description: root.querySelector("#p-desc").value.trim(),
      skillsNeeded: root.querySelector("#p-skills").value.split(",").map((s) => s.trim()).filter(Boolean),
      teamSize: root.querySelector("#p-size").value
    });
    renderExplore(root);
  };

  root.querySelector("#filter-chips").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    activeFilter = btn.dataset.filter;
    root.querySelectorAll("[data-filter]").forEach((b) => {
      b.className = b.dataset.filter === activeFilter ? "btn btn-primary" : "btn btn-glass";
    });
    renderList(document.getElementById("global-search").value.trim());
  });

  root.querySelector("#explore-grid").addEventListener("click", async (e) => {
    const viewLink = e.target.closest("[data-view-project]");
if (viewLink) sessionStorage.setItem("paperclipViewProject", viewLink.dataset.viewProject);
    const joinBtn = e.target.closest("[data-join]");
    if (!joinBtn) return;
    await requestToJoinProject(Number(joinBtn.dataset.join));
    renderExplore(root);
  });

  const search = document.getElementById("global-search");
  search.oninput = () => renderList(search.value.trim());
}