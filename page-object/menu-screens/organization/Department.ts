import { step } from "helpers/Test-Steps-Decorator";
import { expect, Locator, Page } from "@playwright/test";

export class Department {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  @step
  async searchDepartment(code: string): Promise<void> {
    const search = this.page.getByRole("searchbox", {
      name: "Search departments",
    });

    if ((await search.inputValue()) === code) {
      return;
    }

    await search.fill("");
    await search.fill(code);
  }

  getDepartmentRow(code: string): Locator {
    return this.page.locator("tbody tr").filter({
      has: this.page.locator("td").first().getByText(code, { exact: true }),
    });
  }

  @step
  async clickAddDepartment(): Promise<void> {
    await this.page
      .getByRole("button", { name: "+ New Department", exact: true })
      .click();
    await expect(this.page.getByRole("dialog")).toBeVisible();
  }

  @step
  async fillDepartmentForm(data: {
    legalEntity: string;
    status: string;
    code: string;
    name: string;
    parentDepartment: string;
  }): Promise<void> {
    const dialog = this.page.getByRole("dialog");

    await dialog
      .getByRole("combobox", { name: "Legal Entity", exact: true })
      .click();
    await this.page
      .getByRole("option", { name: data.legalEntity, exact: true })
      .click();
    await dialog
      .getByRole("combobox", { name: "Status", exact: true })
      .click();
    await this.page
      .getByRole("option", { name: data.status, exact: true })
      .click();
    await dialog
      .getByRole("textbox", { name: "Code", exact: true })
      .fill(data.code);
    await dialog
      .getByRole("textbox", { name: "Name", exact: true })
      .fill(data.name);
    await dialog
      .getByRole("combobox", { name: "Parent Department", exact: true })
      .click();
    await this.page
      .getByRole("option", { name: data.parentDepartment, exact: true })
      .click();
  }

  @step
  async submitDepartment(validationMessage: string): Promise<boolean> {
    const dialog = this.page.getByRole("dialog");
    const duplicateCodeAlert = dialog.getByRole("alert");

    await dialog.getByRole("button", { name: "Save", exact: true }).click();

    const result = await Promise.race([
      duplicateCodeAlert
        .waitFor({ state: "visible" })
        .then(() => "duplicate" as const),
      dialog.waitFor({ state: "hidden" }).then(() => "created" as const),
    ]);

    if (result === "created") {
      return false;
    }

    await expect(duplicateCodeAlert).toHaveText(validationMessage);
    await expect(
      dialog.getByRole("textbox", { name: "Code", exact: true }),
    ).not.toHaveValue("");
    return true;
  }

  @step
  async cancelDepartmentForm(): Promise<void> {
    const dialog = this.page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toBeHidden();
  }

  @step
  async verifyDepartmentDetails(data: {
    code: string;
    name: string;
    legalEntity: string;
    parentDepartment: string;
    status: string;
  }): Promise<void> {
    const row = this.getDepartmentRow(data.code);

    await expect(row).toHaveCount(1);
    await expect(row.locator("td").nth(0)).toHaveText(data.code);
    await expect(row.locator("td").nth(1)).toHaveText(data.name);
    await expect(row.locator("td").nth(2)).toHaveText(data.legalEntity);
    await expect(row.locator("td").nth(3)).toHaveText(data.parentDepartment);
    await expect(row.locator("td").nth(4)).toHaveText(data.status.toUpperCase());
  }

  @step
  async deleteDepartment(code: string): Promise<void> {
    const row = this.getDepartmentRow(code);
    await expect(row).toHaveCount(1);
    await row.getByRole("button", { name: "Delete", exact: true }).click();

    const dialog = this.page.getByRole("dialog");
    await expect(dialog).toBeVisible();
  }

  @step
  async confirmDeleteDepartment(code: string, deleteMessage: string): Promise<void> {
    const dialog = this.page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(
      this.page.getByText(deleteMessage, { exact: true }).last(),
    ).toBeVisible();
    await expect(this.getDepartmentRow(code)).toHaveCount(0);
  }

  @step
  async verifyDepartmentNotFound(code: string): Promise<void> {
    await expect(this.getDepartmentRow(code)).toHaveCount(0);
  }

}
