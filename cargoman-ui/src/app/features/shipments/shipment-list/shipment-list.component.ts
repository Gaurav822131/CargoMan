import { Component, inject, signal, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ShipmentService } from '../../../core/services/shipment.service';
import { AuthService } from '../../../core/services/auth.service';
import { ShipmentDto } from '../../../core/models/shipment.models';
import { PagedResponse } from '../../../core/models/api.models';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-shipment-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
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
          <h1 class="page-title">Shipments</h1>
          <p class="page-sub">{{ totalRecords() }} total shipments</p>
        </div>
        <a routerLink="/shipments/new" class="btn btn-primary">
          <span>+</span> New Shipment
        </a>
      </div>

      <!-- Filters -->
      <div class="filters glass-card">
        <div class="search-wrap">
          <span>🔍</span>
          <input [(ngModel)]="search" (ngModelChange)="onSearch()" type="text"
                 placeholder="Search by tracking, name, city..." class="filter-input" />
        </div>
        <select [(ngModel)]="statusFilter" (ngModelChange)="load()" class="filter-select">
          <option [ngValue]="undefined">All Statuses</option>
          @for (s of statuses; track s.val) {
            <option [ngValue]="s.val">{{ s.label }}</option>
          }
        </select>
        <button class="btn btn-ghost btn-sm" (click)="reset()">Reset</button>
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
        } @else if (shipments().length === 0) {
          <div class="empty-state">
            <span class="empty-icon">📦</span>
            <p>No shipments found</p>
            <a routerLink="/shipments/new" class="btn btn-primary btn-sm">Create First Shipment</a>
          </div>
        } @else {
          <table class="data-table">
            <thead>
              <tr>
                <th>Tracking #</th>
                <th>Route</th>
                <th>Cargo</th>
                <th>Service</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (s of shipments(); track s.id) {
                <tr class="table-row">
                  <td>
                    <span class="tracking-num">{{ s.trackingNumber }}</span>
                  </td>
                  <td>
                    <div class="route-cell">
                      <span class="city-from">{{ s.senderCity }}</span>
                      <span class="route-arrow">→</span>
                      <span class="city-to">{{ s.recipientCity }}</span>
                    </div>
                  </td>
                  <td>
                    <div class="cargo-cell">
                      <span class="cargo-desc">{{ s.cargoDescription | slice:0:30 }}{{ s.cargoDescription.length > 30 ? '...' : '' }}</span>
                      <span class="cargo-weight">{{ s.weightKg }}kg · {{ s.quantity }} pcs</span>
                    </div>
                  </td>
                  <td><span class="badge badge-blue">{{ s.serviceType }}</span></td>
                  <td><span class="amount">{{ s.totalAmount | currency:'INR':'symbol':'1.0-0' }}</span></td>
                  <td><span class="badge" [class]="'badge-' + getStatusColor(s.status)">{{ s.status }}</span></td>
                  <td><span class="date-cell">{{ s.createdAt | date:'MMM d, y' }}</span></td>
                  <td>
                    <a [routerLink]="['/shipments', s.id]" class="btn btn-ghost btn-xs">View →</a>
                  </td>
                </tr>
              }
            </tbody>
          </table>

          <!-- Pagination -->
          <div class="pagination">
            <span class="page-info">Page {{ page() }} of {{ totalPages() }}</span>
            <div class="page-btns">
              <button class="btn btn-ghost btn-sm" [disabled]="page() === 1" (click)="prevPage()">← Prev</button>
              <button class="btn btn-ghost btn-sm" [disabled]="page() === totalPages()" (click)="nextPage()">Next →</button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 32px; max-width: 1400px; }
    .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; gap: 16px; flex-wrap: wrap; }
    .page-title { font-size: 24px; font-weight: 800; margin-bottom: 4px; }
    .page-sub { color: var(--text-muted); font-size: 14px; }

    .filters { display: flex; align-items: center; gap: 12px; padding: 16px 20px; margin-bottom: 16px; flex-wrap: wrap; }
    .search-wrap { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 200px; background: var(--bg-secondary); border-radius: var(--radius-md); padding: 8px 12px; border: 1px solid var(--border); &:focus-within { border-color: var(--accent-blue); } }
    .filter-input { background: none; border: none; outline: none; color: var(--text-primary); font-size: 14px; flex: 1; &::placeholder { color: var(--text-muted); } }
    .filter-select { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 8px 12px; color: var(--text-primary); font-size: 14px; outline: none; cursor: pointer; &:focus { border-color: var(--accent-blue); } }

    .table-wrap { overflow: hidden; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table thead tr { border-bottom: 1px solid var(--border); }
    .data-table th { padding: 12px 16px; text-align: left; font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .table-row { border-bottom: 1px solid rgba(255,255,255,0.04); transition: var(--transition-fast); &:hover { background: var(--bg-card-hover); } &:last-child { border-bottom: none; } }
    .data-table td { padding: 14px 16px; font-size: 14px; }

    .tracking-num { font-family: 'Poppins',sans-serif; font-weight: 700; font-size: 13px; color: var(--accent-cyan); }
    .route-cell { display: flex; align-items: center; gap: 6px; }
    .city-from, .city-to { font-weight: 600; color: var(--text-primary); font-size: 13px; }
    .route-arrow { color: var(--text-muted); font-size: 12px; }
    .cargo-cell { display: flex; flex-direction: column; gap: 2px; }
    .cargo-desc { font-size: 13px; color: var(--text-primary); }
    .cargo-weight { font-size: 11px; color: var(--text-muted); }
    .amount { font-weight: 700; color: var(--accent-green); }
    .date-cell { font-size: 12px; color: var(--text-muted); }

    .table-skeleton { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .sk-row { display: flex; gap: 16px; align-items: center; }
    .sk-cell { height: 16px; border-radius: 4px; background: linear-gradient(90deg, var(--bg-card) 25%, rgba(255,255,255,0.05) 50%, var(--bg-card) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; flex: 1; }
    .sk-wide { flex: 2; }
    .sk-narrow { flex: 0.5; }
    @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

    .empty-state { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 60px; text-align: center; }
    .empty-icon { font-size: 48px; }
    .empty-state p { color: var(--text-muted); }

    .pagination { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-top: 1px solid var(--border); }
    .page-info { font-size: 13px; color: var(--text-muted); }
    .page-btns { display: flex; gap: 8px; }

    @media (max-width: 768px) {
      .page { padding: 16px; }
      .data-table th:nth-child(3), .data-table td:nth-child(3),
      .data-table th:nth-child(4), .data-table td:nth-child(4),
      .data-table th:nth-child(7), .data-table td:nth-child(7) { display: none; }
    }
  `]
})
export class ShipmentListComponent implements OnInit {
  private svc = inject(ShipmentService);
  auth = inject(AuthService);

  shipments = signal<ShipmentDto[]>([]);
  loading = signal(true);
  page = signal(1);
  totalRecords = signal(0);
  totalPages = signal(1);
  search = '';
  statusFilter: number | undefined = undefined;
  private searchTimer: any;

  statuses = [
    { val: 0, label: 'Pending' }, { val: 1, label: 'Booked' }, { val: 2, label: 'PickedUp' },
    { val: 3, label: 'InTransit' }, { val: 4, label: 'AtWarehouse' }, { val: 5, label: 'OutForDelivery' },
    { val: 6, label: 'Delivered' }, { val: 7, label: 'FailedDelivery' }, { val: 8, label: 'Cancelled' }, { val: 9, label: 'Returned' }
  ];

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    const obs = this.auth.hasRole('Customer')
      ? this.svc.getMyShipments(this.page(), 10)
      : this.auth.hasRole('Driver')
        ? this.svc.getMyDeliveries(this.page(), 10)
        : this.svc.getAll(this.page(), 10, this.search || undefined, this.statusFilter);

    obs.subscribe({
      next: (r: PagedResponse<ShipmentDto>) => {
        this.shipments.set(r.data);
        this.totalRecords.set(r.totalRecords);
        this.totalPages.set(r.totalPages);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onSearch(): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => { this.page.set(1); this.load(); }, 400);
  }

  reset(): void { this.search = ''; this.statusFilter = undefined; this.page.set(1); this.load(); }
  prevPage(): void { if (this.page() > 1) { this.page.update(p => p - 1); this.load(); } }
  nextPage(): void { if (this.page() < this.totalPages()) { this.page.update(p => p + 1); this.load(); } }

  getStatusColor(status: string): string {
    const map: Record<string, string> = { Delivered: 'green', InTransit: 'cyan', Pending: 'orange', Cancelled: 'red', FailedDelivery: 'red', Booked: 'blue', AtWarehouse: 'violet', OutForDelivery: 'cyan', PickedUp: 'blue', Returned: 'orange' };
    return map[status] ?? 'blue';
  }
}
