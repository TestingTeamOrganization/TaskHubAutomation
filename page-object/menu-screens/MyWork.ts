// import { step } from "helpers/Test-Steps-Decorator";
// import { Page, expect } from "@playwright/test";
// import { Tasks } from "./tasks-screen/Tasks.page";
// import { DatePicker } from "page-object/utils/DatePicker";


// export class MyWorkPage {

//     readonly page: Page;
//     readonly tasks: Tasks;

//      constructor(page: Page) {
//         this.page = page;
//         this.tasks = new Tasks(page);
//     }
   
// @step
// async createTask(
//     title: string,
//     company: string | undefined,
//     legalEntity: string,
//     department: string,
//     assignee: string,
//     priority: string,
//     moreOptions: boolean = false,
//     dueDate: boolean = false,
//     categoryValue?: string,
//     typeValue?: string,
//     desValue?: string,
//     tagValue?: string,
//     assignmentType?: string,
//     assignToValue?: string,
//     date?: string,
//     hour?: string,
//     minute?: string,
//     period?: "AM" | "PM",
//     dueDateSelector?: string,
// ): Promise<void> {

//     await this.tasks.createTask(
//         title,
//         company,
//         legalEntity,
//         department,
//         assignee,
//         priority,
//         moreOptions,
//         dueDate,
//         categoryValue,
//         typeValue,
//         desValue,
//         tagValue,
//         assignmentType,
//         assignToValue,
//         date,
//         hour,
//         minute,
//         period,
//         dueDateSelector
//     );
// }
 

// @step
// async taskAssignedToMe(taskId: string): Promise<void> {
//     const taskRow = this.page
//         .getByRole("row")
//         .filter({ hasText: taskId });

//     await expect(taskRow).toBeVisible();
//     await taskRow.click();
// }

//     }
