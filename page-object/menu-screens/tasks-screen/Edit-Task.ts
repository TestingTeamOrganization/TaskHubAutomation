
import { step } from "helpers/Test-Steps-Decorator";
import { Page, expect } from "@playwright/test";

export class EditTask {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async editTaskScreen(title: string, categoryValue: string, typeValue: string,
    desValue: string, days: string) {
    //heading assert 
    await expect(this.page.getByRole('heading', { name: 'Edit Task' })).toBeVisible();
    //title 
    await expect(this.page.locator("#title")).toHaveValue(title);
    //category
    await this.category(categoryValue);
    //type
    await this.type(typeValue);
    //description
    await this.description(desValue);
    //estimated
    await this.estimatedEffortDays(days);
    //save changes 
    await this.saveChages();

  }

  async basicInformation(categoryValue: string, typeValue: string, desValue: string,
    tagValue: string
  ): Promise<void> {
    //category
    await this.category(categoryValue);
    //type
    await this.type(typeValue);
    //description
    await this.description(desValue);
    //tag
    await this.tags(tagValue);
  }

  async assignment(assignmentType: string, assignToValue: string): Promise<void> {
    //assignmentType
    await this.selectAssignmentType(assignmentType)
    //assignTo 
    await this.assignTo(assignToValue);


  }



  async planningTab() {
    //planning 
    await this.page.getByText('Planning', { exact: true }).click();

  }

  /**
 * Select a category from the dropdown.
 * @param categoryValue - General, Follow-up, Compliance, or Administrative
 */
  async category(categoryValue: string): Promise<void> {
    await this.page.locator('#category_id').click();
    await this.page.getByRole('option', { name: categoryValue }).click();
  }

  /**
* Select a Type from the dropdown.
* @param typeValue - Followups
*/

  async type(typeValue: string): Promise<void> {
    await this.page.locator('#type_id').click();
    await this.page.getByRole('option', { name: typeValue }).click();

  }

  async description(desValue: string): Promise<void> {
    await this.page.locator('#description').fill(desValue)
  }

  async tags(tagValue: string): Promise<void> {
    // Locate the test tag
    const testTag = this.page.getByRole("button", { name: `${tagValue}`, exact: true });
    // Verify tag is initially unselected
    await expect(testTag).toHaveAttribute("aria-pressed", "false");
    // Click the tag
    await testTag.click();
    // Verify tag is selected
    await expect(testTag).toHaveAttribute("aria-pressed", "true");
  }

  async estimatedEffortDays(days: string): Promise<void> {
    await this.page.locator('#estimated_effort_days').fill(days)
  }

  async saveChages(): Promise<void> {
    await this.page.getByRole("button", { name: 'Save Changes' }).click()

  }



  async selectAssignmentType(assignmentType: string): Promise<void> {
    const dropdown = this.page.locator("#assignment_type_select");

    // Get currently selected value
    const currentValue = (await dropdown.innerText()).trim();

    // If already selected, only assert
    if (currentValue.toLowerCase() === assignmentType.trim().toLowerCase()) {
      await expect(dropdown).toHaveText(assignmentType);
      console.log(`${assignmentType} is already selected`);
      return;
    }

    // Otherwise open dropdown
    await dropdown.click();

    // Select required option
    const option = this.page.locator("#assignment_type_select-list").getByRole("option", { name: assignmentType, exact: true, });

    await option.click();

    // Assert selected value
    await expect(dropdown).toHaveText(assignmentType);

    console.log(`${assignmentType} selected successfully`);

  }

  /**
   * Select Company from dropdown
   */
  @step
  async company(companyValue: string): Promise<void> {

    const dropdown = this.page.locator("#quick-company");

    // Check currently selected company
    if ((await dropdown.innerText()).trim() !== companyValue) {

      await dropdown.click();

      await this.page
        .getByRole("option", {
          name: companyValue,
          exact: true
        })
        .click();
    }

    // Assert selected company
    await expect(dropdown).toHaveText(companyValue);

  }


  /**
   * Select Legal Entity from dropdown
   */
  @step
  async legalEntity(legalEntityValue: string): Promise<void> {

    const dropdown = this.page.locator("#quick-legal-entity");

    if ((await dropdown.innerText()).trim() !== legalEntityValue) {

      await dropdown.click();

      await this.page
        .getByRole("option", {
          name: legalEntityValue,
          exact: true
        })
        .click();
    }

    // Assert selected Legal Entity
    await expect(dropdown).toHaveText(legalEntityValue);

  }


  /**
   * Select Department from dropdown
   */
  @step
  async department(departmentValue: string): Promise<void> {

    const dropdown = this.page.locator("#quick-department");

    if ((await dropdown.innerText()).trim() !== departmentValue) {

      await dropdown.click();

      await this.page
        .getByRole("option", {
          name: departmentValue,
          exact: true
        })
        .click();
    }

    // Assert selected Department
    await expect(dropdown).toHaveText(departmentValue);

    // // Department selected - Assign To should be enabled
    // const changeButton = this.page
    //   .getByRole("button", {
    //     name: "Change",
    //     exact: true
    //   });

    //await expect(changeButton).toBeEnabled();

  }



  async assignTo(assignee: string): Promise<void> {
    const changeButton = this.page.getByRole("button", { name: "Change", exact: true });

    // Step 1: Click Change if visible
    if (await changeButton.isVisible()) {
      await changeButton.click();
    }
    else {
      console.log("Button is invisible");
    }

    // Step 2: Fill assignee
    const assigneeInput = this.page.locator("#quick-assignee");
    await assigneeInput.fill(assignee);
    console.log("3. Assignee entered:", assignee);
    // Step 3: Find option containing exact assignee text
    const assigneeOption = this.page.getByRole("listbox").getByRole("option").filter({ hasText: assignee });
    // Step 4: Click matching option
    await expect(assigneeOption).toBeVisible();
    console.log("4. Assignee option found");
    await assigneeOption.click();
    console.log("5. Assignee selected successfully");
    console.log(`Assignee "${assignee}" selected successfully`);
  }






}