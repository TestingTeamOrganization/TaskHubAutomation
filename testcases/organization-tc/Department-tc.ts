import type { Page } from "@playwright/test";
import { PageManagers } from "page-manager/Page-Managers";
import credentials from "tests/fixture/test-data-management/credentials";
import departmentData from "tests/fixture/test-data-management/organization/Department.json";

export class DepartmentTc {
  private readonly pm: PageManagers;

  constructor(page: Page) {
    this.pm = new PageManagers(page);
  }

  async createDeleteDepartment(): Promise<void> {
    await this.loginAndNavigateToDepartments();

    if (await this.attemptInitialDepartmentCreation()) {
      await this.deleteExistingDepartment();
      await this.createDepartment();
    }

    await this.verifyCreatedDepartment();
    await this.verifyCreatedDepartmentInCreateTaskDropdown();
    await this.logout();
  }

  async loginAndNavigateToDepartments(): Promise<void> {
    const admin = credentials.super_admin_credentials;

    await this.pm.login.loginPage(
      admin.company,
      admin.userName,
      admin.password,
      false,
      false,
    );
    await this.pm.navigate.departments();
  }

  async attemptInitialDepartmentCreation(): Promise<boolean> {
    const { department, expected } = departmentData;
    await this.pm.department.clickAddDepartment();
    await this.pm.department.fillDepartmentForm(department);
    const duplicateFound = await this.pm.department.submitDepartment(
      expected.duplicateCodeValidation,
    );

    if (duplicateFound) {
      await this.pm.department.cancelDepartmentForm();
    }

    return duplicateFound;
  }

  async deleteExistingDepartment(): Promise<void> {
    const { department, expected } = departmentData;
    await this.pm.department.searchDepartment(department.code);
    await this.pm.department.deleteDepartment(department.code);
    await this.pm.department.confirmDeleteDepartment(
      department.code,
      expected.deleteMessage,
    );
    await this.pm.department.searchDepartment(department.code);
    await this.pm.department.verifyDepartmentNotFound(department.code);
  }

  async createDepartment(): Promise<void> {
    const { department, expected } = departmentData;
    await this.pm.department.clickAddDepartment();
    await this.pm.department.fillDepartmentForm(department);
    const duplicateFound = await this.pm.department.submitDepartment(
      expected.duplicateCodeValidation,
    );

    if (duplicateFound) {
      throw new Error(
        `Department ${department.code} was still duplicated after removing the existing record`,
      );
    }
  }

  async verifyCreatedDepartment(): Promise<void> {
    const { department } = departmentData;
    await this.pm.department.searchDepartment(department.code);
    await this.pm.department.verifyDepartmentDetails(department);
  }

  async verifyCreatedDepartmentInCreateTaskDropdown(): Promise<void> {
    const { department } = departmentData;
    await this.pm.task.verifyDepartmentInCreateTaskDropdown(
      department.legalEntity,
      department.name,
    );
  }

  async logout(): Promise<void> {
    await this.pm.login.logout();
  }
}
