import { test, expect } from "@playwright/test";

import { uniqueEmail, logoutIfSignedIn } from "./helpers";

test.describe("Registration", () => {
  test("creates a viewer account and lands on login", async ({ page }) => {
    const email = uniqueEmail("e2e-register");

    await page.goto("/register");
    await page.getByLabel(/^email$/i).fill(email);
    await page.getByLabel(/full name/i).fill("E2E Registration");
    await page.getByLabel(/^password$/i).fill("a-strong-12-char-password");
    await page.getByRole("button", { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill("a-strong-12-char-password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/overview/);
  });

  test("rejects a password shorter than 12 characters", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel(/^email$/i).fill(uniqueEmail("e2e-short"));

    /*
     * The register page has both a hint ("Password must be at least 12
     * characters") and a validation error with identical wording. Using
     * `getByText` would match both and fail strict mode. Target the
     * validation error specifically by its role and location under the
     * password input.
     *
     * The form field uses aria-invalid when validation fails, and the
     * error paragraph uses `text-danger`. We assert on both.
     */
    const passwordInput = page.getByLabel(/^password$/i);
    await passwordInput.fill("short");
    await page.getByRole("button", { name: /create account/i }).click();

    await expect(passwordInput).toHaveAttribute("aria-invalid", "true");

    // The error paragraph is a sibling of the password input's wrapper.
    // Use the danger-colored class as the discriminator between hint and error.
    const errorParagraph = page
      .locator("p.text-danger")
      .filter({ hasText: /at least 12 characters/i });
    await expect(errorParagraph).toBeVisible();

    await expect(page).toHaveURL(/\/register/);
  });

  test.afterEach(async ({ page }) => {
    await logoutIfSignedIn(page);
  });
});