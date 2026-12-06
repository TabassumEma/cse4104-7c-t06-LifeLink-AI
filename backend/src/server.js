import env from "./config/env.js";
import app from "./app.js";
import pool, { checkConnection } from "./config/db.js";

const server = app.listen(env.port, async () => {
  console.log(`LifeLink AI API running on http://localhost:${env.port}/api/v1`);
  try {
    const db = await checkConnection();
    console.log(`Connected to PostgreSQL (Supabase) database "${db.database}"`);
  } catch (err) {
    console.error("Could not connect to the database:", err.message);
  }
});

// Log unexpected errors instead of crashing silently; shut down cleanly on Ctrl+C / deploy
process.on("unhandledRejection", (reason) => console.error("Unhandled promise rejection:", reason));

function shutdown(signal) {
  console.log(`${signal} received, closing server...`);
  server.close(() => pool.end().then(() => process.exit(0)));
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
