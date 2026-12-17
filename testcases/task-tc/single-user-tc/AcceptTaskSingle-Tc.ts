import { Page,expect } from "@playwright/test";
import { PageManagers } from "page-manager/Page-Managers";
import credentials from "tests/fixture/test-data-management/credentials";
import acceptSingle from "tests/fixture/test-data-management/tasks/AcceptTaskSingle.json";

export class AcceptTaskSingleTc {
  readonly page: Page;
  private pm: PageManagers;

  constructor(page: Page) {
    this.page = page;
    this.pm = new PageManagers(page);
  }

  /**
   * Complete Test Flow
   * Login -> Create -> Validate -> Edit -> Assert -> Task ID
   */
  async acceptValidateEditTask(): Promise<void> {
    // Step 1: Login
    await this.loginUser1();
    // Step 2: Create Task
    await this.createTask();
    // Step 3: Validate Created Task
    await this.validateTask();
    // Step 4: Get Task ID
    const taskID = await this.pm.task.getTaskID();
    console.log("Created Task ID -", taskID);

        // Status flow from JSON: button or dropdown -> assert status + toast -> check Task Report
    const { title, assignee, priority } = acceptSingle.createTask;

    for (const step of acceptSingle.statusFlow) {
      if (step.via === "button") {
        await this.pm.task.taskAction(step.action, step.status, step.toast);
      } else {
        await this.pm.task.changeStatusFromDropdown(step.status, step.toast);
      }

      // Task Report row must show the new status; clicking the row reopens the task
      await this.pm.navigate.taskReports();
      await this.pm.taskReports.selectReportTask(taskID, { title, status: step.status, assignee, priority });
    }
    

    // Delete the task (fills reason + DELETE, asserts toast)
    await this.pm.task.moreActionButton("Delete");

    // Search the deleted Task ID: it must not be in the list any more
    await this.pm.navigate.tasks();
    await this.pm.task.searchBar(taskID);
    await expect(this.page.locator("tbody tr").filter({ hasText: taskID })).toHaveCount(0);
    console.log(`Deleted task ${taskID} is not in the list`);
  }

  /**
   * Login User
   */
  async loginUser1(): Promise<void> {
    const user1 = credentials.Lead_credentials;

    await this.pm.login.loginPage(
      user1.company,
      user1.userName,
      user1.password,
      false,
      false,
    );
  }

  /**
   * Create Task
   */
  async createTask(): Promise<void> {
    await this.pm.task.createTask(
      acceptSingle.createTask.title,
      acceptSingle.createTask.company,
      acceptSingle.createTask.legalEntity,
      acceptSingle.createTask.department,
      acceptSingle.createTask.assignee,
      acceptSingle.createTask.priority,
      acceptSingle.createTask.moreOption,
      acceptSingle.createTask.dueDate,
      
    );
  }

  /**
   * Validate Created Task
   */
  async validateTask(): Promise<void> {
    await this.pm.task.assertTask(
      acceptSingle.createTask.title,
      acceptSingle.assertTask.createdBy,
      acceptSingle.assertTask.status,
      acceptSingle.createTask.assignee,
      acceptSingle.assertTask.followers
      
    );
  }
}
