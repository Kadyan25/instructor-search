import { defineConfig, devices } from "@playwright/test";

// Records one walkthrough video for a reviewer. Kept apart from playwright.config.ts
// so the demo never runs with the e2e suite.
export default defineConfig({
  testDir: "tests/demo",
  outputDir: "test-results/demo",
  workers: 1,
  timeout: 180_000,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: process.env.DEMO_URL ?? "http://localhost:3000",
    viewport: { width: 1280, height: 800 },
    video: { mode: "on", size: { width: 1280, height: 800 } },
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
