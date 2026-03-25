import { Routes } from '@angular/router';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';
import { Dashboard } from './tasks/dashboard/dashboard';
import { authGuard } from './guards/auth-guard';
import { roleGuard } from './guards/roleGuard';
import{TaskDetailComponent} from './tasks/task-detail/task-detail'
import { TeamsPage } from './teams/teams.page';
import { AdminPage } from './admin/admin.page';

export const routes: Routes = [
  { path: '', component: Login },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },

 // Task 1 routes:
  { path: 'teams', component: TeamsPage, canActivate: [authGuard, roleGuard], data: { roles: ['ADMIN','MANAGER'] } },
  { path: 'admin', component: AdminPage, canActivate: [authGuard, roleGuard], data: { roles: ['ADMIN'] } },
  
{ path: 'tasks/:id', component: TaskDetailComponent, canActivate: [authGuard] },


{ path: 'settings', loadComponent: () => import('./settings/settings.page').then(m => m.SettingsPage) },
  // optional: fallback
  { path: '**', redirectTo: 'dashboard' }

];
