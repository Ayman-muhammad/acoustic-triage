import { test, expect } from "@playwright/test";

import { loginAsAdmin, logoutIfSignedIn } from "./helpers";

test.describe("Triage", () => {
  test("triage page renders the queue or empty state", async ({ page }) => {
    await loginAsAdmin(page);

    await page.goto("/triage");

    const emptyState = page.getByText(/triage queue is empty/i);
    const table = page.getByRole("table");

    await expect(emptyState.or(table)).toBeVisible({ timeout: 10_000 });
  });

  test("viewer cannot access triage", async ({ browser }) => {
    // Log in as a fresh viewer.
    const context = await browser.newContext();
    const page = await context.newPage();

    const email = `e2e-viewer-${Date.now()}@example.com`;
    await page.goto("/register");
    await page.getByLabel(/^email$/i).fill(email);
    await page.getByLabel(/^password$/i).fill("viewer-12-char-password");
    await page.getByRole("button", { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill("viewer-12-char-password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/overview/);

    await page.goto("/triage");
    await expect(
      page.getByText(/insufficient permissions/i)
    ).toBeVisible({ timeout: 10_000 });

    await context.close();
  });

  test.afterEach(async ({ page }) => {
    await logoutIfSignedIn(page);
  });
});