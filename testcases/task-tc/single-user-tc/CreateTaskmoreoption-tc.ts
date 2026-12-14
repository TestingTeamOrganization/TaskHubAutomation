
import { Page } from "@playwright/test";
import { PageManagers } from "page-manager/Page-Managers";
import moreOptions from "tests/fixture/test-data-management/tasks/CreateTaskMoreOptions.json";
import credentials from "tests/fixture/test-data-management/credentials";

export class CreateTaskmoreoptionTc {
  readonly page: Page;
  private readonly pm: PageManagers;

  constructor(page: Page) {
    this.page = page;
    this.pm = new PageManagers(page);

  }

  async createTaskMoreoption(): Promise<void> {
    //login using lead credential
    await this.loginUser1();
    //Create task with more options
    await this.createTask();
    //assert the created task
    await this.assertTask();
  }

  async loginUser1(): Promise<void> {
    const user = credentials.Lead_credentials;

    await this.pm.login.loginPage(
      user.company,
      user.userName,
      user.password,
      false,
      false
    );
  }

  async createTask(): Promise<void> {

    // Fetch all task data from CreateTaskMoreOptions.json
    const task = moreOptions.createTask;

    // Planning
    const planningDateDetails = task.planning.dateDetails;


    await this.pm.task.createTask(
      task.title,
      task.company,
      task.legalEntity,
      task.department,
      task.assignee,
      task.priority,
      task.moreOption,
      false,

      // Basic Information
      task.basicInformation.category,
      task.basicInformation.type,
      task.basicInformation.description,
      task.basicInformation.tags,

      // Assignment
      task.assignment.assignmentType,
      task.assignment.assignTo,

      // Old date parameters are not required
      task.dueDate.date,
      task.dueDate.hour,
      task.dueDate.minute,
      task.dueDate.period as "AM" | "PM" | "",
      task.dueDate.selector,
      // Planning
      {
        startDateSelector: planningDateDetails.startDateSelector,
        startDate: planningDateDetails.date,
        startHour: planningDateDetails.hour,
        startMinute: planningDateDetails.minute,
        startPeriod: planningDateDetails.period as "AM" | "PM",
        dueDateOption: task.planning.dueDateOption as "Today" | "Tomorrow" | "Next week",
        estimatedEffort: String(task.planning.estimatedEffort.days)
      },

      // Advanced
      {
        checklistItems: task.advanced.checklistItems,
        checklistAttachmentItem: task.advanced.checklistItems[0],
        checklistAttachmentPaths: task.advanced.filePath,
        followers: task.advanced.followers,
        followerEmployeeIds: task.advanced.followerEmployeeIds,
        visibility: task.advanced.visibility,
        requiresApproval: task.advanced.requiresApproval,
        approvalWorkflow: task.advanced.approvalWorkflow
      },

      // Attachments
      task.attachments
    );
  }
  async assertTask(): Promise<void> {
    const task = moreOptions.createTask;

    await this.pm.task.assertTask(
      task.title,
      task.expected.createdBy,
      task.expected.status,
      task.assignee,
      task.expected.follower,
    );
  }
}
