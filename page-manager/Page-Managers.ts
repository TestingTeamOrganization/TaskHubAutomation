import { Page } from "@playwright/test";
import { LoginPage } from "page-object/menu-screens/login";
import { Tasks } from "../page-object/menu-screens/tasks-screen/Tasks.page"; 
import { NavigatePages } from "page-object/navigate-page/NavigatePage";
import { TaskReports } from "page-object/menu-screens/reports-screen/TaskReports";
import { MyWorkPage } from "page-object/menu-screens/MyWork";
import { DatePicker } from "page-object/utils/DatePicker";
import { LegalEntity } from "page-object/menu-screens/organization/LegalEntity";
import { Location } from "page-object/menu-screens/organization/Location";
import { Department } from "page-object/menu-screens/organization/Department";
import { Designation } from "page-object/menu-screens/organization/Designation";


export class PageManagers {

    readonly navigate :NavigatePages;
    readonly login: LoginPage;
    readonly task : Tasks;
    readonly myWork: MyWorkPage;
    readonly taskReports :TaskReports;
    readonly legalEntity: LegalEntity;
    readonly location: Location;
    readonly department: Department;
    readonly designation: Designation;

    
 

    constructor(page:Page){
        this.login =new LoginPage(page);
        this.task = new Tasks(page);
        this.navigate = new NavigatePages(page);
        this.taskReports = new TaskReports(page);
        this.myWork = new MyWorkPage(page);
        this.legalEntity = new LegalEntity(page);
        this.location = new Location(page);
        this.department = new Department(page);
        this.designation = new Designation(page);

    
    }


}