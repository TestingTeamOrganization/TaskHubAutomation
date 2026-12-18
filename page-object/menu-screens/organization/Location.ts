import { step } from "helpers/Test-Steps-Decorator";
import { expect, Locator, Page } from "@playwright/test";

export class Location {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  @step
  async searchLocation(code: string): Promise<void> {
    const search = this.page.getByRole("searchbox", {
      name: "Search locations",
    });

    if ((await search.inputValue()) !== "") {
      await this.waitForSearchResponse("", () => search.fill(""));
    }

    await this.waitForSearchResponse(code, () => search.fill(code));
  }

  getLocationRow(code: string): Locator {
    return this.page.locator("tbody tr").filter({
      has: this.page.locator("td").first().getByText(code, { exact: true }),
    });
  }

  @step
  async clickAddLocation(): Promise<void> {
    await this.page
      .getByRole("button", { name: "+ New Location", exact: true })
      .click();
    await expect(this.page.getByRole("dialog")).toBeVisible();
  }

  @step
  async fillLocationForm(data: {
    legalEntity: string;
    status: string;
    locationCode: string;
    locationName: string;
    address: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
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
      .getByRole("textbox", { name: "Location Code", exact: true })
      .fill(data.locationCode);
    await dialog
      .getByRole("textbox", { name: "Location Name", exact: true })
      .fill(data.locationName);
    await dialog
      .getByRole("textbox", { name: "Address", exact: true })
      .fill(data.address);
    await dialog
      .getByRole("textbox", { name: "City", exact: true })
      .fill(data.city);
    await dialog
      .getByRole("textbox", { name: "State", exact: true })
      .fill(data.state);
    await dialog
      .getByRole("textbox", { name: "Country", exact: true })
      .fill(data.country);
    await dialog
      .getByRole("textbox", { name: "Postal Code", exact: true })
      .fill(data.postalCode);
  }

  @step
  async submitLocation(validationMessage: string): Promise<boolean> {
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
      dialog.getByRole("textbox", { name: "Location Code", exact: true }),
    ).not.toHaveValue("");
    return true;
  }

  @step
  async cancelLocationForm(): Promise<void> {
    const dialog = this.page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toBeHidden();
  }

  @step
  async verifyLocationDetails(data: {
    locationCode: string;
    locationName: string;
    legalEntity: string;
    city: string;
    country: string;
    status: string;
  }): Promise<void> {
    const row = this.getLocationRow(data.locationCode);

    await expect(row).toHaveCount(1);
    await expect(row.locator("td").nth(0)).toHaveText(data.locationCode);
    await expect(row.locator("td").nth(1)).toHaveText(data.locationName);
    await expect(row.locator("td").nth(2)).toHaveText(data.legalEntity);
    await expect(row.locator("td").nth(3)).toHaveText(data.city);
    await expect(row.locator("td").nth(4)).toHaveText(data.country);
    await expect(row.locator("td").nth(5)).toHaveText(data.status.toUpperCase());
  }

  @step
  async deleteLocation(code: string): Promise<void> {
    const row = this.getLocationRow(code);
    await expect(row).toHaveCount(1);
    await row.getByRole("button", { name: "Delete", exact: true }).click();

    const dialog = this.page.getByRole("dialog");
    await expect(dialog).toBeVisible();
  }

  @step
  async confirmDeleteLocation(code: string, deleteMessage: string): Promise<void> {
    const dialog = this.page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(
      this.page.getByText(deleteMessage, { exact: true }).last(),
    ).toBeVisible();
    await expect(this.getLocationRow(code)).toHaveCount(0);
  }

  @step
  async verifyLocationNotFound(code: string): Promise<void> {
    await expect(this.getLocationRow(code)).toHaveCount(0);
  }

  private async waitForSearchResponse(
    search: string,
    action: () => Promise<void>,
  ): Promise<void> {
    const responsePromise = this.page.waitForResponse(
      (response) =>
        response.request().method() === "GET" &&
        response.url().includes("/api/v1/organization/locations") &&
        (new URL(response.url()).searchParams.get("search") ?? "") === search,
    );

    await action();
    await responsePromise;
  }
}
