import { step } from "helpers/Test-Steps-Decorator";
import { Page, Locator, expect } from "@playwright/test";

export class MyWorkPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  private get searchBox(): Locator {
    return this.page.locator('input[aria-label="Search my work"]');
  }

  private row(taskID: string): Locator {
    return this.page.locator("tbody tr").filter({ hasText: taskID });
  }

  /** Shown when the search finds nothing in the current tab */
  private get emptyState(): Locator {
    return this.page.getByText("No tasks match your filters", { exact: true });
  }

  /** Click a My Work tab (name from JSON) and check it is selected */
  @step
  async openTab(tab: string): Promise<void> {
    const tabButton = this.page
      .getByRole("tablist", { name: "My Work views" })
      .getByRole("tab", { name: tab, exact: true });
    await tabButton.click();
    await expect(tabButton).toHaveAttribute("aria-selected", "true");
  }

  @step
  async search(taskID: string): Promise<void> {
    await this.searchBox.fill(taskID);
  }

  /** Open the tab, search the Task ID, check the row is there and shows every expected value */
  @step
  async assertTaskInTab(tab: string, taskID: string, expected: string[] = []): Promise<void> {
    await this.openTab(tab);
    await this.search(taskID);
    const row = this.row(taskID);
    await expect(row, `${taskID} should be in "${tab}"`).toHaveCount(1);
    for (const value of expected) {
      await expect(row).toContainText(value);
    }
    console.log(`${taskID} found in "${tab}"`);
  }

  /** Open the tab, search the Task ID, check the empty message shows and the row is not there */
  @step
  async assertTaskNotInTab(tab: string, taskID: string): Promise<void> {
    await this.openTab(tab);
    await this.search(taskID);
    await expect(this.emptyState).toBeVisible();   // list finished loading and is empty
    await expect(this.row(taskID), `${taskID} should not be in "${tab}"`).toHaveCount(0);
    console.log(`${taskID} not in "${tab}"`);
  }

  /** Click the row to open the task */
  @step
  async openTask(taskID: string): Promise<void> {
    await this.row(taskID).click();
  }
}