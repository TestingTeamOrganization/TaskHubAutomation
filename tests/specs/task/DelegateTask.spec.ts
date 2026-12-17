import { test } from "@playwright/test";
import { appUrls } from "playwright.config";
import { DelegateTaskTc } from "testcases/task-tc/DelegateTask-tc";

test.beforeEach(async ({ page }) => {
  await page.goto(appUrls.testing.loginUrl);
});

test("Delegate a task and complete its lifecycle @regression", async ({ page }) => {
  const delegate = new DelegateTaskTc(page);
  await delegate.delegateTaskLifecycle();
});
