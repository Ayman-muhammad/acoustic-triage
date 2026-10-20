import { test, expect } from "@playwright/test";

import { loginAsAdmin, logoutIfSignedIn } from "./helpers";

/*
 * Observations E2E test.
 *
 * This test does NOT send telemetry itself. It assumes the edge simulator
 * has already sent at least one observation (or that the operator has
 * populated the database via another means). If no observations exist, the
 * test asserts the empty-state message; if they do, it asserts the table
 * is rendered with at least one row.
 *
 * That makes the test tolerant of both states while still proving the
 * page renders and consumes the real API.
 */
test.describe("Observations", () => {
  test("renders the observations page with table or empty state", async ({ page }) => {
    await loginAsAdmin(page);

    await page.goto("/observations");

    // The page must render one of two states without error.
    const emptyState = page.getByText(/no observations yet/i);
    const table = page.getByRole("table");

    await expect(emptyState.or(table)).toBeVisible({ timeout: 10_000 });

    // If the table is visible, at least one row must be present.
    if (await table.isVisible()) {
      const rows = table.locator("tbody tr");
      expect(await rows.count()).toBeGreaterThan(0);
    }
  });

  test.afterEach(async ({ page }) => {
    await logoutIfSignedIn(page);
  });
});