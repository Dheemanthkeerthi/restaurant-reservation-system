import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError, MenuCategory, MenuItem } from '../models';
import { MenuItemService } from '../services/menu-item.service';
import { MenuCategoryService } from '../services/menu-category.service';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { ErrorAlertComponent } from '../shared/error-alert.component';
import { ToastService } from '../shared/toast.service';
import { fieldError } from '../utils';

@Component({
  selector: 'app-menu-items',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, StatusBadgeComponent, ConfirmDialogComponent, ErrorAlertComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h3 class="mb-0">🍴 Menu Items</h3>
      <button class="btn btn-primary" (click)="openForm()">+ Add Menu Item</button>
    </div>

    <app-error-alert [error]="error"></app-error-alert>

    <div class="card mb-3" *ngIf="showForm">
      <div class="card-header">{{ editingId ? 'Edit Menu Item' : 'Add Menu Item' }}</div>
      <form class="card-body" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="row g-3">
          <div class="col-md-3">
            <label class="form-label">Item code *</label>
            <input class="form-control" formControlName="itemCode" [class.is-invalid]="err('itemCode', 'Item code')">
            <div class="invalid-feedback">{{ err('itemCode', 'Item code') }}</div>
          </div>
          <div class="col-md-5">
            <label class="form-label">Item name *</label>
            <input class="form-control" formControlName="itemName" [class.is-invalid]="err('itemName', 'Item name')">
            <div class="invalid-feedback">{{ err('itemName', 'Item name') }}</div>
          </div>
          <div class="col-md-4">
            <label class="form-label">Category *</label>
            <select class="form-select" formControlName="categoryId" [class.is-invalid]="err('categoryId', 'Category')">
              <option [ngValue]="null" disabled>Select category</option>
              <option *ngFor="let c of categories" [ngValue]="c.categoryId">
                {{ c.categoryName }}{{ c.active ? '' : ' (inactive)' }}
              </option>
            </select>
            <div class="invalid-feedback">{{ err('categoryId', 'Category') }}</div>
          </div>
          <div class="col-md-3">
            <label class="form-label">Price (INR) *</label>
            <input type="number" step="0.01" class="form-control" formControlName="price" [class.is-invalid]="err('price', 'Price')">
            <div class="invalid-feedback">{{ err('price', 'Price') }}</div>
          </div>
          <div class="col-md-3">
            <label class="form-label">Dietary label *</label>
            <select class="form-select" formControlName="dietaryLabel">
              <option *ngFor="let d of dietary" [value]="d">{{ d }}</option>
            </select>
          </div>
          <div class="col-md-3">
            <label class="form-label">Availability *</label>
            <select class="form-select" formControlName="availabilityStatus">
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="UNAVAILABLE">UNAVAILABLE</option>
            </select>
          </div>
        </div>
        <div class="mt-3">
          <button class="btn btn-success me-2" type="submit" [disabled]="saving">{{ editingId ? 'Update' : 'Save' }}</button>
          <button class="btn btn-outline-secondary" type="button" (click)="closeForm()">Cancel</button>
        </div>
      </form>
    </div>

    <div class="row g-2 mb-2">
      <div class="col-md-4">
        <input class="form-control" placeholder="Search by name or code..." [ngModel]="search" (ngModelChange)="search = $event; load()">
      </div>
      <div class="col-md-3">
        <select class="form-select" [ngModel]="filterCategory" (ngModelChange)="filterCategory = $event; load()">
          <option [ngValue]="null">All categories</option>
          <option *ngFor="let c of categories" [ngValue]="c.categoryId">{{ c.categoryName }}</option>
        </select>
      </div>
    </div>

    <div *ngIf="loading" class="text-center my-4"><div class="spinner-border text-primary" role="status"></div><div class="text-muted small mt-2">Loading...</div></div>
    <table class="table table-striped table-hover bg-white" *ngIf="!loading">
      <thead class="table-light">
        <tr><th>Code</th><th>Name</th><th>Category</th><th>Price</th><th>Diet</th><th>Availability</th><th class="text-end">Actions</th></tr>
      </thead>
      <tbody>
        <tr *ngFor="let i of items">
          <td>{{ i.itemCode }}</td>
          <td>{{ i.itemName }}</td>
          <td>{{ i.category?.categoryName }}</td>
          <td>₹{{ i.price | number: '1.2-2' }}</td>
          <td>{{ i.dietaryLabel }}</td>
          <td><app-status-badge [value]="i.availabilityStatus"></app-status-badge></td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-secondary me-1" (click)="selected = i">Details</button>
            <button class="btn btn-sm btn-outline-primary me-1" (click)="edit(i)">Edit</button>
            <button class="btn btn-sm btn-outline-danger" (click)="toDelete = i">Delete</button>
          </td>
        </tr>
        <tr *ngIf="!items.length"><td colspan="7" class="text-center text-muted">No menu items found.</td></tr>
      </tbody>
    </table>

    <div class="card mb-3" *ngIf="selected">
      <div class="card-header d-flex justify-content-between">
        <span>Menu item details</span>
        <button class="btn-close" (click)="selected = null"></button>
      </div>
      <div class="card-body">
        <p class="mb-1"><strong>Code:</strong> {{ selected.itemCode }}</p>
        <p class="mb-1"><strong>Name:</strong> {{ selected.itemName }}</p>
        <p class="mb-1"><strong>Category:</strong> {{ selected.category?.categoryName }}</p>
        <p class="mb-1"><strong>Price:</strong> ₹{{ selected.price | number: '1.2-2' }}</p>
        <p class="mb-1"><strong>Dietary label:</strong> {{ selected.dietaryLabel }}</p>
        <p class="mb-0"><strong>Availability:</strong> <app-status-badge [value]="selected.availabilityStatus"></app-status-badge></p>
      </div>
    </div>

    <app-confirm-dialog [visible]="!!toDelete" title="Delete menu item"
      [message]="'Delete ' + (toDelete?.itemName || '') + '? This cannot be undone.'"
      confirmText="Delete" (confirmed)="doDelete()" (cancelled)="toDelete = null"></app-confirm-dialog>
  `
})
export class MenuItemsComponent implements OnInit {
  items: MenuItem[] = [];
  categories: MenuCategory[] = [];
  dietary = ['VEG', 'NON_VEG', 'VEGAN', 'EGG'];
  search = '';
  filterCategory: number | null = null;
  loading = false;
  saving = false;
  error: ApiError | null = null;
  showForm = false;
  editingId: number | null = null;
  selected: MenuItem | null = null;
  toDelete: MenuItem | null = null;
  form: FormGroup;

  constructor(private fb: FormBuilder, private api: MenuItemService, private categoryApi: MenuCategoryService, private toast: ToastService) {
    this.form = this.fb.group({
      itemCode: ['', [Validators.required, Validators.maxLength(30)]],
      itemName: ['', [Validators.required, Validators.maxLength(100)]],
      categoryId: [null, [Validators.required]],
      price: [null, [Validators.required, Validators.min(0.01), Validators.max(99999999)]],
      dietaryLabel: ['VEG', [Validators.required]],
      availabilityStatus: ['AVAILABLE', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.categoryApi.getAll().subscribe({ next: (c) => (this.categories = c), error: (e) => (this.error = e) });
    this.load();
  }

  err(name: string, label: string): string {
    return fieldError(this.form.get(name), label);
  }

  load(): void {
    this.loading = true;
    this.api.getAll({ q: this.search, categoryId: this.filterCategory }).subscribe({
      next: (data) => { this.items = data; this.loading = false; },
      error: (e) => { this.error = e; this.loading = false; }
    });
  }

  openForm(): void {
    this.editingId = null;
    this.form.reset({ itemCode: '', itemName: '', categoryId: null, price: null, dietaryLabel: 'VEG', availabilityStatus: 'AVAILABLE' });
    this.showForm = true;
    this.selected = null;
    this.error = null;
  }

  edit(i: MenuItem): void {
    this.openForm();
    this.editingId = i.menuItemId!;
    this.form.patchValue({
      itemCode: i.itemCode,
      itemName: i.itemName,
      categoryId: i.category.categoryId,
      price: i.price,
      dietaryLabel: i.dietaryLabel,
      availabilityStatus: i.availabilityStatus
    });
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
    const payload: MenuItem = {
      itemCode: v.itemCode,
      itemName: v.itemName,
      category: { categoryId: Number(v.categoryId) },
      price: Number(v.price),
      dietaryLabel: v.dietaryLabel,
      availabilityStatus: v.availabilityStatus
    };
    const wasEdit = this.editingId !== null;
    const req = wasEdit ? this.api.update(this.editingId!, payload) : this.api.create(payload);
    req.subscribe({
      next: () => {
        this.toast.success(wasEdit ? 'Menu item updated.' : 'Menu item created.');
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
    this.api.delete(target.menuItemId!).subscribe({
      next: () => { this.toast.success('Menu item deleted.'); this.load(); },
      error: (e) => { this.error = e; }
    });
  }
}
