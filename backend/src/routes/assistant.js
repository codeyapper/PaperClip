import { Router } from "express";
import { text } from "../utils/validate.js";

// Existing project blueprint generator — keep this feature working.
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

  const title = prompt.length > 42
    ? prompt.slice(0, 42) + "..."
    : prompt.charAt(0).toUpperCase() + prompt.slice(1);

  return {
    title,
    field,
    overview: `An academic platform designed to solve "${prompt}" with a modular architecture, clean user workflows, and measurable semester milestones.`,
    skillsNeeded,
    teamSize: 4,
    tasks: [
      `Define functional requirements & ERD for ${title}`,
      "Build responsive UI wireframes and core screens",
      "Implement backend API endpoints and database tables",
      "Integrate core logic and test end-to-end user flows",
      "Prepare final documentation and live presentation demo",
    ],
  };
}

// Send a conversation to Gemini without exposing the API key to the frontend.
async function chatWithGemini(messages) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    const error = new Error("Gemini API key is missing from the backend .env file.");
    error.status = 503;
    throw error;
  }

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-helium:generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: "You are PaperClip AI Assistant, a friendly and helpful chatbot for university students. Answer greetings, general questions, programming questions, and student project questions. Help users plan projects, understand concepts, solve problems, and organize tasks. Use clear, beginner-friendly language. When relevant, relate your answers to student collaboration and project management. Do not claim to have accessed a user's private project data unless it is provided in the conversation."
          }]
        },
        contents: messages.map((message) => ({
          role: message.role,
          parts: [{ text: message.content }],
        })),
      }),
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      response.status === 429
        ? "Gemini's free usage limit has been reached. Please wait and try again later."
        : response.status === 403
          ? "Gemini could not authorize this API request. Please check the API key and project access."
          : response.status === 404
            ? "The selected Gemini model is not available for this API request."
            : "Gemini could not process your message. Please try again."
    );

    error.status = response.status === 429 ? 429 : 502;
    throw error;
  }

  const reply = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();

  if (!reply) {
    const error = new Error("Gemini returned an empty response. Please try again.");
    error.status = 502;
    throw error;
  }

  return reply;
}

// Mounted at /api/assistant
export default function assistantRoutes() {
  const r = Router();

  // Existing blueprint endpoint — do not remove.
  r.post("/blueprint", (req, res) => {
    res.json(
      buildBlueprint(text(req.body.prompt, "Idea", { min: 3, max: 200 }))
    );
  });

  // New conversational AI endpoint.
  r.post("/chat", async (req, res) => {
    try {
      const incoming = req.body.messages;

      if (!Array.isArray(incoming) || incoming.length === 0 || incoming.length > 12) {
        return res.status(400).json({
          error: "Please send between 1 and 12 conversation messages.",
        });
      }

      const messages = incoming.map((message) => {
        if (!message || !["user", "model"].includes(message.role)) {
          const error = new Error("Invalid conversation message.");
          error.status = 400;
          throw error;
        }

        return {
          role: message.role,
          content: text(message.content, "Message", { min: 1, max: 2000 }),
        };
      });

      if (messages[messages.length - 1].role !== "user") {
        return res.status(400).json({
          error: "The latest conversation message must be from the user.",
        });
      }

      const reply = await chatWithGemini(messages);
      return res.json({ reply });
    } catch (error) {
      return res.status(error.status || 500).json({
        error: error.status ? error.message : "The AI assistant is temporarily unavailable.",
      });
    }
  });

  return r;
}