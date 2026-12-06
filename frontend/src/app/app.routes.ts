import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard.component';
import { MenuCategoriesComponent } from './pages/menu-categories.component';
import { MenuItemsComponent } from './pages/menu-items.component';
import { DiningTablesComponent } from './pages/dining-tables.component';
import { CustomersComponent } from './pages/customers.component';
import { ReservationsComponent } from './pages/reservations.component';
import { ScheduleComponent } from './pages/schedule.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'menu-categories', component: MenuCategoriesComponent },
  { path: 'menu-items', component: MenuItemsComponent },
  { path: 'dining-tables', component: DiningTablesComponent },
  { path: 'customers', component: CustomersComponent },
  { path: 'schedule', component: ScheduleComponent },
  { path: 'reservations', component: ReservationsComponent },
  { path: '**', redirectTo: 'dashboard' }
];
