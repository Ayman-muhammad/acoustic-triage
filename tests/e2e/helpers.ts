import { Page, expect } from "@playwright/test";

/**
 * Shared helpers for the E2E suite.
 *
 * Every helper is written so that a failure produces an actionable message
 * (what the test expected vs. what it saw) rather than a bare timeout.
 */

export const ADMIN_EMAIL = "admin@example.com";
export const ADMIN_PASSWORD = "admin-password-1234";

export async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill(ADMIN_EMAIL);
  await page.getByLabel(/password/i).fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/overview/, { timeout: 10_000 });
}

export async function logoutIfSignedIn(page: Page): Promise<void> {
  const signOut = page.getByRole("button", { name: /sign out/i });
  if (await signOut.isVisible().catch(() => false)) {
    await signOut.click();
    await expect(page).toHaveURL(/\/login/, { timeout: 5_000 });
  }
}

/**
 * A unique email per test run so that repeated runs do not collide on the
 * backend's unique constraint. Uses a nanosecond timestamp, which is unique
 * enough for one test process and trivially readable in failure output.
 */
export function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}@example.com`;
}