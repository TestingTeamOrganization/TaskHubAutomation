import { expect, test } from "@playwright/test";
import { appUrls } from "playwright.config";
import { LegalEntityTc } from "testcases/organization-tc/LegalEntity-tc";

test.beforeEach(async ({ page }) => {
  await page.goto(appUrls.testing.loginUrl);
});

test.describe("Legal Entity create and delete @regression", () => {
  test("creates or replaces a Legal Entity based on duplicate-code validation", async ({
    page,
  }) => {
    const legalEntityTc = new LegalEntityTc(page);

    await legalEntityTc.createDeleteLegalEntity();
  });
});
