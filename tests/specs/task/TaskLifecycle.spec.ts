import { test } from "@playwright/test";
import { appUrls } from "playwright.config";
import { TaskLifecycleTc } from "testcases/task-tc/single-user-tc/TaskLifecycleTc";

test.beforeEach(async ({ page }) => {
  await page.goto(appUrls.testing.loginUrl);
});

test.describe("Task Lifecycle - User1 and User2 @regression", () => {
  test("Create task, accept, status changes, cancel and verify", async ({ page }) => {
    const lifecycleTc = new TaskLifecycleTc(page);
    await lifecycleTc.taskLifeCycle()
  });
});