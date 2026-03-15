import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { ProjectsComponent } from './components/projects/projects.component';
import { TasksComponent } from './components/tasks/tasks.component';
import { Courses } from './components/courses/courses';
import { CourseDetails } from './components/course-details/course-details';
import { Certificates } from './components/certificates/certificates';


import { UsersComponent } from './components/users/users.component';
import { ProjectDetailsComponent } from './components/project-details/project-details';
import { AuthGuard } from './guards/auth.guard';
import { MyCoursesComponent } from './components/my-courses/my-courses';

export const routes: Routes = [
  { path: '', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [AuthGuard] },
  { path: 'projects', component: ProjectsComponent, canActivate: [AuthGuard] },
  { path: 'projects/:id', component: ProjectDetailsComponent, canActivate: [AuthGuard] },
  { path: 'tasks', component: TasksComponent, canActivate: [AuthGuard] },
  { path: 'users', component: UsersComponent, canActivate: [AuthGuard] },
  { path: 'courses', component: Courses, canActivate: [AuthGuard] },
  { path: 'courses/:id', component: CourseDetails, canActivate: [AuthGuard] },
  { path: 'my-courses', component: MyCoursesComponent, canActivate: [AuthGuard] },
  { path: 'certificates', component: Certificates, canActivate: [AuthGuard] }

];

