import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-stack">
      <div *ngFor="let t of service.toasts" class="app-toast" [ngClass]="'toast-' + t.type">
        <span class="toast-icon">{{ t.type === 'success' ? '✔' : '⚠' }}</span>
        <span class="flex-grow-1">{{ t.message }}</span>
        <button type="button" class="btn-close btn-close-white btn-sm" (click)="service.dismiss(t.id)"></button>
      </div>
    </div>
  `
})
export class ToastContainerComponent {
  constructor(public service: ToastService) {}
}
