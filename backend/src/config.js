// All settings come from environment variables (see .env.example).
const isProd = process.env.NODE_ENV === "production";

export const config = {
  port: Number(process.env.PORT) || 4000,
  isProd,
  jwtSecret: process.env.JWT_SECRET || (isProd ? "" : "dev-only-secret-change-me"),
  corsOrigin: (process.env.CORS_ORIGIN || "http://127.0.0.1:5500,http://localhost:5500").split(",").map((s) => s.trim()),
  dbPath: process.env.DB_PATH || "./data/paperclip.db",
  seedDemo: process.env.SEED_DEMO === "true",
  rateLimit: true,
};

if (!config.jwtSecret) throw new Error("JWT_SECRET must be set when NODE_ENV=production");
