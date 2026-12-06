import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiError } from '../models';

@Component({
  selector: 'app-error-alert',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="error" class="alert alert-danger" role="alert">
      <strong>{{ error.message }}</strong>
      <ul class="mb-0 mt-1" *ngIf="fieldKeys.length">
        <li *ngFor="let k of fieldKeys">{{ k }}: {{ error.fieldErrors[k] }}</li>
      </ul>
    </div>
  `
})
export class ErrorAlertComponent {
  @Input() error: ApiError | null = null;

  get fieldKeys(): string[] {
    return this.error?.fieldErrors ? Object.keys(this.error.fieldErrors) : [];
  }
}
