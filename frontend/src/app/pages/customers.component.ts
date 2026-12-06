import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError, Customer } from '../models';
import { CustomerService } from '../services/customer.service';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { ErrorAlertComponent } from '../shared/error-alert.component';
import { ToastService } from '../shared/toast.service';
import { fieldError } from '../utils';

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ConfirmDialogComponent, ErrorAlertComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h3 class="mb-0">👥 Customers</h3>
      <button class="btn btn-primary" (click)="openForm()">+ Register Customer</button>
    </div>

    <app-error-alert [error]="error"></app-error-alert>

    <div class="card mb-3" *ngIf="showForm">
      <div class="card-header">{{ editingId ? 'Edit Customer' : 'Register Customer' }}</div>
      <form class="card-body" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="row g-3">
          <div class="col-md-4">
            <label class="form-label">Name *</label>
            <input class="form-control" formControlName="customerName" [class.is-invalid]="err('customerName', 'Name')">
            <div class="invalid-feedback">{{ err('customerName', 'Name') }}</div>
          </div>
          <div class="col-md-4">
            <label class="form-label">Phone *</label>
            <input class="form-control" formControlName="phone" placeholder="e.g. 9876543210" [class.is-invalid]="err('phone', 'Phone')">
            <div class="invalid-feedback">{{ err('phone', 'Phone') }} (7-15 digits, +, - or space)</div>
          </div>
          <div class="col-md-4">
            <label class="form-label">Email</label>
            <input class="form-control" formControlName="email" [class.is-invalid]="err('email', 'Email')">
            <div class="invalid-feedback">{{ err('email', 'Email') }}</div>
          </div>
          <div class="col-12">
            <label class="form-label">Notes</label>
            <input class="form-control" formControlName="notes" [class.is-invalid]="err('notes', 'Notes')">
            <div class="invalid-feedback">{{ err('notes', 'Notes') }}</div>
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
        <input class="form-control" placeholder="Search by name, phone or email..." [ngModel]="search" (ngModelChange)="search = $event; load()">
      </div>
    </div>

    <div *ngIf="loading" class="text-center my-4"><div class="spinner-border text-primary" role="status"></div><div class="text-muted small mt-2">Loading...</div></div>
    <table class="table table-striped table-hover bg-white" *ngIf="!loading">
      <thead class="table-light">
        <tr><th>ID</th><th>Name</th><th>Phone</th><th>Email</th><th class="text-end">Actions</th></tr>
      </thead>
      <tbody>
        <tr *ngFor="let c of items">
          <td>{{ c.customerId }}</td>
          <td>{{ c.customerName }}</td>
          <td>{{ c.phone }}</td>
          <td>{{ c.email }}</td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-secondary me-1" (click)="selected = c">Details</button>
            <button class="btn btn-sm btn-outline-primary me-1" (click)="edit(c)">Edit</button>
            <button class="btn btn-sm btn-outline-danger" (click)="toDelete = c">Delete</button>
          </td>
        </tr>
        <tr *ngIf="!items.length"><td colspan="5" class="text-center text-muted">No customers found.</td></tr>
      </tbody>
    </table>

    <div class="card mb-3" *ngIf="selected">
      <div class="card-header d-flex justify-content-between">
        <span>Customer details</span>
        <button class="btn-close" (click)="selected = null"></button>
      </div>
      <div class="card-body">
        <p class="mb-1"><strong>ID:</strong> {{ selected.customerId }}</p>
        <p class="mb-1"><strong>Name:</strong> {{ selected.customerName }}</p>
        <p class="mb-1"><strong>Phone:</strong> {{ selected.phone }}</p>
        <p class="mb-1"><strong>Email:</strong> {{ selected.email || '-' }}</p>
        <p class="mb-0"><strong>Notes:</strong> {{ selected.notes || '-' }}</p>
      </div>
    </div>

    <app-confirm-dialog [visible]="!!toDelete" title="Delete customer"
      [message]="'Delete ' + (toDelete?.customerName || '') + '? Customers with reservations cannot be deleted.'"
      confirmText="Delete" (confirmed)="doDelete()" (cancelled)="toDelete = null"></app-confirm-dialog>
  `
})
export class CustomersComponent implements OnInit {
  items: Customer[] = [];
  search = '';
  loading = false;
  saving = false;
  error: ApiError | null = null;
  showForm = false;
  editingId: number | null = null;
  selected: Customer | null = null;
  toDelete: Customer | null = null;
  form: FormGroup;

  constructor(private fb: FormBuilder, private api: CustomerService, private toast: ToastService) {
    this.form = this.fb.group({
      customerName: ['', [Validators.required, Validators.maxLength(100)]],
      phone: ['', [Validators.required, Validators.pattern('^[0-9+\\- ]{7,15}$')]],
      email: ['', [Validators.email, Validators.maxLength(100)]],
      notes: ['', [Validators.maxLength(255)]]
    });
  }

  ngOnInit(): void {
    this.load();
  }

  err(name: string, label: string): string {
    return fieldError(this.form.get(name), label);
  }

  load(): void {
    this.loading = true;
    this.api.getAll({ q: this.search }).subscribe({
      next: (data) => { this.items = data; this.loading = false; },
      error: (e) => { this.error = e; this.loading = false; }
    });
  }

  openForm(): void {
    this.editingId = null;
    this.form.reset({ customerName: '', phone: '', email: '', notes: '' });
    this.showForm = true;
    this.selected = null;
    this.error = null;
  }

  edit(c: Customer): void {
    this.openForm();
    this.editingId = c.customerId!;
    this.form.patchValue({ customerName: c.customerName, phone: c.phone, email: c.email ?? '', notes: c.notes ?? '' });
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
    const payload: Customer = {
      customerName: v.customerName,
      phone: v.phone,
      email: v.email ? v.email : undefined,
      notes: v.notes ? v.notes : undefined
    };
    const wasEdit = this.editingId !== null;
    const req = wasEdit ? this.api.update(this.editingId!, payload) : this.api.create(payload);
    req.subscribe({
      next: () => {
        this.toast.success(wasEdit ? 'Customer updated.' : 'Customer registered.');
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
    this.api.delete(target.customerId!).subscribe({
      next: () => { this.toast.success('Customer deleted.'); this.load(); },
      error: (e) => { this.error = e; }
    });
  }
}
