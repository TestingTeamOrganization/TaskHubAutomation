import { Page } from "@playwright/test";
import { LoginPage } from "page-object/menu-screens/login";
import { Tasks } from "../page-object/menu-screens/tasks-screen/Tasks.page"; 
import { NavigatePages } from "page-object/navigate-page/NavigatePage";
import { TaskReports } from "page-object/menu-screens/reports-screen/TaskReports";
// import { MyWorkPage } from "page-object/menu-screens/MyWork";
import { DatePicker } from "page-object/utils/DatePicker";


export class PageManagers {

    readonly navigate :NavigatePages;
    readonly login: LoginPage;
    readonly task : Tasks;
    // readonly myWork: MyWorkPage;
    readonly taskReports :TaskReports;

    
 

    constructor(page:Page){
        this.login =new LoginPage(page);
        this.task = new Tasks(page);
        this.navigate = new NavigatePages(page);
        this.taskReports = new TaskReports(page);
        // this.myWork = new MyWorkPage(page);

      
        
    }



}