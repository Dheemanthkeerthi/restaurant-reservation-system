import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, forkJoin } from 'rxjs';
import { ApiError, DiningTable, Reservation } from '../models';
import { ReservationService } from '../services/reservation.service';
import { DiningTableService } from '../services/dining-table.service';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { ErrorAlertComponent } from '../shared/error-alert.component';
import { ToastService } from '../shared/toast.service';
import { addDays, hhmm, nowStr, todayStr } from '../utils';

interface Block {
  res: Reservation;
  left: number;   // percent of the timeline width
  width: number;  // percent of the timeline width
}

interface Row {
  table: DiningTable;
  blocks: Block[];
}

/** Timeline covers 10:00 - 24:00. Change these two numbers to show other opening hours. */
const START_HOUR = 10;
const END_HOUR = 24;

function toMinutes(t: string): number {
  const parts = t.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

@Component({
  selector: 'app-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StatusBadgeComponent, ConfirmDialogComponent, ErrorAlertComponent],
  styles: [`
    .schedule-scroll { overflow-x: auto; }
    .schedule { min-width: 900px; }
    .sch-row { display: flex; align-items: stretch; border-bottom: 1px solid #eee; }
    .sch-label { width: 150px; flex: 0 0 150px; padding: .4rem .5rem; font-size: .85rem; }
    .sch-track { position: relative; flex: 1; min-height: 54px;
      background-image: linear-gradient(to right, #dee2e6 1px, transparent 1px); background-repeat: repeat-x; }
    .sch-hours { display: flex; min-height: 28px; background-image: none; }
    .sch-hour { flex: 1; font-size: .75rem; color: #6c757d; border-left: 1px solid #dee2e6; padding-left: .25rem; }
    .sch-inactive { background-color: #f1f3f5; }
    .sch-block { position: absolute; top: 6px; bottom: 6px; border-radius: .4rem; padding: .2rem .4rem;
      font-size: .75rem; color: #fff; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
      cursor: pointer; box-shadow: 0 1px 4px rgba(0, 0, 0, .25); }
    .sch-block:hover { filter: brightness(1.12); }
    .b-booked { background: #0d6efd; }
    .b-checked { background: #198754; }
    .b-completed { background: #495057; }
    .b-cancelled { background: #dc3545; opacity: .45; text-decoration: line-through; }
    .sch-now { position: absolute; top: 0; bottom: 0; width: 2px; background: #dc3545; z-index: 2; }
    .legend-dot { display: inline-block; width: 12px; height: 12px; border-radius: 3px; margin-right: .3rem; vertical-align: middle; }
  `],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
      <h3 class="mb-0">🗓 Table Schedule</h3>
      <a class="btn btn-primary" routerLink="/reservations">+ Manage reservations</a>
    </div>

    <app-error-alert [error]="error"></app-error-alert>

    <div class="card mb-3">
      <div class="card-body d-flex flex-wrap align-items-center gap-2">
        <button class="btn btn-outline-secondary" (click)="shift(-1)">&laquo; Previous day</button>
        <input type="date" class="form-control w-auto" [ngModel]="date" (ngModelChange)="date = $event; load()">
        <button class="btn btn-outline-secondary" (click)="shift(1)">Next day &raquo;</button>
        <button class="btn btn-outline-primary" (click)="goToday()">Today</button>
        <div class="form-check ms-auto">
          <input class="form-check-input" type="checkbox" id="showCancelled" [ngModel]="showCancelled" (ngModelChange)="showCancelled = $event; build()">
          <label class="form-check-label" for="showCancelled">Show cancelled</label>
        </div>
      </div>
    </div>

    <div class="small text-muted mb-2">
      <span class="me-3"><span class="legend-dot b-booked"></span>Booked</span>
      <span class="me-3"><span class="legend-dot b-checked"></span>Checked in</span>
      <span class="me-3"><span class="legend-dot b-completed"></span>Completed</span>
      <span class="me-3"><span class="legend-dot b-cancelled"></span>Cancelled</span>
      <span><span class="legend-dot" style="background:#dc3545; width:3px"></span>Current time</span>
    </div>

    <div *ngIf="loading" class="text-center my-4">
      <div class="spinner-border text-primary" role="status"></div>
      <div class="text-muted small mt-2">Loading...</div>
    </div>

    <div class="card mb-3" *ngIf="!loading">
      <div class="card-body schedule-scroll">
        <div class="schedule">
          <div class="sch-row">
            <div class="sch-label fw-semibold">Table</div>
            <div class="sch-track sch-hours">
              <div class="sch-hour" *ngFor="let h of hours">{{ h }}:00</div>
            </div>
          </div>

          <div class="sch-row" *ngFor="let row of rows">
            <div class="sch-label">
              <strong>Table {{ row.table.tableNumber }}</strong>
              <div class="text-muted">{{ row.table.seatingCapacity }} seats, {{ row.table.sectionName }}</div>
              <app-status-badge *ngIf="row.table.tableStatus !== 'ACTIVE'" [value]="row.table.tableStatus"></app-status-badge>
            </div>
            <div class="sch-track" [style.background-size]="cellSize" [class.sch-inactive]="row.table.tableStatus !== 'ACTIVE'">
              <div class="sch-now" *ngIf="nowPct !== null" [style.left.%]="nowPct"></div>
              <div *ngFor="let b of row.blocks" class="sch-block" [ngClass]="blockClass(b.res)"
                   [style.left.%]="b.left" [style.width.%]="b.width" [title]="tip(b.res)" (click)="selected = b.res">
                {{ hhmm(b.res.startTime) }} {{ b.res.customer?.customerName }}
              </div>
            </div>
          </div>

          <div *ngIf="!rows.length" class="text-muted text-center py-4">No tables configured yet.</div>
        </div>
      </div>
    </div>

    <div class="card mb-3" *ngIf="selected">
      <div class="card-header d-flex justify-content-between">
        <span>Reservation {{ selected.reservationCode }}</span>
        <button class="btn-close" (click)="selected = null"></button>
      </div>
      <div class="card-body">
        <p class="mb-1"><strong>Customer:</strong> {{ selected.customer?.customerName }} ({{ selected.customer?.phone }})</p>
        <p class="mb-1"><strong>Table:</strong> {{ selected.diningTable?.tableNumber }} ({{ selected.diningTable?.seatingCapacity }} seats)</p>
        <p class="mb-1"><strong>When:</strong> {{ selected.reservationDate }}, {{ hhmm(selected.startTime) }} - {{ hhmm(selected.endTime) }}</p>
        <p class="mb-1"><strong>Guests:</strong> {{ selected.guestCount }}</p>
        <p class="mb-2"><strong>Special request:</strong> {{ selected.specialRequest || '-' }}</p>
        <p class="mb-2"><strong>Status:</strong> <app-status-badge [value]="selected.status"></app-status-badge></p>
        <button class="btn btn-sm btn-success me-1" *ngIf="selected.status === 'BOOKED'" (click)="checkIn()">Check-in</button>
        <button class="btn btn-sm btn-dark me-1" *ngIf="selected.status === 'CHECKED_IN'" (click)="complete()">Complete</button>
        <button class="btn btn-sm btn-outline-danger" *ngIf="isActive(selected)" (click)="toCancel = selected">Cancel reservation</button>
      </div>
    </div>

    <app-confirm-dialog [visible]="!!toCancel" title="Cancel reservation"
      [message]="'Cancel reservation ' + (toCancel?.reservationCode || '') + '? The table will become available for that time.'"
      confirmText="Cancel reservation" (confirmed)="doCancel()" (cancelled)="toCancel = null"></app-confirm-dialog>
  `
})
export class ScheduleComponent implements OnInit {
  date = todayStr();
  tables: DiningTable[] = [];
  reservations: Reservation[] = [];
  rows: Row[] = [];
  hours: number[] = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);
  cellSize = (100 / (END_HOUR - START_HOUR)) + '% 100%';
  nowPct: number | null = null;
  showCancelled = false;
  loading = false;
  error: ApiError | null = null;
  selected: Reservation | null = null;
  toCancel: Reservation | null = null;
  hhmm = hhmm;

  constructor(private api: ReservationService, private tableApi: DiningTableService, private toast: ToastService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.selected = null;
    forkJoin({ r: this.api.getAll({ date: this.date }), t: this.tableApi.getAll() }).subscribe({
      next: ({ r, t }) => {
        this.reservations = r;
        this.tables = t;
        this.build();
        this.loading = false;
      },
      error: (e) => { this.error = e; this.loading = false; }
    });
  }

  /** Converts reservations into positioned blocks (percent of the 10:00 - 24:00 timeline). */
  build(): void {
    const startMin = START_HOUR * 60;
    const endMin = END_HOUR * 60;
    const total = endMin - startMin;
    this.rows = this.tables.map((table) => ({
      table,
      blocks: this.reservations
        .filter((r) => r.diningTable?.tableId === table.tableId && (this.showCancelled || r.status !== 'CANCELLED'))
        .map((r) => {
          const s = Math.max(toMinutes(r.startTime), startMin);
          const e = Math.min(toMinutes(r.endTime), endMin);
          return { res: r, left: ((s - startMin) / total) * 100, width: ((e - s) / total) * 100 };
        })
        .filter((b) => b.width > 0)
    }));
    const nowMin = toMinutes(nowStr());
    this.nowPct = this.date === todayStr() && nowMin >= startMin && nowMin <= endMin
      ? ((nowMin - startMin) / total) * 100
      : null;
  }

  shift(days: number): void {
    this.date = addDays(this.date, days);
    this.load();
  }

  goToday(): void {
    this.date = todayStr();
    this.load();
  }

  isActive(r: Reservation): boolean {
    return r.status === 'BOOKED' || r.status === 'CHECKED_IN';
  }

  blockClass(r: Reservation): string {
    switch (r.status) {
      case 'CHECKED_IN': return 'b-checked';
      case 'COMPLETED': return 'b-completed';
      case 'CANCELLED': return 'b-cancelled';
      default: return 'b-booked';
    }
  }

  tip(r: Reservation): string {
    return `${r.reservationCode} | ${r.customer?.customerName} | ${hhmm(r.startTime)}-${hhmm(r.endTime)} | ${r.guestCount} guests | ${r.status}`;
  }

  checkIn(): void {
    if (this.selected) {
      this.run(this.api.checkIn(this.selected.reservationId!), 'Guest checked in.');
    }
  }

  complete(): void {
    if (this.selected) {
      this.run(this.api.complete(this.selected.reservationId!), 'Reservation completed.');
    }
  }

  doCancel(): void {
    const target = this.toCancel;
    this.toCancel = null;
    if (target) {
      this.run(this.api.cancel(target.reservationId!), 'Reservation cancelled. The table is free again.');
    }
  }

  private run(obs: Observable<Reservation>, message: string): void {
    this.error = null;
    obs.subscribe({
      next: () => { this.toast.success(message); this.load(); },
      error: (e) => { this.error = e; }
    });
  }
}
