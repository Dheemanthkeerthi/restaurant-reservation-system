import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ToastContainerComponent } from './shared/toast-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, ToastContainerComponent],
  template: `
    <nav class="navbar navbar-expand-lg navbar-dark navbar-restaurant">
      <div class="container">
        <a class="navbar-brand fw-bold" routerLink="/dashboard">🍽 Restaurant Manager</a>
        <button class="navbar-toggler" type="button" (click)="collapsed = !collapsed">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="navbar-collapse" [class.collapse]="collapsed">
          <ul class="navbar-nav ms-auto">
            <li class="nav-item" *ngFor="let l of links">
              <a class="nav-link" [routerLink]="l.path" routerLinkActive="active">{{ l.icon }} {{ l.label }}</a>
            </li>
          </ul>
        </div>
      </div>
    </nav>
    <main class="container page">
      <router-outlet></router-outlet>
    </main>
    <footer class="text-center text-muted small py-3">
      Restaurant Table Reservation &amp; Menu Management System
    </footer>
    <app-toast-container></app-toast-container>
  `
})
export class AppComponent {
  collapsed = true;
  links = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/schedule', label: 'Schedule', icon: '🗓' },
    { path: '/reservations', label: 'Reservations', icon: '📖' },
    { path: '/customers', label: 'Customers', icon: '👥' },
    { path: '/dining-tables', label: 'Tables', icon: '🪑' },
    { path: '/menu-categories', label: 'Categories', icon: '🗂' },
    { path: '/menu-items', label: 'Menu', icon: '🍴' }
  ];
}
