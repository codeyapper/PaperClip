import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { requireAuth } from "./middleware/auth.js";
import { notFound, errorHandler } from "./middleware/errors.js";
import authRoutes from "./routes/auth.js";
import meRoutes from "./routes/me.js";
import projectRoutes from "./routes/projects.js";
import joinRequestRoutes from "./routes/joinRequests.js";
import taskRoutes from "./routes/tasks.js";
import personalTodoRoutes from "./routes/personalTodos.js";
import insightRoutes from "./routes/insights.js";
import assistantRoutes from "./routes/assistant.js";

// Builds the Express app. The database and settings are passed in so tests can use an in-memory database.
export function createApp({ db, config }) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

  // Public routes: sign up and log in (rate limited against password guessing)
  if (config.rateLimit) app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false }));
  app.use("/api/auth", authRoutes(db));

  // Everything below needs a valid login token
  app.use("/api", requireAuth);
  app.use("/api/me", meRoutes(db));
  app.use("/api/projects", projectRoutes(db));
  app.use("/api", joinRequestRoutes(db));
  app.use("/api", taskRoutes(db));
  app.use("/api", personalTodoRoutes(db));
  app.use("/api", insightRoutes(db));
  app.use("/api/assistant", assistantRoutes());

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
