import { defineConfig, devices } from "@playwright/test";

// Note: Studio's playwright.config.ts wraps `lovable-agent-playwright-config`,
// a package only available in that project's hosted CI runner. It isn't
// installed in this checkout, so analyst-os uses @playwright/test's own
// defineConfig directly to stay runnable locally (`bun run test:analyst-os:e2e`).
export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: "http://localhost:8081",
    trace: "on-first-retry",
  },
  webServer: {
    command: "bun run dev",
    url: "http://localhost:8081",
    reuseExistingServer: !process.env.CI,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
