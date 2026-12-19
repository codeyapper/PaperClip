import { Router } from "express";
import { text } from "../utils/validate.js";

// Rule-based blueprint generator. To use a real AI model later, replace the body of buildBlueprint()
// with a call to the model API from THIS file (server side), so the API key never reaches the browser.
export function buildBlueprint(prompt) {
  const lower = prompt.toLowerCase();
  let field = "Web Development";
  let skillsNeeded = ["HTML5", "CSS3", "JavaScript", "Node.js", "PostgreSQL"];
  if (/attendance|vision|\bai\b/.test(lower)) {
    field = "AI & Vision";
    skillsNeeded = ["Python", "OpenCV", "FastAPI", "HTML/CSS", "SQLite"];
  } else if (/mobile|flutter|\bapp\b/.test(lower)) {
    field = "Mobile";
    skillsNeeded = ["Flutter", "Dart", "Firebase", "REST API"];
  }
  const title = prompt.length > 42 ? prompt.slice(0, 42) + "..." : prompt.charAt(0).toUpperCase() + prompt.slice(1);
  return {
    title, field,
    overview: `An academic platform designed to solve "${prompt}" with a modular architecture, clean user workflows, and measurable semester milestones.`,
    skillsNeeded, teamSize: 4,
    tasks: [
      `Define functional requirements & ERD for ${title}`,
      "Build responsive UI wireframes and core screens",
      "Implement backend API endpoints and database tables",
      "Integrate core logic and test end-to-end user flows",
      "Prepare final documentation and live presentation demo",
    ],
  };
}

// Mounted at /api/assistant
export default function assistantRoutes() {
  const r = Router();
  r.post("/blueprint", (req, res) => res.json(buildBlueprint(text(req.body.prompt, "Idea", { min: 3, max: 200 }))));
  return r;
}
