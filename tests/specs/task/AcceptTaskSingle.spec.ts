import { test } from "@playwright/test";
import { appUrls } from "playwright.config";
import { AcceptTaskSingleTc } from "testcases/task-tc/single-user-tc/AcceptTaskSingle-Tc";


test.beforeEach(async ({ page }) => {
  await page.goto(appUrls.testing.loginUrl);
});


test.describe("Task Lifecycle Validation @regression @sanity", () => {

  test(
        `Verify task creation and complete task lifecycle:
     Open → Assigned → Accepted → In Progress → On Hold → Blocked →
     Pending Review → Completed → Closed.
     Validate status, toast and Task Report after each status transition.`,
    async ({ page }) => {

      const acceptTaskTc = new AcceptTaskSingleTc(page);

      await acceptTaskTc.acceptValidateEditTask();

    }
  );

});