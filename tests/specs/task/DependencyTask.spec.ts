import { test } from '@playwright/test';
import { appUrls } from 'playwright.config';
import { DependencyTaskTc } from 'testcases/task-tc/DependencyTask-Tc';

test.beforeEach(async ({ page }) => {
    await page.goto(appUrls.loginURL);
});

test(
    `create dependency task to user1 and logout and login with user1 and create
     another task and add depency to that task`,

    async ({ page }) => {
        const dependency = new DependencyTaskTc(page);

        await dependency.dependencyTaskFlow();
    }
);