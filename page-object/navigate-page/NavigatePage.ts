import { Page, expect } from "@playwright/test";
import { step } from "../../helpers/Test-Steps-Decorator";

export class NavigatePages {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  @step
  async tasks(): Promise<void> {
    await this.page.locator('[data-tour="tasks-menu"]').click();
  }
  @step
  async MyWork(): Promise<void> {
    await this.page.locator('a[data-tour="my-work-menu"]').click();
  }

  @step
  async reports(): Promise<void> {
    const reportsButton = this.page.locator('button[data-tour="reports-menu"]');
    // Expand only when collapsed
    if (await reportsButton.getAttribute("aria-expanded") !== "true") {
      await reportsButton.click();
    }
    // Verify Reports menu is expanded
    await expect(reportsButton).toHaveAttribute("aria-expanded", "true");
  }

  @step
  async taskReports(): Promise<void> {
    // Expand Reports menu
    await this.reports();
    // Select Task Reports
    const taskReportsLink = this.page.getByRole("link", { name: "Task Reports", exact: true });
    await expect(taskReportsLink).toBeVisible();
    await taskReportsLink.click();

  }

  @step
  async notification(taskID: string): Promise<void> {
    // Open notifications
    await this.page.getByRole("button", { name: "Notifications" }).click();
    const notificationList = this.page.locator(".max-h-popover");
    const taskNotifications = notificationList
      .getByRole("button")
      .filter({ hasText: taskID });

    console.log("Task ID:", taskID);
    console.log(
      "Notification buttons:",
      await notificationList.getByRole("button").count(),
    );
    console.log("Matching notifications:", await taskNotifications.count());
    console.log(
      "Notification list text:",
      await this.page.locator(".max-h-popover").innerText(),
    );
    await taskNotifications.first().click();
  }

  /** Open the header bell, find the notification by task ID and message, and click it */
  @step
  async openNotification(taskID: string, message: string): Promise<void> {
    await this.page.getByRole("button", { name: "Notifications", exact: true }).click();

    const notification = this.page
      .getByRole("button")
      .filter({ hasText: taskID })
      .filter({ hasText: message })
      .first();

    await expect(notification).toBeVisible();   // asserts both task ID and message
    await notification.click();
  }

  @step
  async myWork(): Promise<void> {
    await this.page.locator('[data-tour="my-work-menu"]').click();
    await expect(this.page.getByRole("heading", { name: "My Work", exact: true })).toBeVisible();
  }

  @step
  async legalEntities(): Promise<void> {
    const organizationButton = this.page.getByRole("button", {
      name: "Organization",
      exact: true,
    });

    if ((await organizationButton.getAttribute("aria-expanded")) !== "true") {
      await organizationButton.click();
    }

    await expect(organizationButton).toHaveAttribute("aria-expanded", "true");
    await this.page
      .getByRole("link", { name: "Legal Entities", exact: true })
      .click();
    await expect(
      this.page.getByRole("heading", { name: "Legal Entities", exact: true }),
    ).toBeVisible();
  }

  @step
  async locations(): Promise<void> {
    const organizationButton = this.page.getByRole("button", {
      name: "Organization",
      exact: true,
    });

    if ((await organizationButton.getAttribute("aria-expanded")) !== "true") {
      await organizationButton.click();
    }

    await expect(organizationButton).toHaveAttribute("aria-expanded", "true");
    await this.page
      .getByRole("link", { name: "Locations", exact: true })
      .click();
    await expect(
      this.page.getByRole("heading", { name: "Locations", exact: true }),
    ).toBeVisible();
  }

  @step
  async departments(): Promise<void> {
    const organizationButton = this.page.getByRole("button", {
      name: "Organization",
      exact: true,
    });

    if ((await organizationButton.getAttribute("aria-expanded")) !== "true") {
      await organizationButton.click();
    }

    await expect(organizationButton).toHaveAttribute("aria-expanded", "true");
    await this.page
      .getByRole("link", { name: "Departments", exact: true })
      .click();
    await expect(
      this.page.getByRole("heading", { name: "Departments", exact: true }),
    ).toBeVisible();
  }

  @step
  async designations(): Promise<void> {
    const organizationButton = this.page.getByRole("button", {
      name: "Organization",
      exact: true,
    });

    if ((await organizationButton.getAttribute("aria-expanded")) !== "true") {
      await organizationButton.click();
    }

    await expect(organizationButton).toHaveAttribute("aria-expanded", "true");
    await this.page
      .getByRole("link", { name: "Designations", exact: true })
      .click();
    await expect(
      this.page.getByRole("heading", { name: "Designations", exact: true }),
    ).toBeVisible();
  }
}
