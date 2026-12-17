import { expect, type Page } from "@playwright/test";
import { PageManagers } from "page-manager/Page-Managers";
import credentials from "tests/fixture/test-data-management/credentials";
import data from "tests/fixture/test-data-management/tasks/MyWork.json";

type TaskData = {
  title: string; company: string; legalEntity: string; department: string;
  assignee: string; priority: string;
  dateDetails?: { date: string; hour: string; minute: string; period: string };
};
type StatusChange = { status: string; toast: string };

const { tabs, statusChange } = data;

/** Today's date as shown in the Due column (YYYY-MM-DD, local time) */
function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export class MyWorkTc {
  readonly page: Page;
  private readonly pm: PageManagers;

  constructor(page: Page) {
    this.page = page;
    this.pm = new PageManagers(page);
  }

  // ===================== MAIN METHODS (called from the spec) =====================

  /**
   * Self-assigned task flow
   * Login -> Create -> In Progress -> Assigned to/by Me, Due Today
   * -> In Progress tab -> Completed -> Completed tab -> Delete -> Not in Tasks list
   */
  async selfAssignedTaskAcrossTabs(): Promise<void> {
    const task = data.selfTask;
    const { inProgress, completed } = statusChange;

    // Step 1: Login
    await this.loginLead();

    // Step 2: Create and validate the task
    const taskID = await this.createAndValidateTask(task);

    // Step 3: Change status Open -> In Progress
    await this.changeStatus(inProgress);

    // Step 4: Validate Assigned to Me, Assigned by Me and Due Today tabs
    await this.validateAssignedAndDueTodayTabs(taskID, task, inProgress.status);

    // Step 5: In Progress tab -> open -> change status to Completed
    await this.openFromTab(tabs.inProgress, taskID, [task.title, task.priority, inProgress.status], inProgress.status);
    await this.changeStatus(completed);

    // Step 6: Completed tab -> open -> delete
    await this.openFromTab(tabs.completed, taskID, [task.title, task.priority, completed.status], completed.status);
    await this.deleteTask();

    // Step 7: Deleted task is not in the Tasks list
    await this.validateNotInTaskList(taskID);
  }

  /**
   * Follow / Unfollow flow
   * Login -> Create for Junior (Lead is follower) -> Assigned by Me
   * -> Following -> Unfollow -> Not in Following -> Delete
   */
  async followAndUnfollow(): Promise<void> {
    const task = data.juniorTask;

    // Step 1: Login
    await this.loginLead();

    // Step 2: Create and validate the task (Lead is the follower)
    const taskID = await this.createAndValidateTask(task);

    // Step 3: Validate Assigned by Me tab
    await this.pm.navigate.myWork();
    await this.pm.myWork.assertTaskInTab(tabs.assignedByMe, taskID, [task.title, task.priority, data.initialStatus]);

    // Step 4: Following tab -> open -> Unfollow
    await this.openFromTab(tabs.following, taskID, [task.title]);
    await this.pm.task.unfollowTask();

    // Step 5: Task is no longer in Following
    await this.pm.navigate.myWork();
    await this.pm.myWork.assertTaskNotInTab(tabs.following, taskID);

    // Step 6: Cleanup - delete the task
    await this.openFromTab(tabs.assignedByMe, taskID, [task.title]);
    await this.deleteTask();
  }

  /**
   * Overdue flow
   * Login -> Overdue tab -> open existing task -> Due date/time is in the past
   */
  async overdueTask(): Promise<void> {
    const t = data.overdueTask;

    // Step 1: Login
    await this.loginLead();

    // Step 2: Overdue tab -> open the task
    await this.openFromTab(tabs.overdue, t.taskID, [t.title, t.priority]);

    // Step 3: Validate Due is overdue and in the past
    await this.pm.task.assertOverdue();
  }

  // ===================== REUSABLE STEP METHODS =====================

  /** Login as Lead */
  async loginLead(): Promise<void> {
    const lead = credentials.Lead_credentials;
    await this.pm.login.loginPage(lead.company, lead.userName, lead.password, false, false);
  }

  /** Quick-create a task (with due date if given), validate it, return its Task ID */
  async createAndValidateTask(task: TaskData): Promise<string> {
    const d = task.dateDetails;
    await this.pm.task.createTask(
      task.title, task.company, task.legalEntity, task.department, task.assignee, task.priority,
      false,      // moreOption
      !!d,        // dueDate
      undefined, undefined, undefined, undefined, undefined, undefined,
      d?.date, d?.hour, d?.minute, d?.period as "AM" | "PM" | undefined,
      d ? "#quick-due" : undefined,
    );
    const taskID = await this.pm.task.getTaskID();
    await this.pm.task.assertTask(task.title, data.creator, data.initialStatus, task.assignee, data.creator);
    return taskID;
  }

  /** Change status from the dropdown and assert status + toast */
  async changeStatus(change: StatusChange): Promise<void> {
    await this.pm.task.changeStatusFromDropdown(change.status, change.toast);
  }

  /** Self-assigned + due today: task is in Assigned to Me, Assigned by Me and Due Today */
  async validateAssignedAndDueTodayTabs(taskID: string, task: TaskData, status: string): Promise<void> {
    const row = [task.title, task.priority, status];
    await this.pm.navigate.myWork();
    await this.pm.myWork.assertTaskInTab(tabs.assignedToMe, taskID, row);
    await this.pm.myWork.assertTaskInTab(tabs.assignedByMe, taskID, row);
    await this.pm.myWork.assertTaskInTab(tabs.dueToday, taskID, [...row, today()]);
  }

  /** My Work -> tab -> search -> check row -> open the task -> check ID (and status, if given) */
  async openFromTab(tab: string, taskID: string, expected: string[], status?: string): Promise<void> {
    await this.pm.navigate.myWork();
    await this.pm.myWork.assertTaskInTab(tab, taskID, expected);
    await this.pm.myWork.openTask(taskID);
    await this.pm.task.assertTaskID(taskID);
    if (status) await this.pm.task.statusText(status);
  }

  /** Delete the open task (reason + DELETE confirmation, toast) */
  async deleteTask(): Promise<void> {
    await this.pm.task.moreActionButton("Delete");
  }

  /** Search the Tasks list: the deleted task must not be there */
  async validateNotInTaskList(taskID: string): Promise<void> {
    await this.pm.navigate.tasks();
    await this.pm.task.searchBar(taskID);
    await expect(this.page.locator("tbody tr").filter({ hasText: taskID })).toHaveCount(0);
  }
}