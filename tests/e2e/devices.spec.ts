import { test, expect } from "@playwright/test";

import { loginAsAdmin, logoutIfSignedIn } from "./helpers";

test.describe("Devices", () => {
  test("admin can register a device and see the one-time key", async ({ page }) => {
    await loginAsAdmin(page);

    // The device name includes a unique suffix so that repeated runs do
    // not collide on the backend's default device list state. The list
    // shows all devices, including those registered by previous test runs,
    // so we use a unique name to make the assertion deterministic.
    const deviceName = `E2E Playwright Device ${Date.now()}`;

    await page.goto("/devices/new");
    await page.getByLabel(/^name$/i).fill(deviceName);
    await page.getByRole("button", { name: /register device/i }).click();

    // The success state shows the API key input. Assert that the label is
    // present and that the input contains a non-empty value.
    await expect(page.getByText(/device registered/i)).toBeVisible({
      timeout: 10_000
    });
    const keyInput = page.getByLabel(/api key/i);
    await expect(keyInput).toBeVisible();
    const keyValue = await keyInput.inputValue();
    expect(keyValue.length).toBeGreaterThan(20);

    // Navigate back to the list and confirm the device appears. Because
    // previous test runs leave their devices in the database, use
    // `.first()` to target the first matching cell rather than asserting
    // a single match. The unique name above makes this robust across
    // repeated runs; `.first()` guards against two runs landing within
    // the same millisecond, which is astronomically unlikely but not
    // impossible.
    await page.getByRole("link", { name: /back to devices/i }).click();
    await expect(
      page
        .getByRole("cell", { name: new RegExp(deviceName, "i") })
        .first()
    ).toBeVisible();
  });

  test.afterEach(async ({ page }) => {
    await logoutIfSignedIn(page);
  });
});