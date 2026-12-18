import { step } from "helpers/Test-Steps-Decorator";
import { Page, Locator, expect } from "@playwright/test";
import { EditTask } from "./Edit-Task";
import { DatePicker } from "page-object/utils/DatePicker";
import * as path from "path";


export class Tasks extends EditTask {
  readonly datePicker: DatePicker;

  constructor(page: Page) {
    super(page);
    this.datePicker = new DatePicker(page);
  }


  /**
  * @param title passing string value in the title Field
  * @param assignee passing string value in the assignee Field
  * @param priority passing string value in the priority Field
  * @param moreOptions passing boolean
  * @param dueDate passing boolean
  * @param date passing String
  * @param company ALTERED: company to select in the popup
  * @param legalEntity ALTERED: legal entity to select in the popup
  * @param department ALTERED: department to select (enables Assign To)
  */

  @step
  async createTask(
    title: string,
    company: string | undefined,
    legalEntity: string,
    department: string,
    assignee: string,
    priority: string,
    moreOptions: boolean = false,
    dueDate: boolean = false,
    categoryValue?: string,
    typeValue?: string,
    desValue?: string,
    tagValue?: string,
    assignmentType?: string,
    assignToValue?: string,
    date?: string,
    hour?: string,
    minute?: string,
    period?: "AM" | "PM" | "",
    dueDateSelector?: string,

    // Additional More Options data
    planning?: {
      startDateSelector: string;
      startDate: string;
      startHour: string;
      startMinute: string;
      startPeriod: "AM" | "PM";
      dueDateOption: "Today" | "Tomorrow" | "Next week";
      estimatedEffort: string;
    },

    advanced?: {
      checklistItems: string[];
      checklistAttachmentItem: string;
      checklistAttachmentPaths: string[];
      followers: string[];
      followerEmployeeIds: string[];
      visibility: string;
      requiresApproval: boolean;
      approvalWorkflow: string;
    },

    attachments?: {
      filePaths: string[];
    }

  ): Promise<void> {

    await this.createTaskButton();

    await this.popupField(
      title, company, legalEntity, department, assignee, priority
    );

    if (dueDate) {

      if (!period) {
        throw new Error("Period is required when due date is enabled");
      }

      await this.setDueDate(
        dueDateSelector,
        date,
        hour,
        minute,
        period
      );
    }

    if (moreOptions) {
      await this.setMoreOptions(
        categoryValue,
        typeValue,
        desValue,
        tagValue,
        assignmentType,
        assignToValue,
        planning ? {
          ...planning,
          estimatedEffort: String(planning.estimatedEffort)
        } : undefined,
        advanced,
        attachments
      );
    }
    await this.createTaskButton();
  }


  async setMoreOptions(
    categoryValue?: string,
    typeValue?: string,
    desValue?: string,
    tagValue?: string,
    assignmentType?: string,
    assignToValue?: string,
    planning?: {
      startDateSelector: string;
      startDate: string;
      startHour: string;
      startMinute: string;
      startPeriod: "AM" | "PM";
      dueDateOption: "Today" | "Tomorrow" | "Next week";
      estimatedEffort: string;
    },
    advanced?: {
      checklistItems: string[];
      checklistAttachmentItem: string;
      checklistAttachmentPaths: string[];
      followers: string[];
      followerEmployeeIds: string[];
      visibility: string;
      requiresApproval: boolean;
      approvalWorkflow: string;
    },
    attachments?: {
      filePaths: string[];
    }
  ): Promise<void> {

    // 1. Validate basic information
    if (
      !categoryValue ||
      !typeValue ||
      !desValue ||
      !tagValue ||
      !assignmentType ||
      !assignToValue
    ) {
      throw new Error("More Options details are required");
    }

    // 2. Validate Planning details if provided
    if (planning && (
      !planning.startDateSelector ||
      !planning.startDate ||
      !planning.startHour ||
      !planning.startMinute ||
      !planning.startPeriod ||
      !planning.dueDateOption ||
      !planning.estimatedEffort
    )) {
      throw new Error("All Planning details are required");
    }

    // 3. Validate Advanced details if provided
    if (
      advanced &&
      (
        advanced.checklistItems.length === 0 ||
        !advanced.checklistAttachmentItem ||
        advanced.checklistAttachmentPaths.length === 0 ||
        advanced.followers.length === 0 ||
        advanced.followerEmployeeIds.length === 0 ||
        advanced.followers.length !== advanced.followerEmployeeIds.length ||
        !advanced.visibility ||
        typeof advanced.requiresApproval !== "boolean" ||
        (advanced.requiresApproval && !advanced.approvalWorkflow)
      )
    ) {
      throw new Error("All Advanced details are required");
    }

    // 4. Validate Attachments if provided
    if (attachments && attachments.filePaths.length === 0) {
      throw new Error("At least one attachment is required");
    }

    // 5. Open More Options
    await this.page.getByRole("button", { name: "More Options" }).click();

    // 6. Pass the objects to the dropdown method
    await this.moreOptionsDropDown(
      categoryValue,
      typeValue,
      desValue,
      tagValue,
      assignmentType,
      assignToValue,
      planning,
      advanced,
      attachments
    );
  }

  @step
  async assertPlannedStart(date: string): Promise<void> {
    const box = this.page
      .locator("div")
      .filter({ has: this.page.locator("dt").getByText("Planned Start", { exact: true }) })
      .last();
    await expect(box).toContainText(date);
  }


  @step
  async clickTaskID(taskID: string): Promise<void> {

    // wait for the (filtered) list to show this task before counting rows
    await this.page
      .locator("tbody tr")
      .filter({ has: this.page.locator("td:first-child span", { hasText: taskID }) })
      .first()
      .waitFor({ state: "visible" })
      .catch(() => { });   // if it never appears, the original "not found" error below still fires

    // Locate parent task using Task ID
    const parentRow = this.page.locator('tbody tr:not([aria-label^="Sub-task of"])').filter({
      has: this.page.locator('td:first-child span', {
        hasText: taskID
      })
    });

    // Check if Parent Task ID is present
    if (await parentRow.count() > 0) {

      await expect(parentRow).toBeVisible();

      await parentRow.locator('td:first-child span').getByText(taskID, { exact: true }).click();

      return;
    }

    // Locate Sub Task using Task ID
    const childRow = this.page.locator('tbody tr[aria-label^="Sub-task of"]').filter({
      has: this.page.locator('td:first-child span', {
        hasText: taskID
      })
    });

    // Check if Sub Task ID is present
    if (await childRow.count() > 0) {

      await expect(childRow).toBeVisible();

      await childRow.locator('td:first-child span').getByText(taskID, { exact: true })
        .click();

      return;
    }

    throw new Error(`Task ID ${taskID} not found in Parent or Sub Task list`);
  }

  async setDueDate(
    dueDateSelector?: string,
    date?: string,
    hour?: string,
    minute?: string,
    period?: "AM" | "PM",
  ): Promise<void> {
    if (!date || !hour || !minute || !period || !dueDateSelector) {
      throw new Error("Due date details are required");
    }

    await this.datePicker.selectDueDate(
      dueDateSelector,
      date,
      hour,
      minute,
      period,
    );
  }

  async setStartDate(
    startDateSelector?: string,
    date?: string,
    hour?: string,
    minute?: string,
    period?: "AM" | "PM",
  ): Promise<void> {

    if (!date || !hour || !minute || !period || !startDateSelector) {
      throw new Error("Start date details are required");
    }

    await this.datePicker.selectDueDate(
      startDateSelector,
      date,
      hour,
      minute,
      period,
    );
  }

  async createSubTask(
    title: string,
    company: string,
    legalEntity: string,
    department: string,
    assignee: string,
    priority: string,
    moreOptions: boolean = false,
    dueDate: boolean = false,
    categoryValue?: string,
    typeValue?: string,
    desValue?: string,
    tagValue?: string,
    assignmentType?: string,
    assignToValue?: string,
    date?: string,
    hour?: string,
    minute?: string,
    period?: "AM" | "PM",
    dueDateSelector?: string,
  ) {
    //createSubTask
    await this.subTask();
    //popup fileds
    await this.popupField(title, company, legalEntity, department, assignee, priority);

    if (dueDate) {
      await this.setDueDate(dueDateSelector, date, hour, minute, period);
    }

    if (moreOptions) {
      await this.setMoreOptions(
        categoryValue,
        typeValue,
        desValue,
        tagValue,
        assignmentType,
        assignToValue,
      );
    }

    //create subTask
    await this.createSubTaskButton();
  }

  /**
   * moreOptionsDropDown method is used to fill the More Options section of the task creation form.
   * @param categoryValue 
   * @param typeValue 
   * @param desValue 
   * @param tagValue 
   * @param assignmentType 
   * @param assignToValue 
   */
  @step

  async moreOptionsDropDown(
    categoryValue: string,
    typeValue: string,
    desValue: string,
    tagValue: string,
    assignmentType: string,
    assignToValue: string,
    planning?: {
      startDateSelector: string;
      startDate: string;
      startHour: string;
      startMinute: string;
      startPeriod: "AM" | "PM";
      dueDateOption: "Today" | "Tomorrow" | "Next week",
      estimatedEffort: string;
    },
    advanced?: {
      checklistItems: string[];
      checklistAttachmentItem: string;
      checklistAttachmentPaths: string[];
      followers: string[];
      followerEmployeeIds: string[];
      visibility: string;
      requiresApproval: boolean;
      approvalWorkflow: string;
    },
    attachments?: {
      filePaths: string[];
    }
  ): Promise<void> {

    // Basic Information
    await this.basicInformation(
      categoryValue,
      typeValue,
      desValue,
      tagValue
    );

    // Assignment
    await this.assignment(
      assignmentType,
      assignToValue
    );

    // Planning - execute only if provided
    if (planning) {
      await this.planning(
        planning.startDateSelector,
        planning.startDate,
        planning.startHour,
        planning.startMinute,
        planning.startPeriod,
        planning.dueDateOption,
        planning.estimatedEffort
      );
    }

    // Advanced - execute only if provided
    if (advanced) {
      await this.advanced(
        advanced.checklistItems,
        advanced.checklistAttachmentItem,
        advanced.checklistAttachmentPaths,
        advanced.followers,
        advanced.followerEmployeeIds,
        advanced.visibility,
        advanced.requiresApproval,
        advanced.approvalWorkflow
      );
    }

    // Attachments - execute only if provided
    if (attachments) {
      await this.attachements(attachments.filePaths);
    }
  }


  /**
   * parentListViewAssert method is used to assert the details of a parent task in the list view.
   * @param taskID string
   * @param taskName string
   * @param status string
   * @param priority String
   */
  @step
  async parentListViewAssert(
    taskID: string,
    taskName: string,
    status: string,
    priority: string,
  ): Promise<void> {

    // Locate parent task row using Task ID
    const taskRow = this.page.locator('tr').filter({
      has: this.page.locator('td:first-child span', {
        hasText: taskID
      })
    });

    // Validate task row visibility
    await expect(taskRow).toBeVisible();

    // Validate Task ID
    await expect(taskRow.locator('td:nth-child(1) span').last()).toHaveText(taskID);

    // Validate Task Name
    await expect(taskRow.locator('td:nth-child(2) span[title]')).toHaveText(taskName);

    // Validate Status
    await expect(taskRow.locator('td:nth-child(3)')).toContainText(status);

    // Validate Priority
    await expect(taskRow.locator('td:nth-child(4)')).toContainText(priority);

  }

  /**
 * Asserts the details of a child task in the list view, ensuring it is correctly associated with its parent task.
 * @param parentTaskID 
 * @param childTaskID 
 * @param childTaskName 
 * @param status 
 * @param priority 
 * @param slaStatus 
 */
  @step
  async childTaskAssert(
    parentTaskID: string,
    childTaskID: string,
    childTaskName: string,
    status: string,
    priority: string,
    slaStatus: string
  ): Promise<void> {

    // Locate parent task using Parent Task ID
    const parentRow = this.page.locator('tbody tr:not([aria-label^="Sub-task of"])').filter({
      has: this.page.getByText(parentTaskID, { exact: true })
    });

    await expect(parentRow).toBeVisible();

    // Expand parent task if collapsed
    const expandButton = parentRow.locator('button[aria-expanded]');

    if (await expandButton.getAttribute('aria-expanded') === 'false') {
      await expandButton.click();
    }

    // Locate child task using Parent Task ID and Child Task ID
    const childRow = this.page.locator(`tbody tr[aria-label="Sub-task of ${parentTaskID}"]`)
      .filter({
        has: this.page.getByText(childTaskID, { exact: true })
      });

    // Validate child row visibility
    await expect(childRow).toBeVisible();

    // Validate parent-child relationship
    await expect(childRow).toHaveAttribute('aria-label', `Sub-task of ${parentTaskID}`);

    // Validate Child Task ID
    await expect(childRow.locator('td:nth-child(1) span').last()).toHaveText(childTaskID);

    // Validate Child Task Name
    await expect(childRow.locator('td:nth-child(2) span[title]')).toHaveText(childTaskName);

    // Validate Status
    await expect(childRow.locator('td:nth-child(3)')).toContainText(status);

    // Validate Priority
    await expect(childRow.locator('td:nth-child(4)')).toContainText(priority);

    // Validate SLA Status
    await expect(childRow.locator('td:nth-child(7)')).toContainText(slaStatus);
  }

  @step
  async moreOptionaddChecklist(checklistItems: string[]): Promise<void> {
    for (const item of checklistItems) {
      // Fill checklist name
      await this.page.getByPlaceholder("Add a checklist item...").fill(item);
      // Click Add button
      await this.page.getByRole("button", { name: "Add", exact: true }).click();

      console.log(`Checklist added: ${item}`);
    }
  }

  @step
  async addChecklist(checklistItems: string[]): Promise<void> {
    for (const item of checklistItems) {
      // Fill checklist name
      await this.page.getByPlaceholder("Add an item and press Enter").fill(item);
      // Click Add button
      await this.page.getByRole("button", { name: "Add", exact: true }).click();

      console.log(`Checklist added: ${item}`);
    }
  }




  private checklistRow(item: string): Locator {
    return this.page.locator("div.group")
      .filter({ has: this.page.locator("span.flex-1").getByText(item, { exact: true }) })
      .first();
  }

  private moreOptionChecklistRow(item: string): Locator {
    return this.page.locator("div.space-y-form-list > div")
      .filter({
        has: this.page.locator("span.min-w-0.flex-1.truncate")
          .getByText(item, { exact: true })
      })
      .first();
  }


  /** Reusable: assert any toast by its message (use for every status change too) */
  @step
  async assertToast(message: string): Promise<void> {
    const toast = this.page.getByRole("status").filter({ hasText: message }).first();
    await expect(toast).toBeVisible();
    console.log(`Toast verified: ${message}`);
  }

  private remindersCard(): Locator {
    return this.page.locator("div.rounded-card").filter({
      has: this.page.getByRole("heading", { name: "Reminders", exact: true }),
    });
  }

  @step
  async addReminder(option: string): Promise<void> {
    const card = this.remindersCard();
    await expect(card).toBeVisible();

    await card.getByRole("combobox").click();
    await this.page.getByRole("option", { name: option, exact: true }).click();
    await card.getByRole("button", { name: "+ Add Reminder", exact: true }).click();
  }

  @step
  async assertCustomReminderRequiresDate(message: string): Promise<void> {
    const card = this.remindersCard();
    await card.getByRole("combobox").click();
    await this.page.getByRole("option", { name: "Custom date & time", exact: true }).click();
    await card.getByRole("button", { name: "+ Add Reminder", exact: true }).click();

    await expect(this.page.getByRole("alert")).toHaveText(message);
    await expect(card.getByText("No reminders set for you on this task.", { exact: true }))
      .toBeVisible();
  }

  @step
  async assertReminderDisplayed(reminder: string): Promise<void> {
    const card = this.remindersCard();
    const reminderLabel = card.locator("p").filter({ hasText: reminder });
    await expect(reminderLabel).toHaveText(reminder);
    await expect(reminderLabel.locator("..").locator("p").first())
      .toHaveText(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  }

  @step
  async attachFileToNewTaskChecklistItem(
    item: string,
    filePath: string[]
  ): Promise<void> {

    const row = this.moreOptionChecklistRow(item);

    const attachButton = row.getByRole("button", {
      name: "Attach files"
    });

    const [fileChooser] = await Promise.all([
      this.page.waitForEvent("filechooser"),
      attachButton.click()
    ]);

    await fileChooser.setFiles(filePath);
  }

  @step
  async attachFileToChecklistItem(
    item: string,
    filePath: string[]
  ): Promise<void> {

    const row = this.checklistRow(item);

    await row.hover();

    const attachButton = row.getByRole("button", {
      name: "Attach files"
    });

    const [fileChooser] = await Promise.all([
      this.page.waitForEvent("filechooser"),
      attachButton.click()
    ]);

    await fileChooser.setFiles(filePath);
  }

  /** Assert a checklist item exists and is checked / unchecked */
  @step
  async assertChecklistItem(item: string, checked: boolean): Promise<void> {
    const row = this.checklistRow(item);
    await expect(row).toBeVisible();
    const checking = row.locator('input[type="checkbox"]')
    if (checked) {
      await expect(checking).not.toBeChecked()
    }
    else {
      await expect(checking).toBeChecked()
    }
  }

  /** The attachment card under a checklist item (file name + Preview/Download buttons) */
  private attachmentCard(filePath: string): Locator {
    return this.page
      .locator("div")
      .filter({ has: this.page.getByTitle(path.basename(filePath), { exact: true }) })
      .filter({ has: this.page.getByRole("button", { name: "Preview" }) })
      .last(); // innermost div holding the file name and its buttons
  }

  /** Click Preview, assert the image opens (blob tab and really rendered), then close it */
  @step
  async previewChecklistAttachment(filePath: string): Promise<void> {
    const card = this.attachmentCard(filePath);
    await card.hover();
    await expect(card).toBeVisible();

    const [viewer] = await Promise.all([
      this.page.context().waitForEvent("page"),
      card.getByRole("button", { name: "Preview" }).click(),
    ]);
    await viewer.waitForLoadState();

    const image = viewer.locator("img");
    await expect(image).toBeVisible();
    await expect
      .poll(() => image.evaluate((img) => (img as any).naturalWidth))
      .toBeGreaterThan(0);
    expect(viewer.url()).toMatch(/^blob:/);

    await viewer.close();
    console.log(`Attachment previewed: ${path.basename(filePath)}`);
  }

  /** Click Download and assert the browser received the file with the right name */
  @step
  async downloadChecklistAttachment(filePath: string): Promise<void> {
    const card = this.attachmentCard(filePath);
    await card.hover();

    const [download] = await Promise.all([
      this.page.waitForEvent("download"),
      card.getByRole("button", { name: "Download" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(path.basename(filePath));
    console.log(`Attachment downloaded: ${download.suggestedFilename()}`);
  }



  @step
  async checkChecklist(checklistItems: string[]): Promise<void> {
    for (const item of checklistItems) {
      // 1. Find the checklist ROW by its item name.
      //    Scope to the checklist container if you have one (better than div.group).
      const row = this.page.locator("div.group").filter({ has: this.page.locator("span.flex-1").getByText(item, { exact: true }), })
        .first(); // guard against stray matches

      await expect(
        row,
        `Checklist row "${item}" should be visible`,
      ).toBeVisible();

      // 2. Get the checkbox inside this specific row
      const checkbox = row.locator('input[type="checkbox"]');
      await expect(checkbox).toBeVisible();

      // 3. Only check if not already checked (rows like "Check wall condition"
      //    may arrive pre-checked from the template).
      if (!(await checkbox.isChecked())) {
        await checkbox.click();
      }

      // 4. Verify checked state
      await expect(checkbox).toBeChecked();
      console.log(`Checklist "${item}" checked successfully`);
    }
  }

  @step
  async remove_unChecklist(checkListRemove: string[]): Promise<void> {
    for (const item of checkListRemove) {
      // Locate checklist row by exact item name
      const checklistRow = this.page
        .locator("div.group")
        .filter({ has: this.page.getByText(item, { exact: true }) });
      // Assert checklist item exists
      await expect(checklistRow).toBeVisible();

      // Click Remove item button
      await checklistRow.getByRole("button", { name: "Remove item" }).click();

      // Assert checklist item is removed
      await expect(checklistRow).toHaveCount(0);

      console.log(`Checklist "${item}" removed successfully`);
    }
  }

  /** Open Activity, mention a user (picked by its unique email), add text and post */
  @step
  async postComment(mentionSearch: string, mentionEmail: string, text: string): Promise<void> {
    await this.page.getByRole("tab", { name: "Activity", exact: true }).click();

    const box = this.page.getByRole("textbox", { name: "Write a comment" });
    await box.fill(mentionSearch);

    // two suggestions contain "user1" in the name, but the email is unique
    const suggestion = this.page.getByText(mentionEmail, { exact: true });
    await expect(suggestion).toBeVisible();
    await suggestion.click();

    await box.press("End");                      // put the cursor after the inserted mention
    await box.pressSequentially(` ${text}`);

    const post = this.page.getByRole("button", { name: "Post Comment" });
    await expect(post).toBeEnabled();
    await post.click();

    await expect(box).toHaveValue("");           // composer cleared after posting
    console.log(`Comment posted: ${mentionSearch} ${text}`);
  }

  //task ID
  @step
  async getTaskID(): Promise<string> {
    // Step 1: Locate Task ID
    const taskIdLocator = this.page
      .locator('span.inline-flex > span[aria-current="page"]')
      .filter({ hasText: /^TSK-\d{4}-\d+$/ })
      .last();

    // Step 2: Scroll into view
    //await taskIdLocator.scrollIntoViewIfNeeded();

    // Step 3: Assert Task ID is visible
    await expect(taskIdLocator).toBeVisible();

    // Step 4: Get Task ID
    const taskID = (await taskIdLocator.innerText()).trim();

    // Step 5: Validate Task ID format
    expect(taskID).toMatch(/^TSK-\d{4}-\d+$/);

    console.log(`Task ID - ${taskID}`);

    return taskID;
  }

  //assert taskID
  @step
  async assertTaskID(expectedTaskID: string): Promise<void> {
    const taskIdLocator = this.page
      .locator('span[aria-current="page"]')
      .filter({ hasText: /^TSK-\d{4}-\d+$/ });

    await expect(taskIdLocator).toHaveText(expectedTaskID);

    console.log(`Task ID verified: ${expectedTaskID}`);
  }

  @step
  async popupField(title: string, company: string | undefined, legalEntity: string, department: string, assignee: string, priority: string) {
    // Task Title
    await this.page.locator("#quick-title").fill(title);
    // Company is optional when creating a task.
    if (company) {
      const companyField = this.page.locator("#quick-company");
      if (await companyField.isVisible()) {
        await this.companyDp(company);
      } else {
        console.log(`Company field not on this form - skipped "${company}"`);
      }
    }
    //legalEntity
    await this.legalEntityDp(legalEntity);
    //department
    await this.departmentDp(department);

    // Assign To
    await this.assignTo(assignee);
    // Priority
    await this.page.locator("#quick-priority").click();
    await this.page
      .getByRole("option", { name: priority, exact: true })
      .click();
  }

  @step
  async createSubTaskButton() {
    await this.page
      .getByRole("dialog", { name: "New Sub-task" })
      .getByRole("button", { name: "Create Task" })
      .click();
    await this.page.waitForLoadState("networkidle");
  }

  @step
  async createTaskButton() {
    await this.page.getByRole("button", { name: "Create Task", exact: true }).last().click();
    await this.page.waitForLoadState("networkidle");
  }

  @step
  async verifyLegalEntityInCreateTaskDropdown(
    legalEntityName: string,
  ): Promise<void> {
    await this.page
      .getByRole("button", { name: "Create Task", exact: true })
      .last()
      .click();

    const dialog = this.page.getByRole("dialog", { name: "Create Task" });
    await expect(dialog).toBeVisible();

    await dialog
      .getByRole("combobox", { name: "Legal Entity", exact: true })
      .click();
    await expect(
      this.page.getByRole("option", {
        name: legalEntityName,
        exact: true,
      }),
    ).toBeVisible();

    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toBeHidden();
  }

  @step
  async verifyDepartmentInCreateTaskDropdown(
    legalEntityName: string,
    departmentName: string,
  ): Promise<void> {
    await this.page
      .getByRole("button", { name: "Create Task", exact: true })
      .last()
      .click();

    const dialog = this.page.getByRole("dialog", { name: "Create Task" });
    await expect(dialog).toBeVisible();

    await dialog
      .getByRole("combobox", { name: "Legal Entity", exact: true })
      .click();
    await this.page
      .getByRole("option", { name: legalEntityName, exact: true })
      .click();

    await dialog
      .getByRole("combobox", { name: "Department", exact: true })
      .click();
    await expect(
      this.page.getByRole("option", {
        name: departmentName,
        exact: true,
      }),
    ).toBeVisible();

    await this.page.keyboard.press("Escape");
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toBeHidden();
  }

  @step
  async subTask() {
    await this.page.getByRole("button", { name: "Add Sub-task", exact: true }).click();

    const dialog = this.page.getByRole("dialog", { name: "New Sub-task" });
    await expect(dialog).toBeVisible();
  }



  async getSubTaskDetails(title: string): Promise<string> {
    const subTask = this.page
      .locator("button[id^='subtask-']")
      .filter({ hasText: title });

    await subTask.waitFor({ state: "visible" });

    const taskId = await subTask.locator(".font-mono").innerText();

    const taskTitle = await subTask.locator(".font-medium").innerText();

    const priority = await subTask
      .locator(".font-mono")
      .locator("xpath=following-sibling::span[1]")
      .innerText()
      .catch(() => "");

    const details = await subTask.innerText();

    console.log("Task ID:", taskId);
    console.log("Title:", taskTitle);
    console.log("Details:", details);

    return taskId;
  }

  async click_SubTaskID(taskID: string): Promise<void> {
    const subTask = this.page.locator("button[id^='subtask-']").filter({ hasText: taskID });
    await subTask.waitFor({ state: "visible" });
    await subTask.click();
  }

  /**
   * @param title passing string value in the title Field
   * @param assignee passing string value in the assignee Field
   * @param status passing string value in the status Field
   */

  @step
  async assertTask(
    title: string,
    createdBy: string,
    status: string,
    assignee: string,
    follower: string,
  ): Promise<void> {
    //heading
    await expect(this.page.getByRole("heading", { name: title })).toHaveText(
      title,
    );
    //create By
    await expect(
      this.page.locator("p").filter({ hasText: "Created by" }),
    ).toContainText(createdBy);
    //status text
    await this.statusText(status);
    //assignee
    const assigneesCard = this.page
      .locator("div.rounded-card")
      .filter({ hasText: "Assignees" });
    await expect(
      assigneesCard.getByText(assignee, { exact: true }),
    ).toBeVisible();

    //followers
    await this.followers(follower);
  }

  @step
  async followers(follower: string): Promise<void> {
    const followersCard = this.page
      .locator("div.rounded-card")
      .filter({
        has: this.page.getByRole("heading", {
          name: "Followers",
          exact: false,
        }),
      });

    await expect(followersCard).toBeVisible();

    const noFollowers = followersCard.getByText("No followers yet.", {
      exact: true,
    });

    const followerList = followersCard.locator("ul li");

    // Check actual UI text
    const followersText = await followersCard.innerText();

    if (followersText.includes("No followers yet.")) {
      // No followers condition
      await expect(noFollowers).toBeVisible();
      await expect(followerList).toHaveCount(0);

      console.log("Verified: No followers yet.");
    } else {
      // Followers available condition
      const followerName = followerList.filter({ hasText: follower });

      await expect(followerName).toBeVisible();
      await expect(followerName).toContainText(follower);

      console.log(`Follower "${follower}" verified successfully`);
    }
  }

  @step
  async assertAssigneeRole(assignee: string, role: string): Promise<void> {
    const card = this.page.locator("div.rounded-card").filter({
      has: this.page.getByRole("heading", { name: /^Assignees/ }),
    });
    const row = card.getByRole("listitem").filter({
      has: this.page.getByText(assignee, { exact: true }),
    });

    await expect(row).toHaveCount(1);
    await expect(row.getByText(role, { exact: true })).toBeVisible();
  }

  @step
  async assertAssignmentHistory(activity: string, reason: string): Promise<void> {
    const card = this.page.locator("div.rounded-card").filter({
      has: this.page.getByRole("heading", { name: /^Assignment History/ }),
    });
    const entry = card.getByRole("listitem").filter({ hasText: activity });

    await expect(entry).toHaveCount(1);
    await expect(entry).toContainText(reason);
  }

  /** Followers card: click Unfollow, then the button becomes Follow and the list is empty */
  @step
  async unfollowTask(): Promise<void> {
    const card = this.page
      .locator("div.rounded-card")
      .filter({ has: this.page.getByRole("heading", { name: /^Followers/ }) });

    await card.getByRole("button", { name: "Unfollow", exact: true }).click();

    await expect(card.getByRole("button", { name: "Follow", exact: true })).toBeVisible();
    await expect(card.getByText("No followers yet.", { exact: true })).toBeVisible();
    console.log("Unfollowed: button changed to Follow");
  }

  /** Task page: Due box is labelled "Overdue" and its date + time is in the past */
  @step
  async assertOverdue(): Promise<void> {
    const dueBox = this.page
      .locator("div")
      .filter({ has: this.page.locator("dt", { hasText: /^Due/ }) })
      .last();

    await expect(dueBox.locator("dt")).toContainText("Overdue");

    const text = (await dueBox.locator("dd").innerText()).replace(/\s+/g, " ").trim(); // "2026-12-10 14:37:00"
    const due = new Date(text.replace(" ", "T"));
    expect(due.getTime(), `Due "${text}" should be in the past`).toBeLessThan(Date.now());
    console.log(`Overdue verified: due ${text}`);
  }

  @step
  async statusText(status: string): Promise<void> {
    //status
    await expect(
      this.page.locator("dd").getByText(status, { exact: true }),
    ).toHaveText(status);
  }

  /**
   * Clicks the More button and selects the specified action.
   *
   * @param value - The action to perform from the task menu.
   */
  @step
  async moreActionButton(value: string): Promise<void> {
    const moreButton = this.page.locator('button[aria-label="More Actions"]');

    // Wait and click More button
    await moreButton.click();

    if (value === "Edit") {
      const editButton = this.page.locator("#task-action-edit");
      await editButton.click();
    } else if (value === "Reassign") {
      const reassignButton = this.page.locator("#task-action-reassign");
      await reassignButton.click();
    } else if (value === "Delegate") {
      await this.page.locator("#task-action-delegate").click();
    } else if (value === "Unfollow") {
      const unfollowButton = this.page.getByRole("button", {
        name: "Unfollow",
        exact: true,
      });

      await unfollowButton.click();
    } else if (value === "Delete") {
      const deleteButton = this.page.locator("#task-action-delete");
      await deleteButton.click();

      const warningMessage = this.page.getByText(
        "This task contains 1 sub-task. Delete the sub-task before deleting this task.",
        { exact: true },
      );

      if (await warningMessage.isVisible().catch(() => false)) {
        await expect(warningMessage).toBeVisible();

        await this.page.getByRole("button", { name: "Got it" }).click();
      } else {
        // Confirm dialog: fill the reason and type DELETE, then the Delete button is enabled
        const dialog = this.page.getByRole("dialog", { name: "Delete this task?" });
        await dialog.getByPlaceholder("Why is this being deleted?").fill("Deleted by automation test");
        await dialog.getByPlaceholder("DELETE", { exact: true }).fill("DELETE");

        const deleteButton = dialog.getByRole("button", { name: "Delete task" });
        await expect(deleteButton).toBeEnabled();
        await deleteButton.click();

        // Toast: "Task deleted successfully."
        await this.assertTaskDeleted();
      }
    } else {
      throw new Error(`Invalid More action: ${value}`);
    }

    console.log(`${value} button clicked successfully`);
  }

  @step
  async delegateTask(delegateTo: string, reason: string, successMessage: string): Promise<void> {
    await this.moreActionButton("Delegate");

    const dialog = this.page.getByRole("dialog", { name: "Delegate Task" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("combobox").fill(delegateTo);
    const delegateOption = this.page.getByRole("option").filter({ hasText: delegateTo });
    await expect(delegateOption).toHaveCount(1);
    await delegateOption.click();

    await dialog.getByRole("textbox", { name: "Reason / Comment" }).fill(reason);
    const submit = dialog.getByRole("button", { name: "Delegate", exact: true });
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(dialog).toBeHidden();

    await this.assertToast(successMessage);
    await this.closeToast();
  }

  @step
  async deleteTask() {
    await this.moreActionButton("Delete");
  }
  @step
  async assertTaskDeleted(): Promise<void> {
    // Locate success toast
    const successToast = this.page
      .getByRole("status")
      .filter({ hasText: "Task deleted successfully." });

    // Assert toast is visible
    await expect(successToast).toBeVisible();
  }
  @step
  async assertTaskToast(title: string, status: string): Promise<void> {
    const toast = this.page
      .locator('[role="status"]')
      .filter({ hasText: title });
    await expect(toast).toBeVisible();
    await expect(toast).toContainText(title);
    await expect(toast).toContainText(`Status: ${status}`);
    console.log(`Toast verified: ${title} - ${status}`);
  }
  @step
  async closeToast(): Promise<void> {
    const toast = this.page.locator('[role="status"]');
    const closeButtons = toast.getByRole("button", { name: "Dismiss notification" });

    // Toasts also dismiss themselves, so a button can vanish while we click it.
    // Click the first one, ignore a click that fails because it is gone, and repeat.
    for (let i = 0; i < 10 && (await closeButtons.count()) > 0; i++) {
      await closeButtons.first().click({ timeout: 2000 }).catch(() => { });
    }

    await expect(closeButtons).toHaveCount(0);
    console.log("Toast notification closed successfully");
  }

  /**
   * Performs a task action, validates the updated status,
   * and dismisses the toast notification.
   *
   * @param action - Task action (Accept, Start, Pause, Resume, Complete, Close, Reopen).
   * @param status - Expected task status after the action.
   */
  @step
  async taskAction(action: string, status: string, toastMessage?: string): Promise<void> {
    const actionButton = this.page.locator(`button[aria-label="${action} Task"]`);
    await actionButton.click();

    await this.statusText(status);

    if (toastMessage) {
      await this.assertToast(toastMessage);
    }


    await this.closeToast();
    console.log(`${action} Task - ${status} verified successfully`);
  }

  @step
  async changeStatusFromDropdown(status: string, toastMessage: string): Promise<void> {
    await this.page.locator("#task-status-select").click();
    await this.page.locator("#task-status-select-list").getByRole("option", { name: status, exact: true }).click();

    await this.statusText(status);
    await this.assertToast(toastMessage);
    await this.closeToast();
    console.log(`Status changed from dropdown: ${status}`);
  }

  @step
  async assertActionEnabled(action: string, enabled: boolean): Promise<void> {
    const button = this.page.locator(`#task-action-${action.toLowerCase()}`);
    await expect(button).toBeEnabled({ enabled });
  }

  @step
  async editTaskandSave(
    title: string,
    categoryValue: string,
    typeValue: string,
    desValue: string,
    days: string,
  ): Promise<void> {
    await this.moreActionButton("Edit");
    //edit page fill
    await this.editTaskScreen(title, categoryValue, typeValue, desValue, days);
  }

  @step
  async assertCreatedBy(createdBy: string): Promise<void> {
    await expect(
      this.page.locator("p").filter({ hasText: "Created by" }),
    ).toContainText(createdBy);
  }

  @step
  async assertEditTask(days: string, description: string) {
    //working days
    const estimate = `${days} working days`;

    await expect(
      this.page
        .locator("div")
        .filter({
          has: this.page.locator("dt").getByText("Estimate", { exact: true }),
        })
        .getByText(estimate, { exact: true }),
    ).toBeVisible();
    //description
    await expect(
      this.page.getByText(description, { exact: true }),
    ).toBeVisible();
  }

  @step
  async searchBar(taskID: string): Promise<void> {
    await this.page.locator('input[aria-label="Search tasks"]').fill(taskID);
  }

  /**
   * @param filterType - Status, Priority, Category, Assigned department or Assigned employee
   * @param value - Dropdown option to select
   */

  @step
  async filterBy(
    filterType: "Status" | "Priority" | "Category" | "Assigned department" | "Assigned employee",
    value: string,
  ): Promise<void> {
    // Label is now "Filter by status: All statuses", so match the start of it (not exact)
    const dropdown = this.page.getByRole("combobox", {
      name: new RegExp(`^Filter by ${filterType.toLowerCase()}`),
    });

    // Filters are inside a panel: open it if the dropdown isn't showing
    if (!(await dropdown.isVisible())) {
      await this.page.getByRole("button", { name: /^Filters?\b/i }).click();
    }

    await dropdown.click();

    // Select the requested option
    const option = this.page.getByRole("option", { name: value, exact: true });

    await expect(option).toBeVisible();
    await option.click();

    // Multi-select keeps the list open: close it so it doesn't cover the next field
    await this.page.keyboard.press("Escape");

    // Validate active filter chip
    if (!value.startsWith("All")) {
      const activeFilters = this.page.getByLabel("Active filters");

      await expect(activeFilters).toContainText(`${filterType}:`);

      await expect(activeFilters).toContainText(value);
    }
  }

  async clearFilter(): Promise<void> {
    // The Filters panel stays open after choosing a value and covers "Clear filters": close it first
    const panel = this.page.getByRole("dialog", { name: "Filters" });
    if (await panel.isVisible()) {
      await this.page.keyboard.press("Escape");
      await expect(panel).toBeHidden();
    }

    await this.page.getByRole("button", { name: "Clear filters" }).click();
  }

  @step
  async attachements(filePaths: string[]): Promise<void> {
    const uploadButton = this.page.getByRole("button", {
      name: "Upload Files",
      exact: true,
    });

    // Assert upload button is visible
    await expect(uploadButton).toBeVisible();
    // Handle file chooser
    const [fileChooser] = await Promise.all([
      this.page.waitForEvent("filechooser"),
      uploadButton.click(),
    ]);

    // Upload files
    await fileChooser.setFiles(filePaths);
    console.log(`Files selected: ${filePaths.join(", ")}`);
  }

  async addDependency(taskID: string): Promise<void> {

    // Step 1: Locate Dependencies section
    const dependencySection = this.page
      .locator("section")
      .filter({
        has: this.page.getByRole("heading", {
          name: "Dependencies",
          exact: true
        })
      });

    await expect(dependencySection).toBeVisible();

    // Step 2: Click Add Dependency button
    await dependencySection
      .getByRole("button", {
        name: "Add dependency",
        exact: true
      })
      .click();

    // Step 3: Search Dependency Task ID
    const searchInput = this.page.getByRole("searchbox", {
      name: "Search tasks to depend on"
    });

    await expect(searchInput).toBeVisible();
    await searchInput.fill(taskID);

    // Step 4: Locate Task ID in search results
    const dependencyRow = this.page
      .locator("ul li")
      .filter({
        has: this.page.getByText(taskID, {
          exact: true
        })
      });

    // Step 5: Locate No Matching Tasks message
    const noMatchingTasks = this.page
      .locator("ul li")
      .getByText("No matching tasks", {
        exact: true
      });

    // Step 6: Wait for search result or empty state
    await expect(
      dependencyRow.or(noMatchingTasks)
    ).toBeVisible();

    // Step 7: Handle matching task
    if (await dependencyRow.isVisible()) {

      // Assert Task ID
      await expect(
        dependencyRow.locator("span.font-mono")
      ).toHaveText(taskID);

      // Click Add button
      await dependencyRow
        .getByRole("button", {
          name: "Add",
          exact: true
        })
        .click();

      // Added dependency must appear under "Waits for"
      const waitsFor = this.page.locator('section[aria-label="Waits for"]');
      await expect(waitsFor.locator("li").filter({ hasText: taskID })).toBeVisible();

      console.log(`Dependency added: ${taskID}`);

    } else {

      // Assert No Matching Tasks message
      await expect(noMatchingTasks).toBeVisible();
      await expect(noMatchingTasks).toHaveText(
        "No matching tasks"
      );

      console.log(
        `No matching tasks found for Task ID: ${taskID}`
      );
    }
  }

  /**
   * Select Company from dropdown
   */
  @step
  async companyDp(companyValue: string): Promise<void> {

    const dropdown = this.page.locator("#quick-company");

    // Check currently selected company
    if ((await dropdown.innerText()).trim() !== companyValue) {

      await dropdown.click();

      await this.page.getByRole("option", { name: companyValue, exact: true }).click();
    }

    // Assert selected company
    await expect(dropdown).toHaveText(companyValue);

  }

  /**
  * Select Department from dropdown
  */
  @step
  async departmentDp(departmentValue: string): Promise<void> {

    const dropdown = this.page.locator("#quick-department");

    if ((await dropdown.innerText()).trim() !== departmentValue) {

      await dropdown.click();

      await this.page.getByRole("option", { name: departmentValue, exact: true }).click();
    }

    // Assert selected Department
    await expect(dropdown).toHaveText(departmentValue);
  }

  /**
   * Select Legal Entity from dropdown
   */
  @step
  async legalEntityDp(legalEntityValue: string): Promise<void> {

    const dropdown = this.page.locator("#quick-legal-entity");

    if ((await dropdown.innerText()).trim() !== legalEntityValue) {

      await dropdown.click();

      await this.page.getByRole("option", { name: legalEntityValue, exact: true }).click();
    }
    // Assert selected Legal Entity
    await expect(dropdown).toHaveText(legalEntityValue);

  }

  async verifyCompletedStatusEnabled(): Promise<void> {

    // Open the status dropdown
    await this.page.locator("#task-status-select").click();

    // Locate Completed option
    const completedOption = this.page.getByRole("option", {
      name: "Completed"
    });

    // Verify it is enabled
    await expect(completedOption).toBeEnabled();

    // click complete status
    await completedOption.click();
  }

  @step
  async verifyCompletStatusDisabledDepen(): Promise<void> {

    // Open the status dropdown
    await this.page.locator("#task-status-select").click();

    // Locate Completed option
    const completedOption = this.page.getByRole("option", {
      name: 'Completed'
    });

    // Verify it is disabled
    await expect(completedOption).toBeDisabled();

    // Verify the dependency restriction message
    await expect(completedOption).toContainText(
      "Dependency Task Pending"
    );

    // Close the dropdown
    await this.page.keyboard.press("Escape");
  }

  @step
  async clickDependencyTaskById(taskId: string): Promise<void> {
    const dependencyTask = this.page
      .getByRole("region", { name: "Waits for" })
      .getByRole("link")
      .filter({ hasText: taskId });

    await expect(dependencyTask).toBeVisible();
    await dependencyTask.click();

  }

  async clickBlockedTaskById(taskId: string): Promise<void> {
    const blockedTask = this.page
      .locator('section[aria-label="Blocks"]')
      .getByRole("link")
      .filter({ hasText: taskId });

    await expect(blockedTask).toBeVisible();
    await blockedTask.click();
  }

  async cancelTask(status: string) {

    await this.page.locator("#task-status-select").click();
    await this.page
      .locator("#task-status-select-list")
      .getByRole("option", { name: status, exact: true })
      .click();

    await this.statusText(status);
  }

  @step
  async planning(
    startDateSelector: string,
    startDate: string,
    startHour: string,
    startMinute: string,
    startPeriod: "AM" | "PM",
    dueDateOption: "Today" | "Tomorrow" | "Next week",
    estimatedEffort: string
  ): Promise<void> {

    const planningButton = this.page.getByRole(
      'button'
    ).filter({ hasText: "Planning" });

    if (await planningButton.getAttribute("aria-expanded") === "false") {
      await planningButton.click();
    }

    await this.setStartDate(
      startDateSelector, startDate, startHour, startMinute, startPeriod
    );

    await this.selectDueDateOption(dueDateOption);

    await this.page.locator("#estimated_effort_days")
      .fill(estimatedEffort);
  }

  @step
  async advanced(
    checklistItems: string[],
    item: string,
    filePath: string[],
    followers: string[],
    followerEmployeeIds: string[],
    visibility: string,
    requiresApproval: boolean,
    approvalWorkflow: string
  ): Promise<void> {

    // Open Advanced section if collapsed
    const advancedButton = this.page.getByRole(
      'button'
    ).filter({ hasText: "Advanced" });

    if (
      await advancedButton.getAttribute("aria-expanded") === "false"
    ) {
      await advancedButton.click();
    }

    // 1. Add checklist items
    await this.moreOptionaddChecklist(checklistItems);
    await this.attachFileToNewTaskChecklistItem(item, filePath);

    // 2. Select followers
    await this.moreoptionAddFollowers(followers, followerEmployeeIds);

    // 3. Select visibility
    await this.selectVisibility(visibility);

    // 4. Handle Requires Approval checkbox
    await this.enableRequireApproval(requiresApproval, approvalWorkflow);
  }

  @step
  async moreoptionAddFollowers(
    followers: string[],
    followerEmployeeIds: string[]
  ): Promise<void> {

    if (followers.length !== followerEmployeeIds.length) {
      throw new Error("Followers and Employee IDs count must be equal");
    }

    const followerInput = this.page.getByPlaceholder("Add a follower...");

    for (let i = 0; i < followers.length; i++) {

      await followerInput.fill(followers[i]);

      const employeeOption = this.page.getByText(
        followerEmployeeIds[i]
      );

      await expect(employeeOption).toBeVisible();
      await employeeOption.click();

      console.log(
        `Follower selected: ${followers[i]} - ${followerEmployeeIds[i]}`
      );
    }
  }

  @step
  async selectVisibility(visibility: string): Promise<void> {

    const visibilityDropdown = this.page.locator("#visibility");

    await expect(visibilityDropdown).toBeVisible();
    await expect(visibilityDropdown).toBeEnabled();

    await visibilityDropdown.click();

    const visibilityOption = this.page.getByRole("option", {
      name: visibility,
      exact: true
    });

    await expect(visibilityOption).toBeVisible();

    // Click the requested option
    await visibilityOption.click();

    // Verify selected visibility
    await expect(visibilityDropdown).toContainText(visibility);
  }

  @step
  async enableRequireApproval(
    requiresApproval: boolean,
    approvalWorkflow?: string
  ): Promise<void> {

    const checkbox = this.page.getByRole("checkbox", {
      name: "Requires approval before closing"
    });

    const workflowDropdown = this.page.locator("#approval_workflow_id");

    if (requiresApproval) {

      if (!approvalWorkflow) {
        throw new Error("Approval workflow is required");
      }

      await expect(checkbox).toBeVisible();
      await expect(checkbox).toBeEnabled();

      await checkbox.check();
      await expect(checkbox).toBeChecked();

      await expect(workflowDropdown).toBeEnabled();
      await workflowDropdown.click();

      const workflowOption = this.page.getByRole("option", {
        name: approvalWorkflow,
        exact: true
      });

      await expect(workflowOption).toBeVisible();
      await workflowOption.click();

    } else {
      await expect(checkbox).not.toBeChecked();
    }
  }

  async searchTaskAndVerifyStatus(taskID: string, expectedStatus: string) {
    // Search using Task ID
    await this.page.getByPlaceholder("Search by title or task number...").fill(taskID);

    // Locate the row containing the Task ID
    const taskRow = this.page
      .getByRole("row")
      .filter({ hasText: taskID });

    // Verify the row is visible
    await expect(taskRow).toBeVisible();

    // Verify the status in that row
    await expect(
      taskRow.getByText(expectedStatus, { exact: true })
    ).toBeVisible();
  }

  @step
  async selectDueDateOption(option: "Today" | "Tomorrow" | "Next week"): Promise<void> {
    const dueDateSection = this.page.locator('[aria-label="Quick due date"]');

    await dueDateSection.getByRole("button", { name: option }).click();
  }
}