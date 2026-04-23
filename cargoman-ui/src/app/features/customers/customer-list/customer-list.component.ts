import { Component, inject, signal, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { CustomerService } from '../../../core/services/customer.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { CustomerDto, CreateCustomerRequest } from '../../../core/models/customer.models';
import { ApiResponse, PagedResponse } from '../../../core/models/api.models';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-customer-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(16px)' }),
        animate('350ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <div class="page" [@fadeUp]>
      <div class="page-header">
        <div>
          <h1 class="page-title">Customers</h1>
          <p class="page-sub">{{ totalRecords() }} registered customers</p>
        </div>
        <button class="btn btn-primary" (click)="showForm.set(true)">+ Add Customer</button>
      </div>

      <!-- Filters -->
      <div class="filters glass-card">
        <div class="search-wrap">
          <span>🔍</span>
          <input [(ngModel)]="search" (ngModelChange)="onSearch()" type="text"
                 placeholder="Search by name, email, company..." class="filter-input" />
        </div>
      </div>

      <!-- Table -->
      <div class="table-wrap glass-card">
        @if (loading()) {
          <div class="table-skeleton">
            @for (i of [1,2,3,4,5]; track i) {
              <div class="sk-row">
                <div class="sk-cell sk-wide"></div>
                <div class="sk-cell"></div>
                <div class="sk-cell"></div>
                <div class="sk-cell sk-narrow"></div>
              </div>
            }
          </div>
        } @else if (customers().length === 0) {
          <div class="empty-state">
            <span class="empty-icon">🏢</span>
            <h3>No Customers Found</h3>
            <p>{{ search ? 'No customers match your search criteria.' : 'Get started by adding your first customer.' }}</p>
            @if (!search) {
              <button class="btn btn-primary" (click)="showForm.set(true)">+ Add First Customer</button>
            } @else {
              <button class="btn btn-secondary" (click)="search = ''; load()">Clear Search</button>
            }
          </div>
        } @else {
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Contact</th>
                <th>Location</th>
                <th>Type</th>
                <th>Shipments</th>
                <th>Total Spent</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (c of customers(); track c.id) {
                <tr class="table-row">
                  <td><span class="id-text">{{ c.id.slice(0, 8) }}...</span></td>
                  <td>
                    <div class="customer-cell">
                      <div class="customer-avatar">{{ c.companyName[0] }}</div>
                      <div>
                        <span class="customer-name">{{ c.companyName }}</span>
                        <span class="customer-code">{{ c.customerCode }}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div class="contact-cell">
                      <span>{{ c.contactPerson }}</span>
                      <span class="contact-email">{{ c.email }}</span>
                    </div>
                  </td>
                  <td><span class="location">{{ c.city }}, {{ c.country }}</span></td>
                  <td><span class="badge badge-blue">{{ c.customerType }}</span></td>
                  <td><span class="stat-num">{{ c.totalShipments }}</span></td>
                  <td><span class="amount">{{ c.totalSpent | currency:'INR':'symbol':'1.0-0' }}</span></td>
                  <td>
                    <span class="badge" [class]="c.isActive ? 'badge-green' : 'badge-red'">
                      {{ c.isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td>
                    <div class="action-btns">
                      <button class="btn btn-ghost btn-xs" (click)="viewCustomer(c)" title="View Details">👁️</button>
                      @if (canEdit()) {
                        <button class="btn btn-ghost btn-xs" (click)="editCustomer(c)" title="Edit">✏️</button>
                      }
                      @if (canDelete()) {
                        <button class="btn btn-ghost btn-xs btn-danger" (click)="deleteCustomer(c)" title="Delete">🗑️</button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
          <div class="pagination">
            <span class="page-info">Page {{ page() }} of {{ totalPages() }}</span>
            <div class="page-btns">
              <button class="btn btn-ghost btn-sm" [disabled]="page() === 1" (click)="prevPage()">← Prev</button>
              <button class="btn btn-ghost btn-sm" [disabled]="page() === totalPages()" (click)="nextPage()">Next →</button>
            </div>
          </div>
        }
      </div>

      <!-- Add/Edit Modal -->
      @if (showForm()) {
        <div class="modal-overlay" (click)="closeForm()">
          <div class="modal glass-card" (click)="$event.stopPropagation()">
            <h3>{{ editingId() ? 'Edit Customer' : 'Add Customer' }}</h3>
            <form [formGroup]="form" (ngSubmit)="submit()" class="modal-form">
              <div class="form-row">
                <div class="form-group">
                  <label>Company Name *</label>
                  <input formControlName="companyName" type="text" class="form-control" placeholder="Company name" />
                </div>
                <div class="form-group">
                  <label>Contact Person *</label>
                  <input formControlName="contactPerson" type="text" class="form-control" placeholder="Full name" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Email *</label>
                  <input formControlName="email" type="email" class="form-control" placeholder="email@company.com" />
                </div>
                <div class="form-group">
                  <label>Phone *</label>
                  <input formControlName="phone" type="tel" class="form-control" placeholder="+91 XXXXX XXXXX" />
                </div>
              </div>
              <div class="form-group">
                <label>Address *</label>
                <input formControlName="address" type="text" class="form-control" placeholder="Street address" />
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>City *</label>
                  <input formControlName="city" type="text" class="form-control" placeholder="City" />
                </div>
                <div class="form-group">
                  <label>State *</label>
                  <input formControlName="state" type="text" class="form-control" placeholder="State" />
                </div>
                <div class="form-group">
                  <label>Country *</label>
                  <input formControlName="country" type="text" class="form-control" placeholder="Country" />
                </div>
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-ghost" (click)="closeForm()">Cancel</button>
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  @if (saving()) { <span class="spinner"></span> }
                  {{ editingId() ? 'Update' : 'Create' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .page { padding: 32px; max-width: 1400px; }
    .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; gap: 16px; flex-wrap: wrap; }
    .page-title { font-size: 24px; font-weight: 800; margin-bottom: 4px; }
    .page-sub { color: var(--text-muted); font-size: 14px; }

    .filters { display: flex; align-items: center; gap: 12px; padding: 16px 20px; margin-bottom: 16px; }
    .search-wrap { display: flex; align-items: center; gap: 8px; flex: 1; background: var(--bg-secondary); border-radius: var(--radius-md); padding: 8px 12px; border: 1px solid var(--border); &:focus-within { border-color: var(--accent-blue); } }
    .filter-input { background: none; border: none; outline: none; color: var(--text-primary); font-size: 14px; flex: 1; &::placeholder { color: var(--text-muted); } }

    .table-wrap { overflow: hidden; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table thead tr { border-bottom: 1px solid var(--border); }
    .data-table th { padding: 12px 16px; text-align: left; font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .table-row { border-bottom: 1px solid rgba(255,255,255,0.04); transition: var(--transition-fast); &:hover { background: var(--bg-card-hover); } &:last-child { border-bottom: none; } }
    .data-table td { padding: 14px 16px; font-size: 14px; }

    .customer-cell { display: flex; align-items: center; gap: 10px; }
    .customer-avatar { width: 36px; height: 36px; border-radius: 10px; background: linear-gradient(135deg, var(--accent-blue), var(--accent-violet)); display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; color: #fff; flex-shrink: 0; }
    .customer-name { display: block; font-weight: 600; color: var(--text-primary); font-size: 14px; }
    .customer-code { display: block; font-size: 11px; color: var(--text-muted); }
    .contact-cell { display: flex; flex-direction: column; gap: 2px; }
    .contact-email { font-size: 12px; color: var(--text-muted); }
    .location { font-size: 13px; color: var(--text-secondary); }
    .stat-num { font-weight: 700; color: var(--text-primary); }
    .amount { font-weight: 700; color: var(--accent-green); }
    .id-text { font-size: 11px; font-family: 'Courier New', monospace; color: var(--text-muted); }
    .action-btns { display: flex; gap: 4px; }
    .btn-danger { color: var(--accent-red) !important; &:hover { background: rgba(239,68,68,0.1); } }

    .table-skeleton { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .sk-row { display: flex; gap: 16px; align-items: center; }
    .sk-cell { height: 16px; border-radius: 4px; background: linear-gradient(90deg, var(--bg-card) 25%, rgba(255,255,255,0.05) 50%, var(--bg-card) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; flex: 1; }
    .sk-wide { flex: 2; } .sk-narrow { flex: 0.5; }
    @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

    .empty-state { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 60px; text-align: center; }
    .empty-icon { font-size: 48px; }
    .empty-state p { color: var(--text-muted); }

    .pagination { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-top: 1px solid var(--border); }
    .page-info { font-size: 13px; color: var(--text-muted); }
    .page-btns { display: flex; gap: 8px; }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; }
    .modal { padding: 32px; width: 100%; max-width: 560px; }
    .modal h3 { font-size: 18px; font-weight: 700; margin-bottom: 20px; }
    .modal-form { display: flex; flex-direction: column; gap: 16px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .form-group label { display: block; font-size: 12px; font-weight: 600; color: var(--text-secondary); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }
    .spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }

    @media (max-width: 768px) {
      .page { padding: 16px; }
      .data-table th:nth-child(3), .data-table td:nth-child(3),
      .data-table th:nth-child(5), .data-table td:nth-child(5) { display: none; }
      .form-row { grid-template-columns: 1fr; }
    }
  `]
})
export class CustomerListComponent implements OnInit {
  private svc = inject(CustomerService);
  auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  customers = signal<CustomerDto[]>([]);
  loading = signal(true);
  saving = signal(false);
  page = signal(1);
  totalRecords = signal(0);
  totalPages = signal(1);
  search = '';
  showForm = signal(false);
  editingId = signal<string | null>(null);
  private searchTimer: any;

  form = this.fb.group({
    companyName: ['', Validators.required],
    contactPerson: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.required],
    address: ['', Validators.required],
    city: ['', Validators.required],
    state: ['', Validators.required],
    country: ['', Validators.required],
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.svc.getAll(this.page(), 10, this.search || undefined).subscribe({
      next: (r: PagedResponse<CustomerDto>) => { this.customers.set(r.data); this.totalRecords.set(r.totalRecords); this.totalPages.set(r.totalPages); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  onSearch(): void { clearTimeout(this.searchTimer); this.searchTimer = setTimeout(() => { this.page.set(1); this.load(); }, 400); }
  prevPage(): void { if (this.page() > 1) { this.page.update((p: number) => p - 1); this.load(); } }
  nextPage(): void { if (this.page() < this.totalPages()) { this.page.update((p: number) => p + 1); this.load(); } }

  editCustomer(c: CustomerDto): void {
    this.editingId.set(c.id);
    this.form.patchValue({ companyName: c.companyName, contactPerson: c.contactPerson, email: c.email, phone: c.phone, address: c.address, city: c.city, state: c.state, country: c.country });
    this.showForm.set(true);
  }

  closeForm(): void { this.showForm.set(false); this.editingId.set(null); this.form.reset(); }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const req = this.form.value as Partial<CreateCustomerRequest>;
    const obs = this.editingId() ? this.svc.update(this.editingId()!, req) : this.svc.createMyProfile(req);
    obs.subscribe({
      next: (r: ApiResponse<CustomerDto>) => {
        if (r.succeeded) { this.toast.success(this.editingId() ? 'Customer updated.' : 'Customer created.'); this.closeForm(); this.load(); }
        else this.toast.error(r.message);
        this.saving.set(false);
      },
      error: (err: any) => { this.toast.error(err.error?.message ?? 'Operation failed.'); this.saving.set(false); }
    });
  }

  viewCustomer(c: CustomerDto): void {
    this.toast.info(`Customer ID: ${c.id}`);
  }

  deleteCustomer(c: CustomerDto): void {
    if (!confirm(`Are you sure you want to delete ${c.companyName}? This action cannot be undone.`)) return;
    
    this.svc.delete(c.id).subscribe({
      next: (r: ApiResponse<string>) => {
        if (r.succeeded) {
          this.toast.success('Customer deleted successfully');
          this.load();
        } else {
          this.toast.error(r.message);
        }
      },
      error: (err: any) => {
        this.toast.error(err.error?.message ?? 'Failed to delete customer');
      }
    });
  }

  canEdit(): boolean {
    return this.auth.hasRole('SuperAdmin', 'OperationsManager', 'SupportAgent');
  }

  canDelete(): boolean {
    return this.auth.hasRole('SuperAdmin');
  }
}
