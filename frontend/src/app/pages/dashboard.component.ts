import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiError, DiningTable, Reservation } from '../models';
import { ReservationService } from '../services/reservation.service';
import { DiningTableService } from '../services/dining-table.service';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { ErrorAlertComponent } from '../shared/error-alert.component';
import { hhmm, nowStr, todayStr } from '../utils';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, StatusBadgeComponent, ErrorAlertComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h3 class="mb-0">📊 Dashboard <small class="text-muted fs-6">{{ today }}</small></h3>
      <div>
        <button class="btn btn-outline-secondary me-2" (click)="load()">Refresh</button>
        <a class="btn btn-outline-primary me-2" routerLink="/schedule">View schedule</a>
        <a class="btn btn-primary" routerLink="/reservations">Manage reservations</a>
      </div>
    </div>

    <app-error-alert [error]="error"></app-error-alert>
    <div *ngIf="loading" class="text-center my-4"><div class="spinner-border text-primary" role="status"></div><div class="text-muted small mt-2">Loading...</div></div>

    <ng-container *ngIf="!loading && !error">
      <div class="row g-3 mb-4">
        <div class="col-6 col-md-3 col-lg-2" *ngFor="let s of stats">
          <div class="card stat-card text-center h-100" [ngClass]="'stat-' + s.color">
            <div class="card-body">
              <div class="stat-icon">{{ s.icon }}</div>
              <div class="display-6">{{ s.value }}</div>
              <div class="text-muted small">{{ s.label }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-lg-5">
          <h5>Table occupancy (now {{ now }})</h5>
          <table class="table table-sm bg-white">
            <thead class="table-light"><tr><th>Table</th><th>Seats</th><th>Section</th><th>Today</th><th>State</th></tr></thead>
            <tbody>
              <tr *ngFor="let t of tables">
                <td>{{ t.tableNumber }}</td>
                <td>{{ t.seatingCapacity }}</td>
                <td>{{ t.sectionName }}</td>
                <td class="small">{{ slots(t) }}</td>
                <td><app-status-badge [value]="occupancy(t)"></app-status-badge></td>
              </tr>
              <tr *ngIf="!tables.length"><td colspan="5" class="text-muted text-center">No tables configured.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="col-lg-7">
          <h5>Today's reservations</h5>
          <table class="table table-sm bg-white">
            <thead class="table-light"><tr><th>Time</th><th>Customer</th><th>Table</th><th>Guests</th><th>Status</th></tr></thead>
            <tbody>
              <tr *ngFor="let r of reservations">
                <td>{{ hhmm(r.startTime) }} - {{ hhmm(r.endTime) }}</td>
                <td>{{ r.customer?.customerName }}</td>
                <td>{{ r.diningTable?.tableNumber }}</td>
                <td>{{ r.guestCount }}</td>
                <td><app-status-badge [value]="r.status"></app-status-badge></td>
              </tr>
              <tr *ngIf="!reservations.length"><td colspan="5" class="text-muted text-center">No reservations today.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </ng-container>
  `
})
export class DashboardComponent implements OnInit {
  reservations: Reservation[] = [];
  tables: DiningTable[] = [];
  stats: { label: string; value: number; color: string; icon: string }[] = [];
  loading = true;
  error: ApiError | null = null;
  today = todayStr();
  now = nowStr();
  hhmm = hhmm;

  constructor(private resApi: ReservationService, private tableApi: DiningTableService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.today = todayStr();
    this.now = nowStr();
    forkJoin({ r: this.resApi.getAll({ date: this.today }), t: this.tableApi.getAll() }).subscribe({
      next: ({ r, t }) => { this.reservations = r; this.tables = t; this.buildStats(); this.loading = false; },
      error: (e) => { this.error = e; this.loading = false; }
    });
  }

  private count(status: string): number {
    return this.reservations.filter((r) => r.status === status).length;
  }

  /** BOOKED reservations whose start time has passed and the guest has not arrived. */
  get lateArrivals(): number {
    return this.reservations.filter((r) => r.status === 'BOOKED' && hhmm(r.startTime) < this.now).length;
  }

  private buildStats(): void {
    this.stats = [
      { label: 'Reservations today', value: this.reservations.length, color: 'brand', icon: '📖' },
      { label: 'Booked (waiting)', value: this.count('BOOKED'), color: 'blue', icon: '⏳' },
      { label: 'Checked in', value: this.count('CHECKED_IN'), color: 'green', icon: '✅' },
      { label: 'Late arrivals', value: this.lateArrivals, color: 'orange', icon: '⏰' },
      { label: 'Cancelled', value: this.count('CANCELLED'), color: 'red', icon: '❌' },
      { label: 'Active tables', value: this.tables.filter((t) => t.tableStatus === 'ACTIVE').length, color: 'grey', icon: '🪑' }
    ];
  }

  private activeFor(t: DiningTable): Reservation[] {
    return this.reservations.filter((r) =>
      r.diningTable?.tableId === t.tableId && (r.status === 'BOOKED' || r.status === 'CHECKED_IN'));
  }

  slots(t: DiningTable): string {
    const list = this.activeFor(t);
    return list.length ? list.map((r) => `${hhmm(r.startTime)}-${hhmm(r.endTime)}`).join(', ') : '-';
  }

  occupancy(t: DiningTable): string {
    if (t.tableStatus !== 'ACTIVE') {
      return 'INACTIVE';
    }
    const list = this.activeFor(t);
    const occupied = list.some((r) =>
      r.status === 'CHECKED_IN' || (hhmm(r.startTime) <= this.now && this.now < hhmm(r.endTime)));
    if (occupied) {
      return 'OCCUPIED';
    }
    return list.some((r) => hhmm(r.startTime) > this.now) ? 'RESERVED' : 'FREE';
  }
}
