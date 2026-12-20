
import {
  getCurrentUser,
  updateUserProfile,
  getMyProjects,
  getProfileAvatar,
  uploadProfileAvatar
} from "../services/api.js";

import { escapeHTML, getUserInitials } from "../utils/text.js";

export async function renderProfile(root) {
  const [user, myProjects] = await Promise.all([
    getCurrentUser(),
    getMyProjects()
  ]);

  let avatarUrl = user.hasAvatar ? await getProfileAvatar() : null;

  const avatarMarkup = () => avatarUrl
    ? `<img src="${avatarUrl}" alt="Profile photo"
        style="width:100%;height:100%;object-fit:cover;border-radius:50%">`
    : escapeHTML(getUserInitials(user.name));

  root.innerHTML = `
    <div class="dash">
      <section class="panel span-4 stack" style="text-align:center">
        <span class="avatar" id="profile-avatar"
          style="width:88px;height:88px;font-size:24px;margin:0 auto;overflow:hidden">
          ${avatarMarkup()}
        </span>

        <div>
          <h2 id="profile-name">${escapeHTML(user.name)}</h2>
          <p class="muted">
            ${escapeHTML(user.department)} &middot;
            ${escapeHTML(user.semester)}
          </p>
        </div>

        <p style="font-size:14px">${escapeHTML(user.bio)}</p>

        <div class="row" style="justify-content:center;gap:6px">
          ${user.skills.map((s) =>
            `<span class="chip" data-status="progress">${escapeHTML(s)}</span>`
          ).join("")}
        </div>

        <p class="muted" style="font-size:13px">
          Active in <b>${myProjects.length}</b>
          project team${myProjects.length === 1 ? "" : "s"}
        </p>
      </section>

      <section class="panel span-8 stack">
        <details id="profile-editor">
          <summary class="section-title" style="cursor:pointer">
            Edit Profile
          </summary>

          <form id="avatar-form" class="stack" style="margin-top:16px">
            <h3>Profile photo</h3>

            <input
              type="file"
              id="avatar-file"
              accept="image/jpeg,image/png,image/webp"
            />

            <p class="muted" style="font-size:12px">
              JPEG, PNG or WebP. Maximum size: 2 MB.
            </p>

            <div id="avatar-preview" style="display:none">
              <img id="avatar-preview-image" alt="Selected photo preview"
                style="width:88px;height:88px;object-fit:cover;border-radius:50%">
            </div>

            <div class="row">
              <button type="submit" class="btn btn-primary">
                Upload photo
              </button>
              <span id="avatar-message" class="muted"
                style="font-size:13px"></span>
            </div>
          </form>

          <hr style="border:0;border-top:1px solid var(--line);margin:20px 0">

          <h2 class="section-title">Edit student profile</h2>

          <form id="profile-form" class="stack">
            <div class="grid-cards">
              <div class="field">
                <label for="u-name">Full name</label>
                <input id="u-name" required
                  value="${escapeHTML(user.name)}">
              </div>

              <div class="field">
                <label for="u-email">University email</label>
                <input id="u-email" type="email" required
                  value="${escapeHTML(user.email)}">
              </div>

              <div class="field">
                <label for="u-dept">Department</label>
                <input id="u-dept" required
                  value="${escapeHTML(user.department)}">
              </div>

              <div class="field">
                <label for="u-sem">Semester</label>
                <input id="u-sem" required
                  value="${escapeHTML(user.semester)}">
              </div>
            </div>

            <div class="field">
              <label for="u-bio">Short introduction</label>
              <input id="u-bio" value="${escapeHTML(user.bio)}">
            </div>

            <div class="field">
              <label for="u-skills">Technical skills (comma-separated)</label>
              <input id="u-skills"
                value="${escapeHTML(user.skills.join(", "))}">
            </div>

            <div class="row">
              <button type="submit" class="btn btn-primary">
                Save profile
              </button>

              <button type="button" class="btn btn-secondary"
                id="profile-cancel">
                Cancel
              </button>

              <span id="profile-saved" class="muted"
                style="font-size:14px"></span>
            </div>
          </form>
        </details>
      </section>
    </div>
  `;

  const fileInput = root.querySelector("#avatar-file");
  const preview = root.querySelector("#avatar-preview");
  const previewImage = root.querySelector("#avatar-preview-image");

  fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];

    if (!file) {
      preview.style.display = "none";
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      alert("Please select a JPEG, PNG or WebP image.");
      fileInput.value = "";
      preview.style.display = "none";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Image must be 2 MB or smaller.");
      fileInput.value = "";
      preview.style.display = "none";
      return;
    }

    previewImage.src = URL.createObjectURL(file);
    preview.style.display = "block";
  });

  root.querySelector("#avatar-form").onsubmit = async (e) => {
    e.preventDefault();

    const file = fileInput.files[0];
    const message = root.querySelector("#avatar-message");

    if (!file) {
      message.textContent = "Choose a photo first.";
      return;
    }

    try {
      message.textContent = "Uploading...";
      await uploadProfileAvatar(file);

      if (avatarUrl) URL.revokeObjectURL(avatarUrl);
      avatarUrl = await getProfileAvatar();

      root.querySelector("#profile-avatar").innerHTML = avatarMarkup();

      const avatarHTML = avatarMarkup();
      document.getElementById("topbar-avatar").innerHTML = avatarHTML;
      document.getElementById("rail-avatar").innerHTML = avatarHTML;

      message.textContent = "Photo saved successfully.";
      fileInput.value = "";
      preview.style.display = "none";
    } catch (err) {
      message.textContent = err.message;
    }
  };

  root.querySelector("#profile-form").onsubmit = async (e) => {
    e.preventDefault();

    const message = root.querySelector("#profile-saved");

    try {
      const updated = await updateUserProfile({
        name: root.querySelector("#u-name").value.trim(),
        email: root.querySelector("#u-email").value.trim(),
        department: root.querySelector("#u-dept").value.trim(),
        semester: root.querySelector("#u-sem").value.trim(),
        bio: root.querySelector("#u-bio").value.trim(),
        skills: root.querySelector("#u-skills").value
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      });

      user.name = updated.name;

      document.querySelector("#rail-name b").textContent = updated.name;
      root.querySelector("#profile-name").textContent = updated.name;

      if (!avatarUrl) {
        const initials = getUserInitials(updated.name);
        document.getElementById("topbar-avatar").textContent = initials;
        document.getElementById("rail-avatar").textContent = initials;
        root.querySelector("#profile-avatar").textContent = initials;
      }

      message.textContent = "Profile saved successfully.";
    } catch (err) {
      message.textContent = err.message;
    }
  };

  root.querySelector("#profile-cancel").addEventListener("click", () => {
    root.querySelector("#profile-editor").open = false;
  });
}
