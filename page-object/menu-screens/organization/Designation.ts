import { step } from "helpers/Test-Steps-Decorator";
import { expect, Locator, Page } from "@playwright/test";

export class Designation {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  @step
  async searchDesignation(code: string): Promise<void> {
    const search = this.page.getByRole("searchbox", {
      name: "Search designations",
    });

    if ((await search.inputValue()) !== "") {
      await this.waitForSearchResponse("", () => search.fill(""));
    }

    await this.waitForSearchResponse(code, () => search.fill(code));
  }

  getDesignationRow(code: string): Locator {
    return this.page.locator("tbody tr").filter({
      has: this.page.locator("td").first().getByText(code, { exact: true }),
    });
  }

  @step
  async clickAddDesignation(): Promise<void> {
    await this.page
      .getByRole("button", { name: "+ New Designation", exact: true })
      .click();
    await expect(this.page.getByRole("dialog")).toBeVisible();
  }

  @step
  async fillDesignationForm(data: {
    legalEntity: string;
    department: string;
    status: string;
    code: string;
    name: string;
  }): Promise<void> {
    const dialog = this.page.getByRole("dialog");

    await dialog
      .getByRole("combobox", { name: "Legal Entity", exact: true })
      .click();
    await this.page
      .getByRole("option", { name: data.legalEntity, exact: true })
      .click();
    await dialog
      .getByRole("combobox", { name: "Department", exact: true })
      .click();
    await this.page
      .getByRole("option", { name: data.department, exact: true })
      .click();
    await dialog
      .getByRole("textbox", { name: "Code", exact: true })
      .fill(data.code);
    await dialog
      .getByRole("textbox", { name: "Name", exact: true })
      .fill(data.name);
    await dialog
      .getByRole("combobox", { name: "Status", exact: true })
      .click();
    await this.page
      .getByRole("option", { name: data.status, exact: true })
      .click();
  }

  @step
  async submitDesignation(validationMessage: string): Promise<boolean> {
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
  async cancelDesignationForm(): Promise<void> {
    const dialog = this.page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toBeHidden();
  }

  @step
  async verifyDesignationDetails(data: {
    code: string;
    name: string;
    legalEntity: string;
    department: string;
    status: string;
  }): Promise<void> {
    const row = this.getDesignationRow(data.code);

    await expect(row).toHaveCount(1);
    await expect(row.locator("td").nth(0)).toHaveText(data.code);
    await expect(row.locator("td").nth(1)).toHaveText(data.name);
    await expect(row.locator("td").nth(2)).toHaveText(data.legalEntity);
    await expect(row.locator("td").nth(3)).toHaveText(data.department);
    await expect(row.locator("td").nth(5)).toHaveText(data.status.toUpperCase());
  }

  @step
  async deleteDesignation(code: string): Promise<void> {
    const row = this.getDesignationRow(code);
    await expect(row).toHaveCount(1);
    await row.getByRole("button", { name: "Delete", exact: true }).click();

    const dialog = this.page.getByRole("dialog");
    await expect(dialog).toBeVisible();
  }

  @step
  async confirmDeleteDesignation(code: string, deleteMessage: string): Promise<void> {
    const dialog = this.page.getByRole("dialog");
    await dialog
      .getByRole("button", { name: /^(Delete|Delete anyway)$/ })
      .click();
    await expect(dialog).toBeHidden();
    await expect(
      this.page.getByText(deleteMessage, { exact: true }).last(),
    ).toBeVisible();
    await expect(this.getDesignationRow(code)).toHaveCount(0);
  }

  @step
  async verifyDesignationNotFound(code: string): Promise<void> {
    await expect(this.getDesignationRow(code)).toHaveCount(0);
  }

  private async waitForSearchResponse(
    search: string,
    action: () => Promise<void>,
  ): Promise<void> {
    const responsePromise = this.page.waitForResponse(
      (response) =>
        response.request().method() === "GET" &&
        response.url().includes("/api/v1/organization/designations") &&
        (new URL(response.url()).searchParams.get("search") ?? "") === search,
    );

    await action();
    await responsePromise;
  }
}
