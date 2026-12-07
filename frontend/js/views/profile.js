import { getCurrentUser, updateUserProfile, getMyProjects } from "../services/api.js";
import { escapeHTML, getUserInitials } from "../utils/text.js";

export async function renderProfile(root) {
  const [user, myProjects] = await Promise.all([getCurrentUser(), getMyProjects()]);

  root.innerHTML = `
    <div class="dash">
      <section class="panel span-4 stack" style="text-align:center">
        <span class="avatar" style="width:72px;height:72px;font-size:24px;margin:0 auto">${escapeHTML(getUserInitials(user.name))}</span>
        <div>
          <h2>${escapeHTML(user.name)}</h2>
          <p class="muted">${escapeHTML(user.department)} &middot; ${escapeHTML(user.semester)}</p>
        </div>
        <p style="font-size:14px">${escapeHTML(user.bio)}</p>
        <div class="row" style="justify-content:center;gap:6px">
          ${user.skills.map((s) => `<span class="chip" data-status="progress">${escapeHTML(s)}</span>`).join("")}
        </div>
        <p class="muted" style="font-size:13px">Active in <b>${myProjects.length}</b> project team${myProjects.length === 1 ? "" : "s"}</p>
      </section>

      <section class="panel span-8 stack">
        <h1 class="section-title">Edit student profile</h1>
        <form id="profile-form" class="stack">
          <div class="grid-cards">
            <div class="field"><label for="u-name">Full name</label><input id="u-name" required value="${escapeHTML(user.name)}" /></div>
            <div class="field"><label for="u-email">University email</label><input id="u-email" type="email" required value="${escapeHTML(user.email)}" /></div>
            <div class="field"><label for="u-dept">Department</label><input id="u-dept" required value="${escapeHTML(user.department)}" /></div>
            <div class="field"><label for="u-sem">Semester</label><input id="u-sem" required value="${escapeHTML(user.semester)}" /></div>
          </div>
          <div class="field"><label for="u-bio">Short introduction</label><input id="u-bio" value="${escapeHTML(user.bio)}" /></div>
          <div class="field"><label for="u-skills">Technical skills (comma-separated)</label><input id="u-skills" value="${escapeHTML(user.skills.join(", "))}" /></div>
          <div class="row">
            <button type="submit" class="btn btn-primary">Save profile</button>
            <span id="profile-saved" class="muted" style="font-size:14px"></span>
          </div>
        </form>
      </section>
    </div>`;

  root.querySelector("#profile-form").onsubmit = async (e) => {
    e.preventDefault();
    const updated = await updateUserProfile({
      name: root.querySelector("#u-name").value.trim(),
      email: root.querySelector("#u-email").value.trim(),
      department: root.querySelector("#u-dept").value.trim(),
      semester: root.querySelector("#u-sem").value.trim(),
      bio: root.querySelector("#u-bio").value.trim(),
      skills: root.querySelector("#u-skills").value.split(",").map((s) => s.trim()).filter(Boolean)
    });
    const initials = getUserInitials(updated.name);
    document.getElementById("topbar-avatar").textContent = initials;
    document.getElementById("rail-avatar").textContent = initials;
    document.querySelector("#rail-name b").textContent = updated.name;
    renderProfile(root);
  };
}