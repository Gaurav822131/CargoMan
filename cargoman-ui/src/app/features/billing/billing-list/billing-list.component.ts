import { Component, inject, signal, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { BillingService } from '../../../core/services/billing.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { InvoiceDto, GenerateInvoiceRequest } from '../../../core/models/billing.models';
import { PagedResponse, ApiResponse } from '../../../core/models/api.models';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-billing-list',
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
          <h1 class="page-title">Billing & Invoices</h1>
          <p class="page-sub">{{ totalRecords() }} total invoices</p>
        </div>
        <div class="header-actions">
          @if (auth.hasRole('SuperAdmin', 'FinanceOfficer', 'OperationsManager')) {
            <button class="btn btn-primary" (click)="showGenerate.set(true)">+ Generate Invoice</button>
          }
        </div>
      </div>

      <!-- Filters -->
      <div class="filters glass-card">
        <select [(ngModel)]="statusFilter" (ngModelChange)="load()" class="filter-select">
          <option [ngValue]="undefined">All Statuses</option>
          <option [ngValue]="0">Draft</option>
          <option [ngValue]="1">Sent</option>
          <option [ngValue]="2">Partially Paid</option>
          <option [ngValue]="3">Paid</option>
          <option [ngValue]="4">Overdue</option>
          <option [ngValue]="5">Cancelled</option>
        </select>
      </div>

      <!-- Table -->
      <div class="table-wrap glass-card">
        @if (loading()) {
          <div class="table-skeleton">
            @for (i of [1,2,3,4,5]; track i) {
              <div class="sk-row"><div class="sk-cell sk-wide"></div><div class="sk-cell"></div><div class="sk-cell"></div></div>
            }
          </div>
        } @else if (invoices().length === 0) {
          <div class="empty-state"><span class="empty-icon">🧾</span><p>No invoices found</p></div>
        } @else {
          <table class="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Tracking #</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Status</th>
                <th>Due Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (inv of invoices(); track inv.id) {
                <tr class="table-row">
                  <td><span class="invoice-num">{{ inv.invoiceNumber }}</span></td>
                  <td><span class="tracking-num">{{ inv.trackingNumber }}</span></td>
                  <td>
                    <div class="customer-cell">
                      <span class="customer-name">{{ inv.customerName }}</span>
                      <span class="customer-email">{{ inv.customerEmail }}</span>
                    </div>
                  </td>
                  <td><span class="amount">{{ inv.totalAmount | currency:'INR':'symbol':'1.0-0' }}</span></td>
                  <td><span class="paid">{{ inv.paidAmount | currency:'INR':'symbol':'1.0-0' }}</span></td>
                  <td><span class="balance" [class.balance-due]="inv.balanceAmount > 0">{{ inv.balanceAmount | currency:'INR':'symbol':'1.0-0' }}</span></td>
                  <td><span class="badge" [class]="'badge-' + getStatusColor(inv.status)">{{ inv.status }}</span></td>
                  <td><span class="date-cell" [class.overdue]="isOverdue(inv.dueDate)">{{ inv.dueDate | date:'MMM d, y' }}</span></td>
                  <td>
                    <div class="row-actions">
                      <button class="btn btn-ghost btn-xs" (click)="viewInvoice(inv)">View</button>
                      <button class="btn btn-ghost btn-xs" (click)="downloadPdf(inv.id)" [disabled]="downloadingId() === inv.id">
                        @if (downloadingId() === inv.id) { ⏳ } @else { PDF }
                      </button>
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

      <!-- Generate Invoice Modal -->
      @if (showGenerate()) {
        <div class="modal-overlay" (click)="showGenerate.set(false)">
          <div class="modal glass-card" (click)="$event.stopPropagation()">
            <h3>Generate Invoice</h3>
            <p class="modal-desc">Enter the tracking number. All details are auto-fetched from the shipment.</p>
            <form [formGroup]="genForm" (ngSubmit)="generateInvoice()" class="modal-form">
              <div class="form-group">
                <label>Tracking Number *</label>
                <input formControlName="trackingNumber" type="text" class="form-control" placeholder="CGO-2025-XXXXX" />
              </div>
              <div class="form-group">
                <label>Payment Terms (days)</label>
                <input formControlName="paymentTermsDays" type="number" class="form-control" placeholder="30" />
              </div>
              <div class="form-group">
                <label>Notes</label>
                <input formControlName="notes" type="text" class="form-control" placeholder="Optional notes" />
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-ghost" (click)="showGenerate.set(false)">Cancel</button>
                <button type="submit" class="btn btn-primary" [disabled]="generating()">
                  @if (generating()) { <span class="spinner"></span> } Generate
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Invoice Detail Modal -->
      @if (selectedInvoice()) {
        <div class="modal-overlay" (click)="selectedInvoice.set(null)">
          <div class="modal modal-lg glass-card" (click)="$event.stopPropagation()">
            <div class="invoice-header">
              <div>
                <h3>{{ selectedInvoice()!.invoiceNumber }}</h3>
                <span class="badge" [class]="'badge-' + getStatusColor(selectedInvoice()!.status)">{{ selectedInvoice()!.status }}</span>
              </div>
              <button class="btn btn-ghost btn-sm" (click)="selectedInvoice.set(null)">✕</button>
            </div>

            <div class="invoice-meta">
              <div class="meta-item"><span class="meta-label">Customer</span><span>{{ selectedInvoice()!.customerName }}</span></div>
              <div class="meta-item"><span class="meta-label">Tracking</span><span class="tracking-num">{{ selectedInvoice()!.trackingNumber }}</span></div>
              <div class="meta-item"><span class="meta-label">Invoice Date</span><span>{{ selectedInvoice()!.invoiceDate | date:'mediumDate' }}</span></div>
              <div class="meta-item"><span class="meta-label">Due Date</span><span>{{ selectedInvoice()!.dueDate | date:'mediumDate' }}</span></div>
            </div>

            @if (selectedInvoice()!.breakdown) {
              <div class="breakdown">
                <h4>Breakdown</h4>
                <div class="breakdown-rows">
                  <div class="br-row"><span>Base Freight</span><span>{{ selectedInvoice()!.breakdown.baseFreight | currency:'INR':'symbol':'1.0-0' }}</span></div>
                  <div class="br-row"><span>Fuel Surcharge</span><span>{{ selectedInvoice()!.breakdown.fuelSurcharge | currency:'INR':'symbol':'1.0-0' }}</span></div>
                  <div class="br-row"><span>Cargo Surcharge</span><span>{{ selectedInvoice()!.breakdown.cargoSurcharge | currency:'INR':'symbol':'1.0-0' }}</span></div>
                  <div class="br-row"><span>Insurance</span><span>{{ selectedInvoice()!.breakdown.insuranceAmount | currency:'INR':'symbol':'1.0-0' }}</span></div>
                  <div class="br-row"><span>Handling Fee</span><span>{{ selectedInvoice()!.breakdown.handlingFee | currency:'INR':'symbol':'1.0-0' }}</span></div>
                  <div class="br-row subtotal"><span>Subtotal</span><span>{{ selectedInvoice()!.breakdown.subtotal | currency:'INR':'symbol':'1.0-0' }}</span></div>
                  <div class="br-row"><span>Tax ({{ selectedInvoice()!.breakdown.taxRate }}%)</span><span>{{ selectedInvoice()!.breakdown.taxAmount | currency:'INR':'symbol':'1.0-0' }}</span></div>
                  <div class="br-row total"><span>Total</span><span>{{ selectedInvoice()!.breakdown.totalAmount | currency:'INR':'symbol':'1.0-0' }}</span></div>
                </div>
              </div>
            }

            <div class="invoice-summary">
              <div class="summary-item"><span>Total</span><span class="amount">{{ selectedInvoice()!.totalAmount | currency:'INR':'symbol':'1.0-0' }}</span></div>
              <div class="summary-item"><span>Paid</span><span class="paid">{{ selectedInvoice()!.paidAmount | currency:'INR':'symbol':'1.0-0' }}</span></div>
              <div class="summary-item"><span>Balance</span><span class="balance-due">{{ selectedInvoice()!.balanceAmount | currency:'INR':'symbol':'1.0-0' }}</span></div>
            </div>

            @if (selectedInvoice()!.balanceAmount > 0 && selectedInvoice()!.status !== 'Cancelled') {
              <div class="pay-section">
                <h4>Record Payment</h4>
                <div class="pay-row">
                  <select [(ngModel)]="payMethod" class="form-control">
                    <option value="0">Cash</option><option value="1">Bank Transfer</option>
                    <option value="2">Cheque</option><option value="3">Online</option>
                  </select>
                  <input [(ngModel)]="payRef" type="text" class="form-control" placeholder="Reference number" />
                  <button class="btn btn-primary btn-sm" (click)="payOffline()" [disabled]="paying()">
                    @if (paying()) { <span class="spinner"></span> } Record Payment
                  </button>
                </div>
              </div>
            }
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
    .header-actions { display: flex; gap: 10px; }

    .filters { display: flex; gap: 12px; padding: 16px 20px; margin-bottom: 16px; }
    .filter-select { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 8px 12px; color: var(--text-primary); font-size: 14px; outline: none; cursor: pointer; &:focus { border-color: var(--accent-blue); } }

    .table-wrap { overflow: hidden; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table thead tr { border-bottom: 1px solid var(--border); }
    .data-table th { padding: 12px 16px; text-align: left; font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .table-row { border-bottom: 1px solid rgba(255,255,255,0.04); transition: var(--transition-fast); &:hover { background: var(--bg-card-hover); } &:last-child { border-bottom: none; } }
    .data-table td { padding: 14px 16px; font-size: 14px; }

    .invoice-num { font-family: 'Poppins',sans-serif; font-weight: 700; font-size: 13px; color: var(--accent-violet); }
    .tracking-num { font-family: 'Poppins',sans-serif; font-weight: 700; font-size: 13px; color: var(--accent-cyan); }
    .customer-cell { display: flex; flex-direction: column; gap: 2px; }
    .customer-name { font-weight: 600; color: var(--text-primary); font-size: 14px; }
    .customer-email { font-size: 12px; color: var(--text-muted); }
    .amount { font-weight: 700; color: var(--text-primary); }
    .paid { font-weight: 700; color: var(--accent-green); }
    .balance { font-weight: 700; color: var(--text-muted); &.balance-due { color: var(--accent-orange); } }
    .date-cell { font-size: 12px; color: var(--text-secondary); &.overdue { color: var(--accent-red); } }
    .row-actions { display: flex; gap: 6px; }

    .table-skeleton { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .sk-row { display: flex; gap: 16px; align-items: center; }
    .sk-cell { height: 16px; border-radius: 4px; background: linear-gradient(90deg, var(--bg-card) 25%, rgba(255,255,255,0.05) 50%, var(--bg-card) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; flex: 1; }
    .sk-wide { flex: 2; }
    @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

    .empty-state { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 60px; text-align: center; }
    .empty-icon { font-size: 48px; }
    .empty-state p { color: var(--text-muted); }

    .pagination { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-top: 1px solid var(--border); }
    .page-info { font-size: 13px; color: var(--text-muted); }
    .page-btns { display: flex; gap: 8px; }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; overflow-y: auto; }
    .modal { padding: 32px; width: 100%; max-width: 480px; }
    .modal-lg { max-width: 600px; }
    .modal h3 { font-size: 18px; font-weight: 700; margin-bottom: 8px; }
    .modal-desc { color: var(--text-muted); font-size: 13px; margin-bottom: 20px; }
    .modal-form { display: flex; flex-direction: column; gap: 16px; }
    .form-group label { display: block; font-size: 12px; font-weight: 600; color: var(--text-secondary); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }
    .spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }

    .invoice-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; }
    .invoice-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; padding: 16px; background: var(--bg-secondary); border-radius: var(--radius-md); }
    .meta-item { display: flex; flex-direction: column; gap: 2px; }
    .meta-label { font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }

    .breakdown { margin-bottom: 20px; }
    .breakdown h4 { font-size: 14px; font-weight: 700; margin-bottom: 12px; }
    .breakdown-rows { display: flex; flex-direction: column; gap: 6px; }
    .br-row { display: flex; justify-content: space-between; font-size: 13px; color: var(--text-secondary); padding: 4px 0; }
    .br-row.subtotal { border-top: 1px solid var(--border); padding-top: 8px; color: var(--text-primary); font-weight: 600; }
    .br-row.total { border-top: 2px solid var(--border); padding-top: 8px; color: var(--accent-green); font-weight: 800; font-size: 15px; }

    .invoice-summary { display: flex; gap: 20px; padding: 16px; background: var(--bg-secondary); border-radius: var(--radius-md); margin-bottom: 20px; }
    .summary-item { display: flex; flex-direction: column; gap: 4px; }
    .summary-item span:first-child { font-size: 11px; color: var(--text-muted); text-transform: uppercase; }
    .balance-due { color: var(--accent-orange); font-weight: 700; }

    .pay-section h4 { font-size: 14px; font-weight: 700; margin-bottom: 12px; }
    .pay-row { display: flex; gap: 8px; flex-wrap: wrap; }
    .pay-row .form-control { flex: 1; min-width: 120px; }

    @media (max-width: 768px) { .page { padding: 16px; } .invoice-meta { grid-template-columns: 1fr; } }
  `]
})
export class BillingListComponent implements OnInit {
  private svc = inject(BillingService);
  auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  invoices = signal<InvoiceDto[]>([]);
  loading = signal(true);
  generating = signal(false);
  paying = signal(false);
  downloadingId = signal<string | null>(null);
  page = signal(1);
  totalRecords = signal(0);
  totalPages = signal(1);
  statusFilter: number | undefined = undefined;
  showGenerate = signal(false);
  selectedInvoice = signal<InvoiceDto | null>(null);
  payMethod = 0;
  payRef = '';

  genForm = this.fb.group({
    trackingNumber: ['', Validators.required],
    paymentTermsDays: [30],
    notes: [''],
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    const obs = this.auth.hasRole('Customer')
      ? this.svc.getMyInvoices(this.page(), 10)
      : this.svc.getAll(this.page(), 10, this.statusFilter);
    obs.subscribe({
      next: (r: PagedResponse<InvoiceDto>) => { this.invoices.set(r.data); this.totalRecords.set(r.totalRecords); this.totalPages.set(r.totalPages); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  prevPage(): void { if (this.page() > 1) { this.page.update(p => p - 1); this.load(); } }
  nextPage(): void { if (this.page() < this.totalPages()) { this.page.update(p => p + 1); this.load(); } }

  viewInvoice(inv: InvoiceDto): void { this.selectedInvoice.set(inv); }

  generateInvoice(): void {
    if (this.genForm.invalid) return;
    this.generating.set(true);
    this.svc.generate(this.genForm.value as GenerateInvoiceRequest).subscribe({
      next: (r: ApiResponse<InvoiceDto>) => {
        if (r.succeeded) { this.toast.success('Invoice generated.'); this.showGenerate.set(false); this.genForm.reset({ paymentTermsDays: 30 }); this.load(); }
        else this.toast.error(r.message);
        this.generating.set(false);
      },
      error: (err: any) => { this.toast.error(err.error?.message ?? 'Failed.'); this.generating.set(false); }
    });
  }

  payOffline(): void {
    const inv = this.selectedInvoice();
    if (!inv) return;
    this.paying.set(true);
    this.svc.payOffline({ trackingNumber: inv.trackingNumber, method: +this.payMethod, referenceNumber: this.payRef }).subscribe({
      next: (r: ApiResponse<string>) => {
        if (r.succeeded) { this.toast.success('Payment recorded.'); this.selectedInvoice.set(null); this.load(); }
        else this.toast.error(r.message);
        this.paying.set(false);
      },
      error: (err: any) => { this.toast.error(err.error?.message ?? 'Failed.'); this.paying.set(false); }
    });
  }

  downloadPdf(id: string): void {
    this.downloadingId.set(id);
    this.svc.downloadPdf(id).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `invoice-${id}.pdf`; a.click();
        URL.revokeObjectURL(url);
        this.downloadingId.set(null);
      },
      error: () => { this.toast.error('Failed to download PDF.'); this.downloadingId.set(null); }
    });
  }

  getStatusColor(s: string): string { const m: Record<string, string> = { Draft: 'blue', Sent: 'cyan', PartiallyPaid: 'orange', Paid: 'green', Overdue: 'red', Cancelled: 'red' }; return m[s] ?? 'blue'; }
  isOverdue(dueDate: string): boolean { return new Date(dueDate) < new Date(); }
}
