import { expect, type Page } from "@playwright/test";
import { PageManagers } from "page-manager/Page-Managers";
import credentials from "tests/fixture/test-data-management/credentials";
import data from "tests/fixture/test-data-management/tasks/AcceptTaskSingle.json";

type User = { company: string; userName: string; password: string };
export type FlowStep = (typeof data.statusFlow)[number];

/** Shared between the serial tests (each test gets a new page, so the task details live here) */
export type FlowState = { taskID: string; currentStatus: string };

const creator = credentials.Lead_credentials;        // User 1 - creates, closes, deletes
const assigneeUser = credentials.Junior_credentials; // User 2 - works the task
const mu = data.multiUser;
const creatorChecks: Record<string, string> = mu.creatorChecks;

// Same task as single-user, assigned to Junior
const task = { ...data.createTask, assignee: mu.assignee };

const closeStep = data.statusFlow.find((s) => s.action === mu.closeAction);
if (!closeStep) throw new Error(`"${mu.closeAction}" step not found in AcceptTaskSingle.json statusFlow`);

/** Statuses Junior changes: every statusFlow step except the starting status and the creator's Close */
export const assigneeSteps = data.statusFlow.filter((s) => s.status !== mu.initialStatus && s !== closeStep);

export class AcceptTaskTc {
  private readonly pm: PageManagers;
  private readonly state: FlowState;

  constructor(page: Page, state: FlowState) {
    this.pm = new PageManagers(page);
    this.state = state;
  }

  private async login(user: User): Promise<void> {
    await this.pm.login.loginPage(user.company, user.userName, user.password, false, false);
  }

  private async switchTo(user: User): Promise<void> {
    await this.pm.login.logout();
    await this.login(user);
  }

  /** Open this task's notification, then check the task page's ID and status */
  private async openFromNotification(message: string, expectedStatus: string): Promise<void> {
    await this.pm.navigate.openNotification(this.state.taskID, message);
    await this.pm.task.assertTaskID(this.state.taskID);
    await this.pm.task.statusText(expectedStatus);
  }

  /** Task Report row must show this status; clicking the row opens the task */
  private async checkReport(status: string): Promise<void> {
    await this.pm.navigate.taskReports();
    await this.pm.taskReports.selectReportTask(this.state.taskID, {
      title: task.title, status, assignee: task.assignee, priority: task.priority,
    });
  }

  /** Open the task from Task Reports (shows every status) and check its ID */
  private async openTaskFromReport(): Promise<void> {
    await this.checkReport(this.state.currentStatus);
    await this.pm.task.assertTaskID(this.state.taskID);
  }

  /** One statusFlow step: button or dropdown -> status + toast -> Task Report */
  private async runStep(step: FlowStep): Promise<void> {
    if (step.via === "button") {
      await this.pm.task.taskAction(step.action, step.status, step.toast);
    } else {
      await this.pm.task.changeStatusFromDropdown(step.status, step.toast);
    }
    this.state.currentStatus = step.status;
    await this.checkReport(step.status);
  }

  /** Test 1: Lead creates the task for Junior and asserts its details */
  async leadCreatesAndAssertsTask(): Promise<void> {
    await this.login(creator);
    await this.pm.task.createTask(
      task.title, task.company, task.legalEntity, task.department, task.assignee, task.priority,
      task.moreOption, task.dueDate,
    );
    this.state.taskID = await this.pm.task.getTaskID();
    this.state.currentStatus = mu.initialStatus;
    await this.pm.task.assertTask(task.title, mu.createdBy, mu.initialStatus, task.assignee, mu.follower);
  }

  /** Test 2: Junior opens the "assigned" notification, checks the status and the Task Report */
  async juniorOpensFromNotification(): Promise<void> {
    await this.login(assigneeUser);
    await this.openFromNotification(mu.assignedNotification, this.state.currentStatus);
    await this.checkReport(this.state.currentStatus);
  }

  /** Status tests, part 1: Junior opens the task and changes the status */
  async juniorChangesStatus(step: FlowStep): Promise<void> {
    await this.login(assigneeUser);
    await this.openTaskFromReport();
    await this.runStep(step);
  }

  /** Status tests, part 2: Lead checks the status via notification (only for statuses in creatorChecks) */
  async leadVerifiesStatus(step: FlowStep): Promise<void> {
    const message = creatorChecks[step.status];
    if (!message) return;
    await this.switchTo(creator);
    await this.openFromNotification(message, step.status);
  }

  /** Last test: Lead closes the task, deletes it, and checks it is gone from the list */
  async leadClosesAndDeletes(): Promise<void> {
    await this.login(creator);
    await this.openTaskFromReport();
    await this.runStep(closeStep!);                 // Close button -> toast -> report -> opens task
    await this.pm.task.moreActionButton("Delete");  // reason + DELETE -> toast

    await this.pm.navigate.tasks();
    await this.pm.task.searchBar(this.state.taskID);
    await expect(this.pm.task.page.locator("tbody tr").filter({ hasText: this.state.taskID })).toHaveCount(0);
  }
}