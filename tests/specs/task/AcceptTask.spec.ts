import { test } from "@playwright/test";
import { appUrls } from "playwright.config";
import { AcceptTaskTc, assigneeSteps, type FlowState } from "testcases/task-tc/AcceptTaskTc";

test.describe.serial("Multi-user task flow: Lead and Junior @positive @regression", () => {
  // Shared by every test in this group (each test gets a new page)
  const state: FlowState = { taskID: "", currentStatus: "" };

  test.beforeEach(async ({ page }) => {
    await page.goto(appUrls.testing.loginUrl);
  });

  test("Lead creates a task for Junior and verifies it", async ({ page }) => {
    await new AcceptTaskTc(page, state).leadCreatesAndAssertsTask();
  });

  test("Junior opens the task from the 'assigned' notification", async ({ page }) => {
    await new AcceptTaskTc(page, state).juniorOpensFromNotification();
  });

  // One test per status in AcceptTaskSingle.json statusFlow
  for (const step of assigneeSteps) {
    test(`Junior changes status to ${step.status}; Lead verifies via notification`, async ({ page }) => {
      const tc = new AcceptTaskTc(page, state);
      await tc.juniorChangesStatus(step);
      await tc.leadVerifiesStatus(step);
    });
  }

  test("Lead closes and deletes the task", async ({ page }) => {
    await new AcceptTaskTc(page, state).leadClosesAndDeletes();
  });
});