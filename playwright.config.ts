import { defineConfig } from "@playwright/test";
import { environment } from "./e2e/environment";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 90000,
  use: {
    baseURL: environment.APP_URL,
    launchOptions: {
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    },
  },
  webServer: {
    command: "node scripts/start-standalone.mjs",
    url: environment.APP_URL + "/api/health",
    env: environment,
    reuseExistingServer: false,
    timeout: 60000,
  },
});
