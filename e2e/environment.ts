import path from "node:path";
// E2E always uses disposable loopback services, never the application's database.
export const environment = {
  NODE_ENV: "production" as const,
  PORT: "3198",
  HOSTNAME: "127.0.0.1",
  APP_URL: "http://127.0.0.1:3198",
  APP_PUBLIC_URL: "http://127.0.0.1:3198",
  MONGODB_URI: "mongodb://127.0.0.1:27037/ai_study_e2e",
  REDIS_URL: "redis://127.0.0.1:6391",
  JWT_ACCESS_SECRET: "temporary-local-browser-test-access-key",
  JWT_REFRESH_SECRET: "temporary-local-browser-test-refresh-key",
  COOKIE_DOMAIN: "",
  UPLOAD_STORAGE: "local",
  UPLOAD_DIRECTORY: path.resolve("data/e2e"),
  EMAIL_ENABLED: "false",
  OPENAI_API_KEY: "",
  GEMINI_API_KEY: "",
  TELEGRAM_BOT_TOKEN: "",
  GOOGLE_CLIENT_ID: "",
  GOOGLE_CLIENT_SECRET: "",
  GOOGLE_REDIRECT_URI: "",
  NEXT_TELEMETRY_DISABLED: "1",
};
