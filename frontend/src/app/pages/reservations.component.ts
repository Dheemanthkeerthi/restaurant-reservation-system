import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError, Customer, DiningTable, Reservation, TableAvailability } from '../models';
import { ReservationService } from '../services/reservation.service';
import { CustomerService } from '../services/customer.service';
import { DiningTableService } from '../services/dining-table.service';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { ErrorAlertComponent } from '../shared/error-alert.component';
import { ToastService } from '../shared/toast.service';
import { fieldError, hhmm, timeOrderValidator, todayStr } from '../utils';

@Component({
  selector: 'app-reservations',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, StatusBadgeComponent, ConfirmDialogComponent, ErrorAlertComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h3 class="mb-0">📖 Reservations</h3>
      <button class="btn btn-primary" (click)="openForm()">+ New Reservation</button>
    </div>

    <app-error-alert [error]="error"></app-error-alert>

    <div class="card mb-3" *ngIf="showForm">
      <div class="card-header">{{ editingId ? 'Edit Reservation' : 'New Reservation' }}</div>
      <form class="card-body" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="row g-3">
          <div class="col-md-4">
            <label class="form-label">Customer *</label>
            <select class="form-select" formControlName="customerId" [class.is-invalid]="err('customerId', 'Customer')">
              <option [ngValue]="null" disabled>Select customer</option>
              <option *ngFor="let c of customers" [ngValue]="c.customerId">{{ c.customerName }} ({{ c.phone }})</option>
            </select>
            <div class="invalid-feedback">{{ err('customerId', 'Customer') }}</div>
          </div>
          <div class="col-md-2">
            <label class="form-label">Date *</label>
            <input type="date" class="form-control" formControlName="reservationDate" [class.is-invalid]="err('reservationDate', 'Date')">
            <div class="invalid-feedback">{{ err('reservationDate', 'Date') }}</div>
          </div>
          <div class="col-md-2">
            <label class="form-label">Start time *</label>
            <input type="time" class="form-control" formControlName="startTime" [class.is-invalid]="err('startTime', 'Start time')">
            <div class="invalid-feedback">{{ err('startTime', 'Start time') }}</div>
          </div>
          <div class="col-md-2">
            <label class="form-label">End time *</label>
            <input type="time" class="form-control" formControlName="endTime"
                   [class.is-invalid]="err('endTime', 'End time') || (form.hasError('timeOrder') && form.get('endTime')?.touched)">
            <div class="invalid-feedback">
              {{ form.hasError('timeOrder') ? 'End time must be after start time' : err('endTime', 'End time') }}
            </div>
          </div>
          <div class="col-md-2">
            <label class="form-label">Guests *</label>
            <input type="number" class="form-control" formControlName="guestCount" [class.is-invalid]="err('guestCount', 'Guest count')">
            <div class="invalid-feedback">{{ err('guestCount', 'Guest count') }}</div>
          </div>

          <div class="col-md-4">
            <label class="form-label">Table *</label>
            <select class="form-select" formControlName="tableId" [class.is-invalid]="err('tableId', 'Table')">
              <option [ngValue]="null" disabled>Select table</option>
              <option *ngFor="let t of tables" [ngValue]="t.tableId">
                Table {{ t.tableNumber }} - {{ t.seatingCapacity }} seats, {{ t.sectionName }}{{ t.tableStatus === 'ACTIVE' ? '' : ' (' + t.tableStatus + ')' }}
              </option>
            </select>
            <div class="invalid-feedback">{{ err('tableId', 'Table') }}</div>
          </div>
          <div class="col-md-5">
            <label class="form-label">Special request</label>
            <input class="form-control" formControlName="specialRequest" [class.is-invalid]="err('specialRequest', 'Special request')">
            <div class="invalid-feedback">{{ err('specialRequest', 'Special request') }}</div>
          </div>
          <div class="col-md-3 d-flex align-items-end">
            <button type="button" class="btn btn-outline-info w-100" (click)="checkAvailability()">Check table availability</button>
          </div>
        </div>

        <div class="mt-3" *ngIf="availabilityChecked">
          <div class="fw-semibold mb-1">Table availability for the selected slot</div>
          <div class="d-flex flex-wrap gap-2">
            <div *ngFor="let a of availability" class="border rounded p-2 bg-white" style="min-width: 190px">
              <div><strong>Table {{ a.tableNumber }}</strong> <small class="text-muted">({{ a.seatingCapacity }} seats, {{ a.sectionName }})</small></div>
              <div class="mb-1"><app-status-badge [value]="a.available ? 'AVAILABLE' : 'UNAVAILABLE'"></app-status-badge>
                <small class="ms-1 text-muted">{{ a.reason }}</small></div>
              <button type="button" class="btn btn-sm btn-outline-success" *ngIf="a.available" (click)="selectTable(a)">Select</button>
            </div>
          </div>
        </div>

        <div class="mt-3">
          <button class="btn btn-success me-2" type="submit" [disabled]="saving">{{ editingId ? 'Update reservation' : 'Book table' }}</button>
          <button class="btn btn-outline-secondary" type="button" (click)="closeForm()">Cancel</button>
        </div>
      </form>
    </div>

    <div class="row g-2 mb-2 align-items-end">
      <div class="col-md-3">
        <label class="form-label mb-0 small">Date</label>
        <input type="date" class="form-control" [ngModel]="filterDate" (ngModelChange)="filterDate = $event; load()">
      </div>
      <div class="col-md-3">
        <label class="form-label mb-0 small">Status</label>
        <select class="form-select" [ngModel]="filterStatus" (ngModelChange)="filterStatus = $event; load()">
          <option value="">All</option>
          <option value="BOOKED">BOOKED</option>
          <option value="CHECKED_IN">CHECKED IN</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
      </div>
      <div class="col-md-4">
        <button class="btn btn-outline-secondary me-1" (click)="filterDate = today; load()">Today</button>
        <button class="btn btn-outline-secondary" (click)="filterDate = ''; load()">All dates</button>
      </div>
    </div>

    <div *ngIf="loading" class="text-center my-4"><div class="spinner-border text-primary" role="status"></div><div class="text-muted small mt-2">Loading...</div></div>
    <table class="table table-striped table-hover bg-white" *ngIf="!loading">
      <thead class="table-light">
        <tr><th>Code</th><th>Date</th><th>Time</th><th>Customer</th><th>Table</th><th>Guests</th><th>Status</th><th class="text-end">Actions</th></tr>
      </thead>
      <tbody>
        <tr *ngFor="let r of reservations">
          <td>{{ r.reservationCode }}</td>
          <td>{{ r.reservationDate }}</td>
          <td>{{ hhmm(r.startTime) }} - {{ hhmm(r.endTime) }}</td>
          <td>{{ r.customer?.customerName }}</td>
          <td>Table {{ r.diningTable?.tableNumber }}</td>
          <td>{{ r.guestCount }}</td>
          <td><app-status-badge [value]="r.status"></app-status-badge></td>
          <td class="text-end text-nowrap">
            <button class="btn btn-sm btn-outline-secondary me-1" (click)="selected = r">Details</button>
            <button class="btn btn-sm btn-outline-primary me-1" *ngIf="isActive(r)" (click)="edit(r)">Edit</button>
            <button class="btn btn-sm btn-outline-success me-1" *ngIf="r.status === 'BOOKED'" (click)="checkIn(r)">Check-in</button>
            <button class="btn btn-sm btn-outline-dark me-1" *ngIf="r.status === 'CHECKED_IN'" (click)="complete(r)">Complete</button>
            <button class="btn btn-sm btn-outline-danger" *ngIf="isActive(r)" (click)="toCancel = r">Cancel</button>
          </td>
        </tr>
        <tr *ngIf="!reservations.length"><td colspan="8" class="text-center text-muted">No reservations found.</td></tr>
      </tbody>
    </table>

    <div class="card mb-3" *ngIf="selected">
      <div class="card-header d-flex justify-content-between">
        <span>Reservation details</span>
        <button class="btn-close" (click)="selected = null"></button>
      </div>
      <div class="card-body">
        <p class="mb-1"><strong>Code:</strong> {{ selected.reservationCode }}</p>
        <p class="mb-1"><strong>Customer:</strong> {{ selected.customer?.customerName }} ({{ selected.customer?.phone }})</p>
        <p class="mb-1"><strong>Table:</strong> {{ selected.diningTable?.tableNumber }} ({{ selected.diningTable?.seatingCapacity }} seats)</p>
        <p class="mb-1"><strong>When:</strong> {{ selected.reservationDate }}, {{ hhmm(selected.startTime) }} - {{ hhmm(selected.endTime) }}</p>
        <p class="mb-1"><strong>Guests:</strong> {{ selected.guestCount }}</p>
        <p class="mb-1"><strong>Special request:</strong> {{ selected.specialRequest || '-' }}</p>
        <p class="mb-0"><strong>Status:</strong> <app-status-badge [value]="selected.status"></app-status-badge></p>
      </div>
    </div>

    <app-confirm-dialog [visible]="!!toCancel" title="Cancel reservation"
      [message]="'Cancel reservation ' + (toCancel?.reservationCode || '') + '? The table will become available for that time.'"
      confirmText="Cancel reservation" (confirmed)="doCancel()" (cancelled)="toCancel = null"></app-confirm-dialog>
  `
})
export class ReservationsComponent implements OnInit {
  reservations: Reservation[] = [];
  customers: Customer[] = [];
  tables: DiningTable[] = [];
  availability: TableAvailability[] = [];
  availabilityChecked = false;
  today = todayStr();
  filterDate = todayStr();
  filterStatus = '';
  loading = false;
  saving = false;
  error: ApiError | null = null;
  showForm = false;
  editingId: number | null = null;
  selected: Reservation | null = null;
  toCancel: Reservation | null = null;
  form: FormGroup;
  hhmm = hhmm;

  constructor(private fb: FormBuilder, private api: ReservationService,
              private customerApi: CustomerService, private tableApi: DiningTableService, private toast: ToastService) {
    this.form = this.fb.group({
      customerId: [null, [Validators.required]],
      tableId: [null, [Validators.required]],
      reservationDate: [todayStr(), [Validators.required]],
      startTime: ['19:00', [Validators.required]],
      endTime: ['20:30', [Validators.required]],
      guestCount: [2, [Validators.required, Validators.min(1), Validators.max(50)]],
      specialRequest: ['', [Validators.maxLength(255)]]
    }, { validators: timeOrderValidator });
  }

  ngOnInit(): void {
    this.customerApi.getAll().subscribe({ next: (c) => (this.customers = c), error: (e) => (this.error = e) });
    this.tableApi.getAll().subscribe({ next: (t) => (this.tables = t), error: (e) => (this.error = e) });
    this.load();
  }

  err(name: string, label: string): string {
    return fieldError(this.form.get(name), label);
  }

  isActive(r: Reservation): boolean {
    return r.status === 'BOOKED' || r.status === 'CHECKED_IN';
  }

  load(): void {
    this.loading = true;
    this.api.getAll({ date: this.filterDate, status: this.filterStatus }).subscribe({
      next: (data) => { this.reservations = data; this.loading = false; },
      error: (e) => { this.error = e; this.loading = false; }
    });
  }

  openForm(): void {
    this.editingId = null;
    this.form.reset({
      customerId: null, tableId: null, reservationDate: todayStr(),
      startTime: '19:00', endTime: '20:30', guestCount: 2, specialRequest: ''
    });
    this.availability = [];
    this.availabilityChecked = false;
    this.showForm = true;
    this.selected = null;
    this.error = null;
  }

  edit(r: Reservation): void {
    this.openForm();
    this.editingId = r.reservationId!;
    this.form.patchValue({
      customerId: r.customer.customerId,
      tableId: r.diningTable.tableId,
      reservationDate: r.reservationDate,
      startTime: hhmm(r.startTime),
      endTime: hhmm(r.endTime),
      guestCount: r.guestCount,
      specialRequest: r.specialRequest ?? ''
    });
  }

  closeForm(): void {
    this.showForm = false;
    this.editingId = null;
  }

  checkAvailability(): void {
    const v = this.form.getRawValue();
    if (!v.reservationDate || !v.startTime || !v.endTime || v.endTime <= v.startTime) {
      this.error = { message: 'Select a valid date, start time and end time (end after start) first.' };
      return;
    }
    this.error = null;
    this.api.availability(v.reservationDate, v.startTime, v.endTime, v.guestCount, this.editingId).subscribe({
      next: (a) => { this.availability = a; this.availabilityChecked = true; },
      error: (e) => (this.error = e)
    });
  }

  selectTable(a: TableAvailability): void {
    this.form.patchValue({ tableId: a.tableId });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.error = null;
    const v = this.form.getRawValue();
    const payload: Reservation = {
      customer: { customerId: Number(v.customerId) },
      diningTable: { tableId: Number(v.tableId) },
      reservationDate: v.reservationDate,
      startTime: v.startTime,
      endTime: v.endTime,
      guestCount: Number(v.guestCount),
      specialRequest: v.specialRequest ? v.specialRequest : undefined
    };
    const wasEdit = this.editingId !== null;
    const req = wasEdit ? this.api.update(this.editingId!, payload) : this.api.create(payload);
    req.subscribe({
      next: () => {
        this.toast.success(wasEdit ? 'Reservation updated.' : 'Table booked successfully.');
        this.saving = false;
        this.closeForm();
        this.load();
      },
      error: (e) => { this.error = e; this.saving = false; }
    });
  }

  checkIn(r: Reservation): void {
    this.runAction(this.api.checkIn(r.reservationId!), 'Guest checked in.');
  }

  complete(r: Reservation): void {
    this.runAction(this.api.complete(r.reservationId!), 'Reservation completed.');
  }

  doCancel(): void {
    const target = this.toCancel;
    this.toCancel = null;
    if (target) {
      this.runAction(this.api.cancel(target.reservationId!), 'Reservation cancelled. The table is available again.');
    }
  }

  private runAction(obs: ReturnType<ReservationService['checkIn']>, message: string): void {
    this.error = null;
    obs.subscribe({
      next: () => { this.toast.success(message); this.load(); },
      error: (e) => { this.error = e; }
    });
  }
}
