import { Component, inject, signal, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { WarehouseService } from '../../core/services/warehouse.service';
import { ToastService } from '../../core/services/toast.service';
import { BinDto, InventoryItemDto, CreateBinRequest, ReceiveCargoRequest, ReleaseCargoRequest, ReceiptDto } from '../../core/models/warehouse.models';
import { ApiResponse, PagedResponse } from '../../core/models/api.models';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-warehouse',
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
          <h1 class="page-title">Warehouse</h1>
          <p class="page-sub">Inventory management & bin operations</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary btn-sm" (click)="activeTab.set('inventory')" [class.active-tab]="activeTab() === 'inventory'">📦 Inventory</button>
          <button class="btn btn-secondary btn-sm" (click)="activeTab.set('bins')" [class.active-tab]="activeTab() === 'bins'">🗂️ Bins</button>
          <button class="btn btn-secondary btn-sm" (click)="activeTab.set('receipts')" [class.active-tab]="activeTab() === 'receipts'">🧾 Receipts</button>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="quick-ops glass-card">
        <div class="op-group">
          <h4>Receive Cargo</h4>
          <div class="op-row">
            <input [(ngModel)]="receiveTracking" type="text" class="form-control op-input" placeholder="Tracking number" />
            <select [(ngModel)]="receiveBinId" class="form-control op-select">
              <option value="">Select bin</option>
              @for (b of availableBins(); track b.id) {
                <option [value]="b.id">{{ b.binCode }} ({{ b.zone }}-{{ b.row }}-{{ b.level }})</option>
              }
            </select>
            <select [(ngModel)]="receiveCondition" class="form-control op-select">
              <option value="0">Good</option>
              <option value="1">Damaged</option>
              <option value="2">Partially Damaged</option>
              <option value="3">Missing</option>
            </select>
            <button class="btn btn-primary btn-sm" (click)="receiveCargo()" [disabled]="receiving()">
              @if (receiving()) { <span class="spinner"></span> } Receive
            </button>
          </div>
        </div>
        <div class="op-divider"></div>
        <div class="op-group">
          <h4>Release Cargo</h4>
          <div class="op-row">
            <input [(ngModel)]="releaseTracking" type="text" class="form-control op-input" placeholder="Tracking number" />
            <input [(ngModel)]="releaseRemarks" type="text" class="form-control op-input" placeholder="Remarks (optional)" />
            <button class="btn btn-secondary btn-sm" (click)="releaseCargo()" [disabled]="releasing()">
              @if (releasing()) { <span class="spinner"></span> } Release
            </button>
          </div>
        </div>
      </div>

      @if (activeTab() === 'inventory') {
        <div class="table-wrap glass-card">
          <div class="table-header">
            <h3>Current Inventory</h3>
            <span class="badge badge-blue">{{ inventory().length }} items</span>
          </div>
          @if (loadingInventory()) {
            <div class="table-skeleton">@for (i of [1,2,3]; track i) { <div class="sk-row"><div class="sk-cell sk-wide"></div><div class="sk-cell"></div></div> }</div>
          } @else if (inventory().length === 0) {
            <div class="empty-state"><span class="empty-icon">📦</span><p>Warehouse is empty</p></div>
          } @else {
            <table class="data-table">
              <thead><tr><th>Tracking #</th><th>Bin Location</th><th>Condition</th><th>Received By</th><th>Received At</th><th>Damage Report</th></tr></thead>
              <tbody>
                @for (item of inventory(); track item.trackingNumber) {
                  <tr class="table-row">
                    <td><span class="tracking-num">{{ item.trackingNumber }}</span></td>
                    <td><span class="bin-loc">{{ item.zone }}-{{ item.row }}-{{ item.level }} ({{ item.binCode }})</span></td>
                    <td><span class="badge" [class]="'badge-' + getConditionColor(item.condition)">{{ item.condition }}</span></td>
                    <td>{{ item.receivedByName }}</td>
                    <td>{{ item.receivedAt | date:'MMM d, h:mm a' }}</td>
                    <td><span class="badge" [class]="item.isDamageReportCreated ? 'badge-red' : 'badge-green'">{{ item.isDamageReportCreated ? 'Filed' : 'None' }}</span></td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      }

      @if (activeTab() === 'bins') {
        <div class="bins-header">
          <div class="bins-filters glass-card">
            <select [(ngModel)]="binStatusFilter" (ngModelChange)="loadBins()" class="filter-select">
              <option [ngValue]="undefined">All Statuses</option>
              <option [ngValue]="0">Available</option>
              <option [ngValue]="1">Occupied</option>
              <option [ngValue]="2">Reserved</option>
              <option [ngValue]="3">Damaged</option>
            </select>
            <button class="btn btn-primary btn-sm" (click)="showBinForm.set(true)">+ Create Bin</button>
          </div>
        </div>
        <div class="bins-grid">
          @for (bin of bins(); track bin.id) {
            <div class="bin-card glass-card" [class]="'bin-' + bin.status.toLowerCase()">
              <div class="bin-header">
                <span class="bin-code">{{ bin.binCode }}</span>
                <span class="badge" [class]="'badge-' + getBinStatusColor(bin.status)">{{ bin.status }}</span>
              </div>
              <div class="bin-location">{{ bin.zone }} · Row {{ bin.row }} · Level {{ bin.level }}</div>
              <div class="bin-capacity">
                <span>Max: {{ bin.maxWeightKg }}kg</span>
                @if (bin.currentTrackingNumber) {
                  <span class="bin-tracking">📦 {{ bin.currentTrackingNumber }}</span>
                }
              </div>
            </div>
          }
        </div>
      }

      @if (activeTab() === 'receipts') {
        <div class="table-wrap glass-card">
          <div class="table-header">
            <h3>Warehouse Receipts</h3>
          </div>
          @if (loadingReceipts()) {
            <div class="table-skeleton">@for (i of [1,2,3]; track i) { <div class="sk-row"><div class="sk-cell sk-wide"></div><div class="sk-cell"></div></div> }</div>
          } @else if (receipts().length === 0) {
            <div class="empty-state"><span class="empty-icon">🧾</span><p>No receipts yet</p></div>
          } @else {
            <table class="data-table">
              <thead><tr><th>Tracking #</th><th>Bin</th><th>Condition</th><th>Received</th><th>Released</th><th>Status</th></tr></thead>
              <tbody>
                @for (r of receipts(); track r.id) {
                  <tr class="table-row">
                    <td><span class="tracking-num">{{ r.trackingNumber }}</span></td>
                    <td>{{ r.binCode }}</td>
                    <td><span class="badge" [class]="'badge-' + getConditionColor(r.condition)">{{ r.condition }}</span></td>
                    <td>{{ r.receivedAt | date:'MMM d, h:mm a' }}</td>
                    <td>{{ r.releasedAt ? (r.releasedAt | date:'MMM d, h:mm a') : '—' }}</td>
                    <td><span class="badge" [class]="r.releasedAt ? 'badge-green' : 'badge-blue'">{{ r.releasedAt ? 'Released' : 'In Storage' }}</span></td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      }

      <!-- Create Bin Modal -->
      @if (showBinForm()) {
        <div class="modal-overlay" (click)="showBinForm.set(false)">
          <div class="modal glass-card" (click)="$event.stopPropagation()">
            <h3>Create New Bin</h3>
            <form [formGroup]="binForm" (ngSubmit)="createBin()" class="modal-form">
              <div class="form-row">
                <div class="form-group">
                  <label>Bin Code *</label>
                  <input formControlName="binCode" type="text" class="form-control" placeholder="A-01-01" />
                </div>
                <div class="form-group">
                  <label>Zone *</label>
                  <input formControlName="zone" type="text" class="form-control" placeholder="Zone A" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Row *</label>
                  <input formControlName="row" type="text" class="form-control" placeholder="01" />
                </div>
                <div class="form-group">
                  <label>Level *</label>
                  <input formControlName="level" type="text" class="form-control" placeholder="01" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Max Weight (kg)</label>
                  <input formControlName="maxWeightKg" type="number" class="form-control" placeholder="500" />
                </div>
                <div class="form-group">
                  <label>Max Volume (m³)</label>
                  <input formControlName="maxVolumeM3" type="number" class="form-control" placeholder="2.5" />
                </div>
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-ghost" (click)="showBinForm.set(false)">Cancel</button>
                <button type="submit" class="btn btn-primary" [disabled]="savingBin()">
                  @if (savingBin()) { <span class="spinner"></span> } Create Bin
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
    .header-actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .active-tab { background: linear-gradient(135deg, rgba(99,102,241,0.2), rgba(6,182,212,0.1)) !important; border-color: rgba(99,102,241,0.3) !important; color: var(--accent-blue) !important; }

    .quick-ops { padding: 20px 24px; margin-bottom: 20px; display: flex; gap: 24px; flex-wrap: wrap; align-items: flex-start; }
    .op-group { flex: 1; min-width: 300px; }
    .op-group h4 { font-size: 13px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px; }
    .op-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .op-input { flex: 1; min-width: 140px; }
    .op-select { min-width: 140px; }
    .op-divider { width: 1px; background: var(--border); align-self: stretch; }

    .table-wrap { overflow: hidden; margin-bottom: 20px; }
    .table-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid var(--border); }
    .table-header h3 { font-size: 15px; font-weight: 700; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table thead tr { border-bottom: 1px solid var(--border); }
    .data-table th { padding: 12px 16px; text-align: left; font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .table-row { border-bottom: 1px solid rgba(255,255,255,0.04); transition: var(--transition-fast); &:hover { background: var(--bg-card-hover); } &:last-child { border-bottom: none; } }
    .data-table td { padding: 14px 16px; font-size: 14px; }
    .tracking-num { font-family: 'Poppins',sans-serif; font-weight: 700; font-size: 13px; color: var(--accent-cyan); }
    .bin-loc { font-size: 13px; color: var(--text-secondary); }

    .bins-header { margin-bottom: 16px; }
    .bins-filters { display: flex; align-items: center; gap: 12px; padding: 12px 16px; }
    .filter-select { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 8px 12px; color: var(--text-primary); font-size: 14px; outline: none; cursor: pointer; }
    .bins-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; margin-bottom: 20px; }
    .bin-card { padding: 16px; }
    .bin-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
    .bin-code { font-weight: 800; font-size: 16px; font-family: 'Poppins',sans-serif; color: var(--text-primary); }
    .bin-location { font-size: 12px; color: var(--text-muted); margin-bottom: 8px; }
    .bin-capacity { font-size: 12px; color: var(--text-secondary); display: flex; flex-direction: column; gap: 2px; }
    .bin-tracking { color: var(--accent-cyan); font-size: 11px; }
    .bin-available { border-color: rgba(16,185,129,0.2); }
    .bin-occupied { border-color: rgba(99,102,241,0.2); }
    .bin-reserved { border-color: rgba(249,115,22,0.2); }
    .bin-damaged { border-color: rgba(239,68,68,0.2); }

    .table-skeleton { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .sk-row { display: flex; gap: 16px; align-items: center; }
    .sk-cell { height: 16px; border-radius: 4px; background: linear-gradient(90deg, var(--bg-card) 25%, rgba(255,255,255,0.05) 50%, var(--bg-card) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; flex: 1; }
    .sk-wide { flex: 2; }
    @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

    .empty-state { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 60px; text-align: center; }
    .empty-icon { font-size: 48px; }
    .empty-state p { color: var(--text-muted); }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; }
    .modal { padding: 32px; width: 100%; max-width: 480px; }
    .modal h3 { font-size: 18px; font-weight: 700; margin-bottom: 20px; }
    .modal-form { display: flex; flex-direction: column; gap: 16px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .form-group label { display: block; font-size: 12px; font-weight: 600; color: var(--text-secondary); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }
    .spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }

    @media (max-width: 768px) { .page { padding: 16px; } .quick-ops { flex-direction: column; } .op-divider { display: none; } }
  `]
})
export class WarehouseComponent implements OnInit {
  private svc = inject(WarehouseService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  inventory = signal<InventoryItemDto[]>([]);
  bins = signal<BinDto[]>([]);
  availableBins = signal<BinDto[]>([]);
  receipts = signal<any[]>([]);
  loadingInventory = signal(true);
  loadingReceipts = signal(false);
  receiving = signal(false);
  releasing = signal(false);
  savingBin = signal(false);
  activeTab = signal<'inventory' | 'bins' | 'receipts'>('inventory');
  showBinForm = signal(false);
  binStatusFilter: number | undefined = undefined;

  receiveTracking = '';
  receiveBinId = '';
  receiveCondition = 0;
  releaseTracking = '';
  releaseRemarks = '';

  binForm = this.fb.group({
    binCode: ['', Validators.required],
    zone: ['', Validators.required],
    row: ['', Validators.required],
    level: ['', Validators.required],
    maxWeightKg: [null as number | null],
    maxVolumeM3: [null as number | null],
  });

  ngOnInit(): void {
    this.loadInventory();
    this.loadBins();
    this.svc.getAvailableBins().subscribe((r: ApiResponse<BinDto[]>) => { if (r.succeeded) this.availableBins.set(r.data); });
  }

  loadInventory(): void {
    this.loadingInventory.set(true);
    this.svc.getInventory().subscribe({ 
      next: (r: ApiResponse<InventoryItemDto[]>) => { if (r.succeeded) this.inventory.set(r.data); this.loadingInventory.set(false); }, 
      error: () => this.loadingInventory.set(false) 
    });
  }

  loadBins(): void {
    this.svc.getBins(1, 50, this.binStatusFilter).subscribe((r: PagedResponse<BinDto>) => { this.bins.set(r.data); });
  }

  loadReceipts(): void {
    this.loadingReceipts.set(true);
    this.svc.getReceipts(1, 20).subscribe({ 
      next: (r: PagedResponse<ReceiptDto>) => { this.receipts.set(r.data); this.loadingReceipts.set(false); }, 
      error: () => this.loadingReceipts.set(false) 
    });
  }

  receiveCargo(): void {
    if (!this.receiveTracking || !this.receiveBinId) { this.toast.error('Enter tracking number and select a bin.'); return; }
    this.receiving.set(true);
    const req: ReceiveCargoRequest = { trackingNumber: this.receiveTracking, binId: this.receiveBinId, condition: +this.receiveCondition };
    this.svc.receiveCargo(req).subscribe({
      next: (r: ApiResponse<ReceiptDto>) => {
        if (r.succeeded) { this.toast.success('Cargo received.'); this.receiveTracking = ''; this.receiveBinId = ''; this.loadInventory(); }
        else this.toast.error(r.message);
        this.receiving.set(false);
      },
      error: (err: any) => { this.toast.error(err.error?.message ?? 'Failed.'); this.receiving.set(false); }
    });
  }

  releaseCargo(): void {
    if (!this.releaseTracking) { this.toast.error('Enter tracking number.'); return; }
    this.releasing.set(true);
    const req: ReleaseCargoRequest = { trackingNumber: this.releaseTracking, remarks: this.releaseRemarks };
    this.svc.releaseCargo(req).subscribe({
      next: (r: ApiResponse<ReceiptDto>) => {
        if (r.succeeded) { this.toast.success('Cargo released.'); this.releaseTracking = ''; this.releaseRemarks = ''; this.loadInventory(); }
        else this.toast.error(r.message);
        this.releasing.set(false);
      },
      error: (err: any) => { this.toast.error(err.error?.message ?? 'Failed.'); this.releasing.set(false); }
    });
  }

  createBin(): void {
    if (this.binForm.invalid) { this.binForm.markAllAsTouched(); return; }
    this.savingBin.set(true);
    this.svc.createBin(this.binForm.value as CreateBinRequest).subscribe({
      next: (r: ApiResponse<BinDto>) => {
        if (r.succeeded) { this.toast.success('Bin created.'); this.showBinForm.set(false); this.binForm.reset(); this.loadBins(); }
        else this.toast.error(r.message);
        this.savingBin.set(false);
      },
      error: (err: any) => { this.toast.error(err.error?.message ?? 'Failed.'); this.savingBin.set(false); }
    });
  }

  getConditionColor(c: string): string { const m: Record<string, string> = { Good: 'green', Damaged: 'red', PartiallyDamaged: 'orange', Missing: 'red' }; return m[c] ?? 'blue'; }
  getBinStatusColor(s: string): string { const m: Record<string, string> = { Available: 'green', Occupied: 'blue', Reserved: 'orange', Damaged: 'red' }; return m[s] ?? 'blue'; }
}
