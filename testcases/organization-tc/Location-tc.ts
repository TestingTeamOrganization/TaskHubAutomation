import type { Page } from "@playwright/test";
import { PageManagers } from "page-manager/Page-Managers";
import credentials from "tests/fixture/test-data-management/credentials";
import locationData from "tests/fixture/test-data-management/organization/Location.json";

export class LocationTc {
  private readonly pm: PageManagers;

  constructor(page: Page) {
    this.pm = new PageManagers(page);
  }

  async createDeleteLocation(): Promise<void> {
    await this.loginAndNavigateToLocations();

    if (await this.attemptInitialLocationCreation()) {
      await this.deleteExistingLocation();
      await this.createLocation();
    }

    await this.verifyCreatedLocation();
    await this.logout();
  }

  async loginAndNavigateToLocations(): Promise<void> {
    const admin = credentials.super_admin_credentials;

    await this.pm.login.loginPage(
      admin.company,
      admin.userName,
      admin.password,
      false,
      false,
    );
    await this.pm.navigate.locations();
  }

  async attemptInitialLocationCreation(): Promise<boolean> {
    const { location, expected } = locationData;
    await this.pm.location.clickAddLocation();
    await this.pm.location.fillLocationForm(location);
    const duplicateFound = await this.pm.location.submitLocation(
      expected.duplicateCodeValidation,
    );

    if (duplicateFound) {
      await this.pm.location.cancelLocationForm();
    }

    return duplicateFound;
  }

  async deleteExistingLocation(): Promise<void> {
    const { location, expected } = locationData;
    await this.pm.location.searchLocation(location.locationCode);
    await this.pm.location.deleteLocation(location.locationCode);
    await this.pm.location.confirmDeleteLocation(
      location.locationCode,
      expected.deleteMessage,
    );
    await this.pm.location.searchLocation(location.locationCode);
    await this.pm.location.verifyLocationNotFound(location.locationCode);
  }

  async createLocation(): Promise<void> {
    const { location, expected } = locationData;
    await this.pm.location.clickAddLocation();
    await this.pm.location.fillLocationForm(location);
    const duplicateFound = await this.pm.location.submitLocation(
      expected.duplicateCodeValidation,
    );

    if (duplicateFound) {
      throw new Error(
        `Location ${location.locationCode} was still duplicated after removing the existing record`,
      );
    }
  }

  async verifyCreatedLocation(): Promise<void> {
    const { location } = locationData;
    await this.pm.location.searchLocation(location.locationCode);
    await this.pm.location.verifyLocationDetails(location);
  }

  async logout(): Promise<void> {
    await this.pm.login.logout();
  }
}
