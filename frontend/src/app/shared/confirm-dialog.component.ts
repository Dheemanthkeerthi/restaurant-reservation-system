import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <ng-container *ngIf="visible">
      <div class="modal fade show d-block" tabindex="-1" role="dialog">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">{{ title }}</h5>
              <button type="button" class="btn-close" (click)="cancelled.emit()"></button>
            </div>
            <div class="modal-body">{{ message }}</div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="cancelled.emit()">No</button>
              <button type="button" class="btn btn-danger" (click)="confirmed.emit()">{{ confirmText }}</button>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show"></div>
    </ng-container>
  `
})
export class ConfirmDialogComponent {
  @Input() visible = false;
  @Input() title = 'Please confirm';
  @Input() message = '';
  @Input() confirmText = 'Yes';
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
}
