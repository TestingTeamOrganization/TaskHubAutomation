import { expect, type Page } from "@playwright/test";
import { PageManagers } from "page-manager/Page-Managers";
import credentials from "tests/fixture/test-data-management/credentials";
import data from "tests/fixture/test-data-management/tasks/MyWork.json";

type TaskData = {
  title: string; company: string; legalEntity: string; department: string;
  assignee: string; priority: string;
  dateDetails?: { date: string; hour: string; minute: string; period: string };
};

const { tabs, statusChange } = data;

/** Today's date as shown in the Due column (YYYY-MM-DD, local time) */
function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export class MyWorkTc {
  private readonly page: Page;
  private readonly pm: PageManagers;

  constructor(page: Page) {
    this.page = page;
    this.pm = new PageManagers(page);
  }

  private async loginLead(): Promise<void> {
    const lead = credentials.Lead_credentials;
    await this.pm.login.loginPage(lead.company, lead.userName, lead.password, false, false);
  }

  /** Quick-create a task (with or without due date) and return its Task ID */
  private async createTask(task: TaskData): Promise<string> {
    const d = task.dateDetails;
    await this.pm.task.createTask(
      task.title, task.company, task.legalEntity, task.department, task.assignee, task.priority,
      false,      // moreOption
      !!d,        // dueDate
      undefined, undefined, undefined, undefined, undefined, undefined,
      d?.date, d?.hour, d?.minute, d?.period as "AM" | "PM" | undefined,
      d ? "#quick-due" : undefined,
    );
    return this.pm.task.getTaskID();
  }

  /** My Work -> tab -> search -> check row -> open the task -> check ID (and status, if given) */
  private async openFromTab(tab: string, taskID: string, expected: string[], status?: string): Promise<void> {
    await this.pm.navigate.myWork();
    await this.pm.myWork.assertTaskInTab(tab, taskID, expected);
    await this.pm.myWork.openTask(taskID);
    await this.pm.task.assertTaskID(taskID);
    if (status) await this.pm.task.statusText(status);
  }

  /** Test 1: self-assigned task due today through Assigned to/by Me, Due Today, In Progress, Completed; then deleted */
  async selfAssignedTaskAcrossTabs(): Promise<void> {
    const task = data.selfTask;
    const { inProgress, completed } = statusChange;

    // Create and assert, then Open -> In Progress (toast + status)
    await this.loginLead();
    const id = await this.createTask(task);
    await this.pm.task.assertTask(task.title, data.creator, data.initialStatus, task.assignee, data.creator);
    await this.pm.task.changeStatusFromDropdown(inProgress.status, inProgress.toast);

    // Self-assigned: in both Assigned tabs; due today: in Due Today
    const row = [task.title, task.priority, inProgress.status];
    await this.pm.navigate.myWork();
    await this.pm.myWork.assertTaskInTab(tabs.assignedToMe, id, row);
    await this.pm.myWork.assertTaskInTab(tabs.assignedByMe, id, row);
    await this.pm.myWork.assertTaskInTab(tabs.dueToday, id, [...row, today()]);

    // In Progress tab -> open -> assert -> Completed (toast + status)
    await this.openFromTab(tabs.inProgress, id, row, inProgress.status);
    await this.pm.task.changeStatusFromDropdown(completed.status, completed.toast);

    // Completed tab -> open -> assert -> delete
    await this.openFromTab(tabs.completed, id, [task.title, task.priority, completed.status], completed.status);
    await this.pm.task.moreActionButton("Delete");

    // Deleted task is not in the Tasks list
    await this.pm.navigate.tasks();
    await this.pm.task.searchBar(id);
    await expect(this.page.locator("tbody tr").filter({ hasText: id })).toHaveCount(0);
  }

  /** Test 2: task for Junior -> Lead is a follower -> Unfollow -> leaves Following; then deleted */
  async followAndUnfollow(): Promise<void> {
    const task = data.juniorTask;

    await this.loginLead();
    const id = await this.createTask(task);
    await this.pm.task.assertTask(task.title, data.creator, data.initialStatus, task.assignee, data.creator);

    await this.pm.navigate.myWork();
    await this.pm.myWork.assertTaskInTab(tabs.assignedByMe, id, [task.title, task.priority, data.initialStatus]);

    // Following -> open -> Unfollow (button becomes Follow)
    await this.openFromTab(tabs.following, id, [task.title]);
    await this.pm.task.unfollowTask();

    await this.pm.navigate.myWork();
    await this.pm.myWork.assertTaskNotInTab(tabs.following, id);

    // Cleanup so Junior's list doesn't fill up with test tasks
    await this.openFromTab(tabs.assignedByMe, id, [task.title]);
    await this.pm.task.moreActionButton("Delete");
  }

  /** Test 3: existing past-due task is in Overdue and its due date/time is in the past */
  async overdueTask(): Promise<void> {
    const t = data.overdueTask;
    await this.loginLead();
    await this.openFromTab(tabs.overdue, t.taskID, [t.title, t.priority]);
    await this.pm.task.assertOverdue();
  }
}