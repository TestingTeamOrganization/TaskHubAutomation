import type { Page } from "@playwright/test";
import { PageManagers } from "page-manager/Page-Managers";
import credentials from "tests/fixture/test-data-management/credentials";
import legalEntityData from "tests/fixture/test-data-management/organization/LegalEntity.json";

export class LegalEntityTc {
  private readonly pm: PageManagers;

  constructor(page: Page) {
    this.pm = new PageManagers(page);
  }

  async createDeleteLegalEntity(): Promise<void> {
    await this.loginAndNavigateToLegalEntities();

    if (await this.attemptInitialLegalEntityCreation()) {
      await this.deleteExistingLegalEntity();
      await this.createLegalEntity();
    }

    await this.verifyCreatedLegalEntity();
    await this.verifyCreatedLegalEntityInCreateTaskDropdown();
    await this.logout();
  }

  async loginAndNavigateToLegalEntities(): Promise<void> {
    const admin = credentials.super_admin_credentials;

    await this.pm.login.loginPage(
      admin.company,
      admin.userName,
      admin.password,
      false,
      false,
    );
    await this.pm.navigate.legalEntities();
  }

  async attemptInitialLegalEntityCreation(): Promise<boolean> {
    const { legalEntity, expected } = legalEntityData;
    await this.pm.legalEntity.clickAddLegalEntity();
    await this.pm.legalEntity.fillLegalEntityForm(legalEntity);
    const duplicateFound = await this.pm.legalEntity.submitLegalEntity(
      expected.duplicateCodeValidation,
    );

    if (duplicateFound) {
      await this.pm.legalEntity.cancelLegalEntityForm();
    }

    return duplicateFound;
  }

  async deleteExistingLegalEntity(): Promise<void> {
    const { legalEntity, expected } = legalEntityData;
    await this.pm.legalEntity.searchLegalEntity(legalEntity.code);
    await this.pm.legalEntity.deleteLegalEntity(legalEntity.code);
    await this.pm.legalEntity.confirmDeleteLegalEntity(
      legalEntity.code,
      expected.deleteMessage,
    );
    await this.pm.legalEntity.searchLegalEntity(legalEntity.code);
    await this.pm.legalEntity.verifyLegalEntityNotFound(legalEntity.code);
  }

  async createLegalEntity(): Promise<void> {
    const { legalEntity, expected } = legalEntityData;
    await this.pm.legalEntity.clickAddLegalEntity();
    await this.pm.legalEntity.fillLegalEntityForm(legalEntity);
    const duplicateFound = await this.pm.legalEntity.submitLegalEntity(
      expected.duplicateCodeValidation,
    );

    if (duplicateFound) {
      throw new Error(
        `Legal Entity ${legalEntity.code} was still duplicated after removing the existing record`,
      );
    }
  }

  async verifyCreatedLegalEntity(): Promise<void> {
    const { legalEntity } = legalEntityData;
    await this.pm.legalEntity.searchLegalEntity(legalEntity.code);
    await this.pm.legalEntity.verifyLegalEntityDetails(legalEntity);
  }

  async verifyCreatedLegalEntityInCreateTaskDropdown(): Promise<void> {
    const { legalEntity } = legalEntityData;
    await this.pm.task.verifyLegalEntityInCreateTaskDropdown(legalEntity.name);
  }

  async logout(): Promise<void> {
    await this.pm.login.logout();
  }

}
