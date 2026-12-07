import { createProject } from "../services/api.js";
import { escapeHTML } from "../utils/text.js";

function generateBlueprint(promptText) {
  const clean = promptText.trim();
  const lower = clean.toLowerCase();

  let field = "Web Development";
  let stack = ["HTML5", "CSS3", "JavaScript", "Node.js", "PostgreSQL"];
  if (lower.includes("attendance") || lower.includes("vision") || lower.includes("ai")) {
    field = "AI & Vision";
    stack = ["Python", "OpenCV", "FastAPI", "HTML/CSS", "SQLite"];
  } else if (lower.includes("mobile") || lower.includes("flutter") || lower.includes("app")) {
    field = "Mobile";
    stack = ["Flutter", "Dart", "Firebase", "REST API"];
  }

  const title = clean.length > 42 ? clean.slice(0, 42) + "..." : clean.charAt(0).toUpperCase() + clean.slice(1);

  return {
    title,
    field,
    overview: `An academic platform designed to solve "${clean}" with a modular architecture, clean user workflows, and measurable semester milestones.`,
    skillsNeeded: stack,
    teamSize: 4,
    tasks: [
      `Define functional requirements & ERD for ${title}`,
      `Build responsive UI wireframes and core screens`,
      `Implement backend API endpoints and database tables`,
      `Integrate core logic and test end-to-end user flows`,
      `Prepare final documentation and live presentation demo`
    ]
  };
}

export async function renderAssistant(root) {
  let currentBlueprint = null;

  root.innerHTML = `
    <div class="stack">
      <section class="panel hero">
        <div>
          <h1>AI Project <em>Assistant</em></h1>
          <p style="margin-top:12px;max-width:540px">Describe your semester project idea. Generate a structured tech stack, required skills, and task breakdown—then save it directly into your workspace in one click.</p>
        </div>
        <pre class="ascii-orb" data-ascii-orb aria-hidden="true"></pre>
      </section>

      <section class="panel stack">
        <form id="ai-form" class="stack">
          <div class="field">
            <label for="ai-prompt">What do you want to build?</label>
            <input id="ai-prompt" required placeholder="e.g., Smart university attendance system using facial recognition" />
          </div>
          <div class="row">
            <button type="submit" class="btn btn-primary">Generate project blueprint</button>
            <button type="button" class="btn btn-glass" data-sample="Smart university attendance system">Try sample idea</button>
          </div>
        </form>
      </section>

      <div id="blueprint-output"></div>
    </div>`;

  const output = root.querySelector("#blueprint-output");

  function renderBlueprint(bp) {
    currentBlueprint = bp;
    output.innerHTML = `
      <section class="panel stack">
        <div class="row" style="justify-content:space-between">
          <div>
            <span class="chip" data-status="ontrack">${escapeHTML(bp.field)}</span>
            <h2 style="margin-top:8px">${escapeHTML(bp.title)}</h2>
          </div>
          <button class="btn btn-primary" id="save-as-project">Save as project</button>
        </div>
        <p>${escapeHTML(bp.overview)}</p>
        <div>
          <b style="font-size:14px">Recommended stack & skills needed:</b>
          <div class="row" style="margin-top:8px;gap:6px">
            ${bp.skillsNeeded.map((s) => `<span class="chip">${escapeHTML(s)}</span>`).join("")}
          </div>
        </div>
        <div>
          <b style="font-size:14px">Generated development tasks:</b>
          <ul class="tasks" style="padding-left:0">
            ${bp.tasks.map((t, i) => `<li><span><b>0${i + 1}.</b> ${escapeHTML(t)}</span></li>`).join("")}
          </ul>
        </div>
      </section>`;

    output.querySelector("#save-as-project").onclick = async () => {
      const created = await createProject({
        title: currentBlueprint.title,
        field: currentBlueprint.field,
        description: currentBlueprint.overview,
        skillsNeeded: currentBlueprint.skillsNeeded,
        teamSize: currentBlueprint.teamSize,
        initialTasks: currentBlueprint.tasks
      });
      sessionStorage.setItem("paperclipActiveProject", created.id);
      location.hash = "#teams";
    };
  }

  root.querySelector("[data-sample]").onclick = (e) => {
    const val = e.target.dataset.sample;
    root.querySelector("#ai-prompt").value = val;
    renderBlueprint(generateBlueprint(val));
  };

  root.querySelector("#ai-form").onsubmit = (e) => {
    e.preventDefault();
    renderBlueprint(generateBlueprint(root.querySelector("#ai-prompt").value));
  };
}