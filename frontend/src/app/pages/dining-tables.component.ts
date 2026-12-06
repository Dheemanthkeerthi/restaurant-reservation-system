import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError, DiningTable } from '../models';
import { DiningTableService } from '../services/dining-table.service';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { ErrorAlertComponent } from '../shared/error-alert.component';
import { ToastService } from '../shared/toast.service';
import { fieldError } from '../utils';

@Component({
  selector: 'app-dining-tables',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, StatusBadgeComponent, ConfirmDialogComponent, ErrorAlertComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h3 class="mb-0">🪑 Dining Tables</h3>
      <button class="btn btn-primary" (click)="openForm()">+ Add Table</button>
    </div>

    <app-error-alert [error]="error"></app-error-alert>

    <div class="card mb-3" *ngIf="showForm">
      <div class="card-header">{{ editingId ? 'Edit Table' : 'Add Table' }}</div>
      <form class="card-body" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="row g-3">
          <div class="col-md-3">
            <label class="form-label">Table number *</label>
            <input type="number" class="form-control" formControlName="tableNumber" [class.is-invalid]="err('tableNumber', 'Table number')">
            <div class="invalid-feedback">{{ err('tableNumber', 'Table number') }}</div>
          </div>
          <div class="col-md-3">
            <label class="form-label">Seating capacity *</label>
            <input type="number" class="form-control" formControlName="seatingCapacity" [class.is-invalid]="err('seatingCapacity', 'Seating capacity')">
            <div class="invalid-feedback">{{ err('seatingCapacity', 'Seating capacity') }}</div>
          </div>
          <div class="col-md-3">
            <label class="form-label">Section *</label>
            <input class="form-control" formControlName="sectionName" [class.is-invalid]="err('sectionName', 'Section')">
            <div class="invalid-feedback">{{ err('sectionName', 'Section') }}</div>
          </div>
          <div class="col-md-3">
            <label class="form-label">Status *</label>
            <select class="form-select" formControlName="tableStatus">
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
            </select>
          </div>
        </div>
        <div class="mt-3">
          <button class="btn btn-success me-2" type="submit" [disabled]="saving">{{ editingId ? 'Update' : 'Save' }}</button>
          <button class="btn btn-outline-secondary" type="button" (click)="closeForm()">Cancel</button>
        </div>
      </form>
    </div>

    <div class="row mb-2">
      <div class="col-md-4">
        <input class="form-control" placeholder="Search by number or section..." [(ngModel)]="search">
      </div>
    </div>

    <div *ngIf="loading" class="text-center my-4"><div class="spinner-border text-primary" role="status"></div><div class="text-muted small mt-2">Loading...</div></div>
    <table class="table table-striped table-hover bg-white" *ngIf="!loading">
      <thead class="table-light">
        <tr><th>Table #</th><th>Capacity</th><th>Section</th><th>Status</th><th class="text-end">Actions</th></tr>
      </thead>
      <tbody>
        <tr *ngFor="let t of filtered">
          <td>{{ t.tableNumber }}</td>
          <td>{{ t.seatingCapacity }}</td>
          <td>{{ t.sectionName }}</td>
          <td><app-status-badge [value]="t.tableStatus"></app-status-badge></td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-secondary me-1" (click)="selected = t">Details</button>
            <button class="btn btn-sm btn-outline-primary me-1" (click)="edit(t)">Edit</button>
            <button class="btn btn-sm btn-outline-danger" (click)="toDelete = t">Delete</button>
          </td>
        </tr>
        <tr *ngIf="!filtered.length"><td colspan="5" class="text-center text-muted">No tables found.</td></tr>
      </tbody>
    </table>

    <div class="card mb-3" *ngIf="selected">
      <div class="card-header d-flex justify-content-between">
        <span>Table details</span>
        <button class="btn-close" (click)="selected = null"></button>
      </div>
      <div class="card-body">
        <p class="mb-1"><strong>ID:</strong> {{ selected.tableId }}</p>
        <p class="mb-1"><strong>Table number:</strong> {{ selected.tableNumber }}</p>
        <p class="mb-1"><strong>Seating capacity:</strong> {{ selected.seatingCapacity }}</p>
        <p class="mb-1"><strong>Section:</strong> {{ selected.sectionName }}</p>
        <p class="mb-0"><strong>Status:</strong> <app-status-badge [value]="selected.tableStatus"></app-status-badge></p>
      </div>
    </div>

    <app-confirm-dialog [visible]="!!toDelete" title="Delete table"
      [message]="'Delete table ' + (toDelete?.tableNumber || '') + '? Tables with reservations cannot be deleted - set them to INACTIVE instead.'"
      confirmText="Delete" (confirmed)="doDelete()" (cancelled)="toDelete = null"></app-confirm-dialog>
  `
})
export class DiningTablesComponent implements OnInit {
  items: DiningTable[] = [];
  search = '';
  loading = false;
  saving = false;
  error: ApiError | null = null;
  showForm = false;
  editingId: number | null = null;
  selected: DiningTable | null = null;
  toDelete: DiningTable | null = null;
  form: FormGroup;

  constructor(private fb: FormBuilder, private api: DiningTableService, private toast: ToastService) {
    this.form = this.fb.group({
      tableNumber: [null, [Validators.required, Validators.min(1), Validators.max(999)]],
      seatingCapacity: [null, [Validators.required, Validators.min(1), Validators.max(50)]],
      sectionName: ['', [Validators.required, Validators.maxLength(50)]],
      tableStatus: ['ACTIVE', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.load();
  }

  get filtered(): DiningTable[] {
    const term = this.search.trim().toLowerCase();
    return this.items.filter((t) =>
      !term || String(t.tableNumber).includes(term) || t.sectionName.toLowerCase().includes(term));
  }

  err(name: string, label: string): string {
    return fieldError(this.form.get(name), label);
  }

  load(): void {
    this.loading = true;
    this.api.getAll().subscribe({
      next: (data) => { this.items = data; this.loading = false; },
      error: (e) => { this.error = e; this.loading = false; }
    });
  }

  openForm(): void {
    this.editingId = null;
    this.form.reset({ tableNumber: null, seatingCapacity: null, sectionName: '', tableStatus: 'ACTIVE' });
    this.showForm = true;
    this.selected = null;
    this.error = null;
  }

  edit(t: DiningTable): void {
    this.openForm();
    this.editingId = t.tableId!;
    this.form.patchValue(t);
  }

  closeForm(): void {
    this.showForm = false;
    this.editingId = null;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.error = null;
    const v = this.form.getRawValue();
    const payload: DiningTable = {
      tableNumber: Number(v.tableNumber),
      seatingCapacity: Number(v.seatingCapacity),
      sectionName: v.sectionName,
      tableStatus: v.tableStatus
    };
    const wasEdit = this.editingId !== null;
    const req = wasEdit ? this.api.update(this.editingId!, payload) : this.api.create(payload);
    req.subscribe({
      next: () => {
        this.toast.success(wasEdit ? 'Table updated.' : 'Table created.');
        this.saving = false;
        this.closeForm();
        this.load();
      },
      error: (e) => { this.error = e; this.saving = false; }
    });
  }

  doDelete(): void {
    const target = this.toDelete;
    this.toDelete = null;
    if (!target) { return; }
    this.error = null;
    this.api.delete(target.tableId!).subscribe({
      next: () => { this.toast.success('Table deleted.'); this.load(); },
      error: (e) => { this.error = e; }
    });
  }
}
