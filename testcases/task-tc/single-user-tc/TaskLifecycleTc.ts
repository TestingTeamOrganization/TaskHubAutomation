import type { Page } from "@playwright/test";
import { PageManagers } from "page-manager/Page-Managers";
import lifecycle from "tests/fixture/test-data-management/tasks/TaskLifecycle.json";
//import credentials from "tests/fixture/test-data-management/login.json";
import credentials from "tests/fixture/test-data-management/credentials";


const creator = credentials.Lead_credentials;
const assignee = credentials.Junior_credentials;
const mentioned = credentials.Senior_credentials;

export class TaskLifecycleTc {
    private readonly pm: PageManagers;
    taskID = "";

    constructor(page: Page) {
        this.pm = new PageManagers(page);
    }

    async taskLifeCycle() {
        await this.user1CreatesTask();
        await this.addReminderScenario();
        await this.user1AddsChecklistAndAttachment();
        await this.user2VerifiesTask();
        await this.user2ChangesStatus();
        await this.user2ChecksChecklistAndCancels();
        await this.user1VerifiesCancelled();
        await this.userThreeChecksNotification();
    }

    async addReminderScenario(): Promise<void> {
        await this.pm.task.assertCustomReminderRequiresDate(lifecycle.reminder.validationMessage);
        await this.pm.task.addReminder(lifecycle.reminder.option);
        await this.pm.task.assertReminderDisplayed(lifecycle.reminder.displayText);
    }

    /** One place for login, built on the page manager's loginPage */
    private async loginAs(user: { company: string; userName: string; password: string }): Promise<void> {
        await this.pm.login.loginPage(user.company, user.userName, user.password, false, false);
    }

    /** Phase 1: Lead creates the task and validates the opened task page */
    async user1CreatesTask(): Promise<void> {
        await this.loginAs(creator);
        const t = lifecycle.createTask;
        const d = t.dateDetails[0];

        await this.pm.task.createTask(
            t.title, t.company, t.legalEntity, t.department, t.assignee, t.priority,
            t.moreOption, t.dueDate,
            t.basicInformation.category, t.basicInformation.type,
            t.basicInformation.description, t.basicInformation.tags,
            t.assignment.assignmentType, t.assignment.assignTo,
            d.date, d.hour, d.minute, d.period as "AM" | "PM",
            "#quick-due",
        );

        this.taskID = await this.pm.task.getTaskID();
        await this.pm.task.assertTask(
            t.title,
            lifecycle.expected.createdBy,
            lifecycle.expected.status,
            t.assignee,
            lifecycle.expected.follower,
        );
    }

    /** Phase 2: Lead adds checklist item, attaches a file to it */
    async user1AddsChecklistAndAttachment(): Promise<void> {
        const { item, filePath } = lifecycle.checklist;
        await this.pm.task.addChecklist([item]);
        await this.pm.task.assertToast(lifecycle.toasts.checklistAdded);
        await this.pm.task.attachFileToChecklistItem(item, [filePath]);
        await this.pm.task.assertToast(lifecycle.toasts.fileAdded);
    }

    /** Phase 3: Junior verifies checklist + attachment, then accepts the task */
    async user2VerifiesTask(): Promise<void> {

        await this.pm.login.logout();
        await this.loginAs(assignee);
        await this.pm.navigate.tasks();
        await this.pm.task.searchBar(this.taskID);
        await this.pm.task.clickTaskID(this.taskID);
        await this.pm.task.assertTaskID(this.taskID);
        await this.pm.task.assertCreatedBy(lifecycle.expected.createdBy);

        // checklist + attachment: view and download
        const { item, filePath } = lifecycle.checklist;
        await this.pm.task.assertChecklistItem(item, true);
        await this.pm.task.previewChecklistAttachment(filePath);
        await this.pm.task.downloadChecklistAttachment(filePath);
        await this.pm.task.assertToast(lifecycle.toasts.fileDownloaded);
        await this.pm.task.closeToast();   // so it doesn't clash with the status toast
    }

    /** Reusable: action -> toast -> status -> (optional) Task Report row, which opens the task again */
    private async changeStatusAndVerify(
        action: string, status: string, toast: string, checkReport: boolean = true,
    ): Promise<void> {
        await this.pm.task.taskAction(action, status, toast);
        if (checkReport) {
            await this.pm.navigate.taskReports();
            await this.pm.taskReports.selectReportTask(this.taskID, this.reportData(status));
        }
    }

    /** Expected values in the report row, from the same JSON (no duplicate data) */
    private reportData(status: string) {
        const { title, assignee, priority } = lifecycle.createTask;
        return { title, status, assignee, priority };
    }

    /** Phase 4: User2 runs Accept -> Start -> Pause -> Resume from the JSON flow */
    async user2ChangesStatus(): Promise<void> {
        for (const flow of lifecycle.statusFlow) {
            await this.changeStatusAndVerify(flow.action, flow.status, flow.toast, flow.report);
        }
    }

    /** Phase 5: User2 completes the checklist, cancels the task, checks the report, logs out */
    async user2ChecksChecklistAndCancels(): Promise<void> {
        const { item } = lifecycle.checklist;
        await this.pm.task.assertActionEnabled("Complete", false);   // disabled while checklist is open
        await this.pm.task.checkChecklist([item]);
        await this.pm.task.assertActionEnabled("Complete", true);    // enabled after ticking
        const { mentionSearch, mentionEmail, text } = lifecycle.comment;
        await this.pm.task.postComment(mentionSearch, mentionEmail, text);
        const { status, toast } = lifecycle.cancel;
        await this.pm.task.changeStatusFromDropdown(status, toast);
        await this.pm.navigate.taskReports();
        await this.pm.taskReports.selectReportTask(this.taskID, this.reportData(status));
        await this.pm.login.logout();
    }

    /** Phase 6: User1 verifies the task is Cancelled and the checklist is still ticked */
    async user1VerifiesCancelled(): Promise<void> {
        await this.loginAs(creator);
        await this.pm.navigate.tasks();
        await this.pm.task.searchBar(this.taskID);
        await this.pm.task.clickTaskID(this.taskID);
        await this.pm.task.assertTaskID(this.taskID);
        await this.pm.task.assertTask(
            lifecycle.createTask.title,
            lifecycle.expected.createdBy,
            lifecycle.cancel.status,
            lifecycle.createTask.assignee,
            lifecycle.expected.follower,
        );
        await this.pm.task.assertChecklistItem(lifecycle.checklist.item, false);
    }

    /** Phase 7: user "user1" logs in, opens the mention notification by task ID and checks the message */
    async userThreeChecksNotification(): Promise<void> {
        await this.pm.login.logout();  //Lead logs out                     // Ascent User1 logs out
        await this.loginAs(mentioned);
        await this.pm.navigate.openNotification(this.taskID, lifecycle.comment.text);
        //await this.pm.task.assertTaskID(this.taskID);       // the click opens the right task
    }

}