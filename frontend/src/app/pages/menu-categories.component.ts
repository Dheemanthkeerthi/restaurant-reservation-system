import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError, MenuCategory } from '../models';
import { MenuCategoryService } from '../services/menu-category.service';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { ErrorAlertComponent } from '../shared/error-alert.component';
import { ToastService } from '../shared/toast.service';
import { fieldError } from '../utils';

@Component({
  selector: 'app-menu-categories',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, StatusBadgeComponent, ConfirmDialogComponent, ErrorAlertComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h3 class="mb-0">🗂 Menu Categories</h3>
      <button class="btn btn-primary" (click)="openForm()">+ Add Category</button>
    </div>

    <app-error-alert [error]="error"></app-error-alert>

    <div class="card mb-3" *ngIf="showForm">
      <div class="card-header">{{ editingId ? 'Edit Category' : 'Add Category' }}</div>
      <form class="card-body" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="row g-3">
          <div class="col-md-4">
            <label class="form-label">Category name *</label>
            <input class="form-control" formControlName="categoryName" [class.is-invalid]="err('categoryName', 'Category name')">
            <div class="invalid-feedback">{{ err('categoryName', 'Category name') }}</div>
          </div>
          <div class="col-md-5">
            <label class="form-label">Description</label>
            <input class="form-control" formControlName="description" [class.is-invalid]="err('description', 'Description')">
            <div class="invalid-feedback">{{ err('description', 'Description') }}</div>
          </div>
          <div class="col-md-3 d-flex align-items-end">
            <div class="form-check">
              <input class="form-check-input" type="checkbox" id="active" formControlName="active">
              <label class="form-check-label" for="active">Active</label>
            </div>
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
        <input class="form-control" placeholder="Search categories..." [ngModel]="search" (ngModelChange)="onSearch($event)">
      </div>
    </div>

    <div *ngIf="loading" class="text-center my-4"><div class="spinner-border text-primary" role="status"></div><div class="text-muted small mt-2">Loading...</div></div>
    <table class="table table-striped table-hover bg-white" *ngIf="!loading">
      <thead class="table-light">
        <tr><th>ID</th><th>Name</th><th>Description</th><th>Status</th><th class="text-end">Actions</th></tr>
      </thead>
      <tbody>
        <tr *ngFor="let c of items">
          <td>{{ c.categoryId }}</td>
          <td>{{ c.categoryName }}</td>
          <td>{{ c.description }}</td>
          <td><app-status-badge [value]="c.active"></app-status-badge></td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-secondary me-1" (click)="view(c)">Details</button>
            <button class="btn btn-sm btn-outline-primary me-1" (click)="edit(c)">Edit</button>
            <button class="btn btn-sm btn-outline-danger" (click)="toDelete = c">Delete</button>
          </td>
        </tr>
        <tr *ngIf="!items.length"><td colspan="5" class="text-center text-muted">No categories found.</td></tr>
      </tbody>
    </table>

    <div class="card mb-3" *ngIf="selected">
      <div class="card-header d-flex justify-content-between">
        <span>Category details</span>
        <button class="btn-close" (click)="selected = null"></button>
      </div>
      <div class="card-body">
        <p class="mb-1"><strong>ID:</strong> {{ selected.categoryId }}</p>
        <p class="mb-1"><strong>Name:</strong> {{ selected.categoryName }}</p>
        <p class="mb-1"><strong>Description:</strong> {{ selected.description || '-' }}</p>
        <p class="mb-0"><strong>Status:</strong> <app-status-badge [value]="selected.active"></app-status-badge></p>
      </div>
    </div>

    <app-confirm-dialog [visible]="!!toDelete" title="Delete category"
      [message]="'Delete category ' + (toDelete?.categoryName || '') + '? This cannot be undone.'"
      confirmText="Delete" (confirmed)="doDelete()" (cancelled)="toDelete = null"></app-confirm-dialog>
  `
})
export class MenuCategoriesComponent implements OnInit {
  items: MenuCategory[] = [];
  search = '';
  loading = false;
  saving = false;
  error: ApiError | null = null;
  showForm = false;
  editingId: number | null = null;
  selected: MenuCategory | null = null;
  toDelete: MenuCategory | null = null;
  form: FormGroup;

  constructor(private fb: FormBuilder, private api: MenuCategoryService, private toast: ToastService) {
    this.form = this.fb.group({
      categoryName: ['', [Validators.required, Validators.maxLength(100)]],
      description: ['', [Validators.maxLength(255)]],
      active: [true]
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

  onSearch(v: string): void {
    this.search = v;
    this.load();
  }

  openForm(): void {
    this.editingId = null;
    this.form.reset({ categoryName: '', description: '', active: true });
    this.showForm = true;
    this.selected = null;
    this.error = null;
  }

  edit(c: MenuCategory): void {
    this.openForm();
    this.editingId = c.categoryId!;
    this.form.patchValue({ categoryName: c.categoryName, description: c.description ?? '', active: c.active });
  }

  closeForm(): void {
    this.showForm = false;
    this.editingId = null;
  }

  view(c: MenuCategory): void {
    this.selected = c;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.error = null;
    const value = this.form.getRawValue() as MenuCategory;
    const wasEdit = this.editingId !== null;
    const req = wasEdit ? this.api.update(this.editingId!, value) : this.api.create(value);
    req.subscribe({
      next: () => {
        this.toast.success(wasEdit ? 'Category updated.' : 'Category created.');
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
    this.api.delete(target.categoryId!).subscribe({
      next: () => { this.toast.success('Category deleted.'); this.load(); },
      error: (e) => { this.error = e; }
    });
  }
}
