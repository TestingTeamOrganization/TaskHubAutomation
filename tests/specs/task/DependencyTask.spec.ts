import { test } from '@playwright/test';
import { appUrls } from 'playwright.config';
import { DependencyTaskTc } from 'testcases/task-tc/DependencyTask-Tc';

test.beforeEach(async ({ page }) => {
    await page.goto(appUrls.testing.loginUrl);
});

test.describe("Dependency task  - junior and Lead @regression",()=>{
    test(`create dependency task to junior with lead login and logout 
    and login with junior and create another task and add dependency 
    to that task and complete the task`,
    async ({ page }) => {
        const dependency = new DependencyTaskTc(page);
        await dependency.dependencyTaskFlow();
    }
);
});