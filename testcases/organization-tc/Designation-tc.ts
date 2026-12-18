import type { Page } from "@playwright/test";
import { PageManagers } from "page-manager/Page-Managers";
import credentials from "tests/fixture/test-data-management/credentials";
import designationData from "tests/fixture/test-data-management/organization/Designation.json";

export class DesignationTc {
  private readonly pm: PageManagers;

  constructor(page: Page) {
    this.pm = new PageManagers(page);
  }

  async createDeleteDesignation(): Promise<void> {
    await this.loginAndNavigateToDesignations();

    if (await this.attemptInitialDesignationCreation()) {
      await this.deleteExistingDesignation();
      await this.createDesignation();
    }

    await this.verifyCreatedDesignation();
    await this.logout();
  }

  async loginAndNavigateToDesignations(): Promise<void> {
    const admin = credentials.super_admin_credentials;

    await this.pm.login.loginPage(
      admin.company,
      admin.userName,
      admin.password,
      false,
      false,
    );
    await this.pm.navigate.designations();
  }

  async attemptInitialDesignationCreation(): Promise<boolean> {
    const { designation, expected } = designationData;
    await this.pm.designation.clickAddDesignation();
    await this.pm.designation.fillDesignationForm(designation);
    const duplicateFound = await this.pm.designation.submitDesignation(
      expected.duplicateCodeValidation,
    );

    if (duplicateFound) {
      await this.pm.designation.cancelDesignationForm();
    }

    return duplicateFound;
  }

  async deleteExistingDesignation(): Promise<void> {
    const { designation, expected } = designationData;
    await this.pm.designation.searchDesignation(designation.code);
    await this.pm.designation.deleteDesignation(designation.code);
    await this.pm.designation.confirmDeleteDesignation(
      designation.code,
      expected.deleteMessage,
    );
    await this.pm.designation.searchDesignation(designation.code);
    await this.pm.designation.verifyDesignationNotFound(designation.code);
  }

  async createDesignation(): Promise<void> {
    const { designation, expected } = designationData;
    await this.pm.designation.clickAddDesignation();
    await this.pm.designation.fillDesignationForm(designation);
    const duplicateFound = await this.pm.designation.submitDesignation(
      expected.duplicateCodeValidation,
    );

    if (duplicateFound) {
      throw new Error(
        `Designation ${designation.code} was still duplicated after removing the existing record`,
      );
    }
  }

  async verifyCreatedDesignation(): Promise<void> {
    const { designation } = designationData;
    await this.pm.designation.searchDesignation(designation.code);
    await this.pm.designation.verifyDesignationDetails(designation);
  }

  async logout(): Promise<void> {
    await this.pm.login.logout();
  }
}
