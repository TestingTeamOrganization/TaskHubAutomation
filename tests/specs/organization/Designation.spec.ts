import { test } from "@playwright/test";
import { appUrls } from "playwright.config";
import { DesignationTc } from "testcases/organization-tc/Designation-tc";

test.beforeEach(async ({ page }) => {
  await page.goto(appUrls.testing.loginUrl);
});

test.describe("Designation create and delete @regression", () => {
  test("creates or replaces a Designation based on duplicate-code validation", async ({
    page,
  }) => {
    const designationTc = new DesignationTc(page);

    await designationTc.createDeleteDesignation();
  });
});
