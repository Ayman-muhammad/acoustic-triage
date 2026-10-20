import { defineConfig, devices } from "@playwright/test";

/*
 * Playwright config for A-Triage end-to-end tests.
 *
 * The suite assumes a running backend on 127.0.0.1:8000 and a running
 * dashboard on 127.0.0.1:3000. The `webServer` blocks below would normally
 * start those processes automatically; they are commented out because the
 * A-Triage dashboard reads environment variables from `.env.local` and the
 * backend reads from `.env`, and running them from Playwright would
 * require orchestrating that startup, which the developer or CI does
 * explicitly. See tests/e2e/README.md for the exact startup sequence.
 *
 * If you prefer automated startup, uncomment the webServer blocks and
 * adjust to your environment.
 */
export default defineConfig({
  testDir: ".",
  fullyParallel: false,        // Sequential: tests share the backend DB.
  retries: 0,                  // No retries: a failing test is a real bug.
  workers: 1,                  // Single worker to keep state deterministic.
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure"
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] }
    }
  ]
  // webServer: [
  //   {
  //     command: "uvicorn app.main:app --port 8000",
  //     cwd: "../../backend",
  //     url: "http://127.0.0.1:8000/api/v1/health",
  //     reuseExistingServer: true
  //   },
  //   {
  //     command: "npm run dev",
  //     cwd: "../../dashboard",
  //     url: "http://127.0.0.1:3000",
  //     reuseExistingServer: true
  //   }
  // ]
});