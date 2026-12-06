import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span class="badge" [class]="css">{{ label }}</span>`
})
export class StatusBadgeComponent {
  @Input() value: string | boolean | null | undefined;

  private get key(): string {
    if (typeof this.value === 'boolean') {
      return this.value ? 'ACTIVE' : 'INACTIVE';
    }
    return (this.value ?? '').toString();
  }

  get label(): string {
    return this.key.replace(/_/g, ' ');
  }

  get css(): string {
    switch (this.key) {
      case 'ACTIVE':
      case 'AVAILABLE':
      case 'CHECKED_IN':
      case 'FREE':
        return 'badge bg-success';
      case 'BOOKED':
        return 'badge bg-primary';
      case 'RESERVED':
      case 'MAINTENANCE':
        return 'badge bg-warning text-dark';
      case 'CANCELLED':
      case 'UNAVAILABLE':
      case 'OCCUPIED':
        return 'badge bg-danger';
      case 'COMPLETED':
        return 'badge bg-dark';
      default:
        return 'badge bg-secondary';
    }
  }
}
