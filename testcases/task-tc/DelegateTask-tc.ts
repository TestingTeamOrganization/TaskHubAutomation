import type { Page } from "@playwright/test";
import { PageManagers } from "page-manager/Page-Managers";
import credentials from "tests/fixture/test-data-management/credentials";
import data from "tests/fixture/test-data-management/tasks/DelegateTask.json";

type User = { company: string; userName: string; password: string };

const user1 = credentials.Lead_credentials;
const user2 = credentials.Senior_credentials;
const user3 = credentials.Junior_credentials;

export class DelegateTaskTc {
  private readonly pm: PageManagers;
  private taskID = "";

  constructor(page: Page) {
    this.pm = new PageManagers(page);
  }

  async delegateTaskLifecycle(): Promise<void> {

    //create task as Lead to Senior
    await this.createTaskAsUser1();
    //Delegate the assigned task from senior to junior
    await this.delegateToUser3fromUser2();
    //Complete the task as Junior
    await this.completeTaskAsUser3();
  }

  async loginAs(user: User): Promise<void> {
    await this.pm.login.loginPage(user.company, user.userName, user.password, false, false);
  }

  async switchTo(user: User): Promise<void> {
    await this.pm.login.logout();
    await this.loginAs(user);
  }

  async createTaskAsUser1(): Promise<void> {
    await this.loginAs(user1);

    const task = data.createTask;
    const dueDate = task.dateDetails[0];
    await this.pm.task.createTask(
      task.title,
      task.company,
      task.legalEntity,
      task.department,
      task.assignee,
      task.priority,
      task.moreOption,
      task.dueDate,
      task.basicInformation.category,
      task.basicInformation.type,
      task.basicInformation.description,
      task.basicInformation.tags,
      task.assignment.assignmentType,
      task.assignment.assignTo,
      dueDate.date,
      dueDate.hour,
      dueDate.minute,
      dueDate.period as "AM" | "PM",
      task.dueDateSelector,
    );

    this.taskID = await this.pm.task.getTaskID();
    await this.pm.task.assertTask(
      task.title,
      data.expected.createdBy,
      data.expected.status,
      data.delegationExpected.primaryAssignee,
      data.expected.follower,
    );
    await this.pm.task.assertAssigneeRole(data.delegationExpected.primaryAssignee, "Primary");
  }

  async delegateToUser3fromUser2(): Promise<void> {
    await this.switchTo(user2);
    await this.pm.navigate.myWork();
    await this.pm.myWork.assertTaskInTab("Assigned to Me", this.taskID, [
      data.createTask.title,
      data.expected.status,
    ]);
    await this.pm.myWork.openTask(this.taskID);
    await this.pm.task.assertTaskID(this.taskID);

    await this.pm.task.delegateTask(
      data.delegation.delegateTo,
      data.delegation.reason,
      data.delegationExpected.successMessage,
    );

    await this.pm.task.searchBar(this.taskID);
    await this.pm.task.clickTaskID(this.taskID);
    await this.pm.task.assertTaskID(this.taskID);
    await this.pm.task.statusText(data.expected.status);
    await this.pm.task.assertAssigneeRole(
      data.delegationExpected.primaryAssignee,
      "Primary",
    );
    await this.pm.task.assertAssigneeRole(data.delegationExpected.delegate, "Delegate");
    await this.pm.task.assertAssignmentHistory(
      data.delegationExpected.assignmentHistory,
      data.delegation.reason,
    );
    console.log(`Task ${this.taskID} delegated to ${data.delegationExpected.delegate}`);
  }

  private async completeTaskAsUser3(): Promise<void> {
    await this.switchTo(user3);
    await this.pm.navigate.myWork();
    await this.pm.myWork.assertTaskInTab("Assigned to Me", this.taskID, [
      data.createTask.title,
      data.delegationExpected.taskRowLabel,
    ]);
    await this.pm.myWork.openTask(this.taskID);
    await this.pm.task.assertTaskID(this.taskID);
    await this.pm.task.assertTask(
      data.createTask.title,
      data.expected.createdBy,
      data.expected.status,
      data.delegationExpected.primaryAssignee,
      data.expected.follower,
    );
    await this.pm.task.assertAssigneeRole(data.delegationExpected.delegate, "Delegate");
    await this.pm.task.assertAssignmentHistory(
      data.delegationExpected.assignmentHistory,
      data.delegation.reason,
    );

    for (const step of data.statusFlow) {
      await this.pm.task.assertActionEnabled(step.action, true);
      await this.pm.task.taskAction(step.action, step.status, step.toast);
    }

    await this.pm.task.statusText(data.finalStatus);
    console.log(`Delegated task ${this.taskID} completed successfully`);
    await this.pm.navigate.tasks();
    await this.pm.task.searchTaskAndVerifyStatus(this.taskID, data.finalStatus)
  }
}
