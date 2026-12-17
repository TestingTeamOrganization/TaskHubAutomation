import { step } from "helpers/Test-Steps-Decorator";
import { expect, Locator, Page } from "@playwright/test";

export class LegalEntity {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  @step
  async searchLegalEntity(code: string): Promise<void> {
    const search = this.page.getByRole("searchbox", {
      name: "Search legal entities",
    });

    if ((await search.inputValue()) !== "") {
      await this.waitForSearchResponse("", () => search.fill(""));
    }

    await this.waitForSearchResponse(code, () => search.fill(code));
  }

  @step
  async isLegalEntityExists(code: string): Promise<boolean> {
    const row = this.getLegalEntityRow(code);
    const noResults = this.page.getByText(
      "No legal entities match your search",
      { exact: true },
    );

    await expect
      .poll(async () =>
        (await row.count()) > 0 || (await noResults.isVisible()),
      )
      .toBe(true);

    const count = await row.count();
    if (count > 1) {
      throw new Error(`Expected at most one Legal Entity with code ${code}, found ${count}`);
    }

    return count === 1;
  }

  getLegalEntityRow(code: string): Locator {
    return this.page.locator("tbody tr").filter({
      has: this.page.locator("td").first().getByText(code, { exact: true }),
    });
  }

  @step
  async clickAddLegalEntity(): Promise<void> {
    await this.page
      .getByRole("button", { name: "+ New Legal Entity", exact: true })
      .click();
    await expect(this.page.getByRole("dialog")).toBeVisible();
  }

  @step
  async fillLegalEntityForm(data: {
    name: string;
    code: string;
    status: string;
    email: string;
    phone: string;
  }): Promise<void> {
    const dialog = this.page.getByRole("dialog");

    await dialog.getByRole("textbox", { name: "Code", exact: true }).fill(data.code);
    await dialog.getByRole("textbox", { name: "Name", exact: true }).fill(data.name);
    await dialog.getByRole("combobox", { name: "Status", exact: true }).click();
    await this.page
      .getByRole("option", { name: data.status, exact: true })
      .click();
    await dialog.getByRole("textbox", { name: "Email", exact: true }).fill(data.email);
    await dialog.getByRole("textbox", { name: "Phone", exact: true }).fill(data.phone);
  }

  @step
  async submitLegalEntity(validationMessage: string): Promise<boolean> {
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
    await expect(dialog.getByRole("textbox", { name: "Code", exact: true })).not.toHaveValue("");
    await expect(dialog).toBeVisible();
    return true;
  }

  @step
  async cancelLegalEntityForm(): Promise<void> {
    const dialog = this.page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toBeHidden();
  }

  @step
  async verifyLegalEntityDetails(data: {
    name: string;
    code: string;
    status: string;
    email: string;
    phone: string;
  }): Promise<void> {
    const row = this.getLegalEntityRow(data.code);

    await expect(row).toHaveCount(1);
    await expect(row.locator("td").nth(0)).toHaveText(data.code);
    await expect(row.locator("td").nth(1)).toHaveText(data.name);
    await expect(row.locator("td").nth(2)).toHaveText(data.email);
    await expect(row.locator("td").nth(3)).toHaveText(data.phone);
    await expect(row.locator("td").nth(4)).toHaveText(data.status.toUpperCase());
  }

  @step
  async deleteLegalEntity(code: string): Promise<void> {
    const row = this.getLegalEntityRow(code);
    await expect(row).toHaveCount(1);
    await row.getByRole("button", { name: "Delete", exact: true }).click();

    const dialog = this.page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Delete legal entity");
    await expect(dialog.getByRole("button", { name: "Delete", exact: true })).toBeVisible();
  }

  @step
  async confirmDeleteLegalEntity(
    code: string,
    deleteMessage: string,
  ): Promise<void> {
    const dialog = this.page.getByRole("dialog");

    await dialog.getByRole("button", { name: "Delete", exact: true }).click();

    await expect(dialog).toBeHidden();
    await expect(
      this.page
        .getByText(deleteMessage, { exact: true })
        .last(),
    ).toBeVisible();
    await expect(this.getLegalEntityRow(code)).toHaveCount(0);
  }

  @step
  async verifyLegalEntityNotFound(code: string): Promise<void> {
    await expect(this.getLegalEntityRow(code)).toHaveCount(0);
    await expect(
      this.page.getByText("No legal entities match your search", {
        exact: true,
      }),
    ).toBeVisible();
  }

  private async waitForSearchResponse(
    search: string,
    action: () => Promise<void>,
  ): Promise<void> {
    const responsePromise = this.page.waitForResponse(
      (response) =>
        response.request().method() === "GET" &&
        response.url().includes("/api/v1/organization/legal-entities") &&
        (new URL(response.url()).searchParams.get("search") ?? "") === search,
    );

    await action();
    await responsePromise;
  }
}
