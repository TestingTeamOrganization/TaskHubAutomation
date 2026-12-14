import { test } from "@playwright/test";
import { appUrls } from "playwright.config";
import { CreateTaskmoreoptionTc } from "testcases/task-tc/single-user-tc/CreateTaskmoreoption-tc";

test.beforeEach(async ({ page }) => {
  await page.goto(appUrls.testing.loginUrl);
});

test.describe("Create Task - More Options @regression", () => {
  test("Create task with Planning, Advanced and Attachments", async ({ page }) => {
    const createTask = new CreateTaskmoreoptionTc(page);
    await createTask.createTaskMoreoption();
  });
});