import { test } from "@playwright/test";
import { appUrls } from "playwright.config";
import { DepartmentTc } from "testcases/organization-tc/Department-tc";

test.beforeEach(async ({ page }) => {
  await page.goto(appUrls.testing.loginUrl);
});

test.describe("Department create and delete @regression", () => {
  test("creates or replaces a Department based on duplicate-code validation", async ({
    page,
  }) => {
    const departmentTc = new DepartmentTc(page);

    await departmentTc.createDeleteDepartment();
  });
});
