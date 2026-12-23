import "dotenv/config";

const required = ["DATABASE_URL", "JWT_SECRET"];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(", ")}. Copy .env.example to .env and fill them in.`);
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters long.");
  process.exit(1);
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL,
  dbSsl: process.env.DB_SSL !== "false",
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "24h",
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 12,
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
};
// CLIENT_URL may hold several comma-separated origins (e.g. local dev + deployed site)
env.allowedOrigins = [...new Set([
  ...env.clientUrl.split(",").map((o) => o.trim()).filter(Boolean),
  ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:5173", "http://localhost:3000"]),
])];
env.isProduction = env.nodeEnv === "production";

export default env;
