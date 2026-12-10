import { PageManagers } from "page-manager/Page-Managers";
import credentials from "tests/fixture/test-data-management/credentials";
import task from "tests/fixture/test-data-management/tasks/DependencyTask.json";
import { Page, expect } from "@playwright/test";

export class DependencyTaskTc {
  private pm: PageManagers;
  private page: Page;

  constructor(page: Page) {
    this.page = page;
    this.pm = new PageManagers(page);
  }

  async dependencyTaskFlow(): Promise<void> {

    //Login as ascent_user1 and create dependency task
    const taskID = await this.createTaskAndGetID();

    //logout of ascent_user1
    await this.logoutAndLoginUser1();

    //create task
    const taskID2 = await this.createTaskAndGetID2();

    //add dependency task
    await this.pm.task.addDependency(taskID)

    //update status

    const taskActions = [
      { action: "Accept", status: "Accepted" },
      { action: "Start", status: "In Progress" }
    ];

    for (const { action, status } of taskActions) {

      // Perform task action
      await this.pm.task.taskAction(action, status,);
    }

    //verify the complete status is disabled
    await this.pm.task.verifyCompletStatusDisabledDepen();

    //navigate to dependency task
    await this.completeDependencyTask(taskID);

    //cancell the dependency task
    await this.cancelDependencyTask();

    //navigate to blocked task
    await this.pm.task.clickBlockedTaskById(taskID2);


    //verify if the complete status enabled
    await this.pm.task.verifyCompletedStatusEnabled();

  }

  async createTaskAndGetID(): Promise<string> {
    const user1 = credentials.Lead_credentials;

    await this.pm.login.loginPage(
      user1.company,
      user1.userName,
      user1.password,
      false,
      false,
    );

    await this.pm.task.createTask(
      task.createDependencyTask.title,
      task.createDependencyTask.company,
      task.createDependencyTask.legalEntity,
      task.createDependencyTask.department,
      task.createDependencyTask.assignee,
      task.createDependencyTask.priority,
      task.createDependencyTask.moreOption,
      task.createDependencyTask.dueDate

    );

    //taskID
    const taskID = await this.pm.task.getTaskID();
    console.log("Task ID -", taskID);

    return taskID;
  }

  async createTaskAndGetID2(): Promise<string> {
    await this.pm.task.createTask(
      task.createTask.title,
      task.createTask.company,
      task.createTask.legalEntity,
      task.createTask.department,
      task.createTask.assignee,
      task.createTask.priority,
      task.createTask.dueDate,
      task.createTask.moreOption,
    );

    //taskID2
    const taskID2 = await this.pm.task.getTaskID();
    console.log("Task ID -", taskID2);

    return taskID2;
  }
  async logoutAndLoginUser1(): Promise<void> {
    await this.pm.login.logout();

    const user2 = credentials.Junior_credentials;

    await this.pm.login.loginPage(
      user2.company,
      user2.userName,
      user2.password,
      false,
      false,
    );
  }

  async completeDependencyTask(taskID: string): Promise<void> {

    // Open the dependency task using the fetched ID
    await this.pm.task.clickDependencyTaskById(taskID);

    const taskActions = [
      { action: "Accept", status: "Accepted" },
      { action: "Start", status: "In Progress" },
      // { action: "Complete", status: "Completed" },

    ];

    for (const { action, status } of taskActions) {
      await this.pm.task.taskAction(action, status);
    }

  }

  async completeBlockedTask(taskID: string, action: string, status: string): Promise<void> {

    // Open the dependency task using the fetched ID
    await this.pm.task.clickBlockedTaskById(taskID);

    await this.pm.task.taskAction(action, status);
  }

  async cancelDependencyTask(): Promise<void> {
    await this.pm.task.cancelTask(
      task.cancelTask.status
    );

  }
}