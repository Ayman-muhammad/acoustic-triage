import { test, expect } from "@playwright/test";

import { ADMIN_EMAIL, ADMIN_PASSWORD, logoutIfSignedIn } from "./helpers";

test.describe("Login", () => {
  test("valid credentials navigate to /overview", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill(ADMIN_EMAIL);
    await page.getByLabel(/password/i).fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/overview/);
    await expect(
      page.getByRole("heading", { name: /overview/i })
    ).toBeVisible();
  });

  test("wrong password shows generic error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill(ADMIN_EMAIL);
    await page.getByLabel(/password/i).fill("wrong-password-does-not-exist");
    await page.getByRole("button", { name: /sign in/i }).click();

    /*
     * Next.js injects its own element with role="alert" for route-change
     * announcements (`#__next-route-announcer__`). Using plain
     * `getByRole("alert")` matches both that element and our error
     * message, which triggers a strict-mode violation. Filter by text to
     * match only the app's error paragraph.
     */
    const alert = page
      .getByRole("alert")
      .filter({ hasText: /invalid credentials/i });
    await expect(alert).toBeVisible({ timeout: 10_000 });
    await expect(page).not.toHaveURL(/\/overview/);
  });

  test("unauthenticated /overview redirects to /login", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/overview");
    await expect(page).toHaveURL(/\/login/);
  });

  test.afterEach(async ({ page }) => {
    await logoutIfSignedIn(page);
  });
});