import { test } from "@playwright/test";
import { appUrls } from "playwright.config";
import { LocationTc } from "testcases/organization-tc/Location-tc";

test.beforeEach(async ({ page }) => {
  await page.goto(appUrls.testing.loginUrl);
});

test.describe("Location create and delete @regression", () => {
  test("creates or replaces a Location based on duplicate-code validation", async ({
    page,
  }) => {
    const locationTc = new LocationTc(page);

    await locationTc.createDeleteLocation();
  });
});
