import { test } from "@playwright/test";
import { appUrls } from "playwright.config";
import { MyWorkTc } from "testcases/task-tc/MyWorkTc";

// Run the tests in this file one after another (not in parallel); each test is independent
test.describe.configure({ mode: "default" });

test.describe("My Work @regression", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(appUrls.testing.loginUrl);
  });

  test("Self-assigned task due today: In Progress and Completed via status dropdown; found in Assigned to Me, Assigned by Me, Due Today, In Progress and Completed tabs; deleted task is gone", async ({ page }) => {
    await new MyWorkTc(page).selfAssignedTaskAcrossTabs();
  });

  test("Task assigned to Junior: Lead is a follower; after Unfollow it leaves the Following tab", async ({ page }) => {
    await new MyWorkTc(page).followAndUnfollow();
  });

  test("Overdue tab shows a task whose due date and time are in the past", async ({ page }) => {
    await new MyWorkTc(page).overdueTask();
  });
});