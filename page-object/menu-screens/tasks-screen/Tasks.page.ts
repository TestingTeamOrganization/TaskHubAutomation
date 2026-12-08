import { step } from "helpers/Test-Steps-Decorator";
import { Page, expect } from "@playwright/test";
import { EditTask } from "./Edit-Task";
import { DatePicker } from "page-object/utils/DatePicker";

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
   */

  @step
  async createTask(
    title: string,
    company:string | undefined,
    legalEntity:string,
    department:string,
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
  ): Promise<void> {
    await this.createTaskButton();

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

    await this.createTaskButton();
  }



    async setMoreOptions(
    categoryValue?: string,
    typeValue?: string,
    desValue?: string,
    tagValue?: string,
    assignmentType?: string,
    assignToValue?: string,
  ): Promise<void> {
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

    await this.page.getByRole("button", { name: "More Options" }).click();

    await this.moreOptionsDropDown(
      categoryValue,
      typeValue,
      desValue,
      tagValue,
      assignmentType,
      assignToValue,
    );
  }


  @step
async clickTaskID(taskID: string): Promise<void> {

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

    async createSubTask(
    title: string,
    company:string,
    legalEntity:string,
    department:string,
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
  ) {
    //basic information
    await this.basicInformation(categoryValue, typeValue, desValue, tagValue);
    //assignment
    await this.assignment(assignmentType, assignToValue);
    //planning
    //advanced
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
  const taskRow = this.page.locator('tr').filter({has: this.page.locator('td:first-child span', {
        hasText: taskID})});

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
  const parentRow = this.page.locator('tbody tr:not([aria-label^="Sub-task of"])') .filter({has: this.page.getByText(parentTaskID, { exact: true })
    });

  await expect(parentRow).toBeVisible();

  // Expand parent task if collapsed
  const expandButton = parentRow.locator('button[aria-expanded]');

  if (await expandButton.getAttribute('aria-expanded') === 'false') {
    await expandButton.click();
  }

  // Locate child task using Parent Task ID and Child Task ID
  const childRow = this.page.locator(`tbody tr[aria-label="Sub-task of ${parentTaskID}"]`)
  .filter({has: this.page.getByText(childTaskID, { exact: true })
    });

  // Validate child row visibility
  await expect(childRow).toBeVisible();

  // Validate parent-child relationship
  await expect(childRow).toHaveAttribute('aria-label',`Sub-task of ${parentTaskID}`);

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
  async addChecklist(checklistItems: string[]): Promise<void> {
    for (const item of checklistItems) {
      // Fill checklist name
      await this.page.getByRole("textbox", { name: "New checklist item" }).fill(item);
      // Click Add button
      await this.page.getByRole("button", { name: "Add", exact: true }).click();

      console.log(`Checklist added: ${item}`);
    }
  }

  @step
  async checkChecklist(checklistItems: string[]): Promise<void> {
    for (const item of checklistItems) {
      // 1. Find the checklist ROW by its item name.
      //    Scope to the checklist container if you have one (better than div.group).
      const row = this.page.locator("div.group").filter({has: this.page.locator("span.flex-1").getByText(item, { exact: true }),})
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
    const companyDropdown = this.page.locator("#quick-company");
    if (await companyDropdown.count()>0 && (company)) {
      await this.companyDp(company);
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
      const followerName = followerList.filter({
        has: this.page.getByText(follower, { exact: true }),
      });

      await expect(followerName).toBeVisible();
      await expect(followerName).toContainText(follower);

      console.log(`Follower "${follower}" verified successfully`);
    }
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
   * @param value - The action to perform: Edit, Reassign, Unfollow, or Delete.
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
        await this.page.getByRole("button", { name: "Delete task" }).click();

        await this.assertTaskDeleted();
      }
    } else {
      throw new Error(`Invalid More action: ${value}`);
    }

    console.log(`${value} button clicked successfully`);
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
    const closeButton = toast.getByRole("button", {
      name: "Dismiss notification",
    });
    await closeButton.click();
    await expect(toast).toBeHidden();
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
  async taskAction(action: string, status: string): Promise<void> {
    // Click task action button
    const actionButton = this.page.locator(
      `button[aria-label="${action} Task"]`,
    );

    await actionButton.click();

    // Verify updated task status
    await this.statusText(status);

    await this.closeToast();
    console.log(`${action} Task - ${status} verified successfully`);
  }
  @step
  async changeStatusFromDropdown(status: string): Promise<void> {
    await this.page.locator("#task-status-select").click();
    await this.page
      .locator("#task-status-select-list")
      .getByRole("option", { name: status, exact: true })
      .click();

    await this.statusText(status);
    await this.closeToast();
    console.log(`Status changed from dropdown: ${status}`);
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
   * @param filterType - Status, Priority, or Category
   * @param value - Dropdown option to select
   */
  @step
  async filterBy(
    filterType: "Status" | "Priority" | "Category",
    value: string,
  ): Promise<void> {
    // Open the required dropdown
    const dropdown = this.page.getByRole("combobox", {
      name: `Filter by ${filterType.toLowerCase()}`,
      exact: true,
    });

    await dropdown.click();

    // Select the requested option
    const option = this.page.getByRole("option", { name: value, exact: true });

    await expect(option).toBeVisible();
    await option.click();

    // Validate the selected dropdown value
    await expect(dropdown).toContainText(value);

    // Validate active filter chip
    if (!value.startsWith("All")) {
      const activeFilters = this.page.getByLabel("Active filters");

      await expect(activeFilters).toContainText(`${filterType}:`);

      await expect(activeFilters).toContainText(value);
    }
  }







  async clearFilter(): Promise<void> {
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
  const dependencySection = this.page.locator("section")
  .filter({has: this.page.getByRole("heading", {name: "Dependencies",exact: true})});

  await expect(dependencySection).toBeVisible();

  // Step 2: Click Add Dependency button
  await dependencySection
    .getByRole("button", {
      name: "Add dependency",
      exact: true
    }).click();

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

    await this.page.getByRole("option", {name: companyValue, exact: true}).click();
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

    await this.page.getByRole("option", {name: departmentValue,exact: true}).click();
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

    await this.page.getByRole("option", { name: legalEntityValue,exact: true}).click();
  }
  // Assert selected Legal Entity
  await expect(dropdown).toHaveText(legalEntityValue);

}
@step
async verifyCompletedStatusDisabled(): Promise<void> {

    // Open the status dropdown
    await this.page.locator("#task-status-select").click();

    // Locate Completed option
    const completedOption = this.page.getByRole("option", {
        name:'Completed'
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
  
async cancelTask( status: string) {

     await this.page.locator("#task-status-select").click();
    await this.page
      .locator("#task-status-select-list")
      .getByRole("option", { name: status, exact: true })
      .click();

    await this.statusText(status);
}

}
 