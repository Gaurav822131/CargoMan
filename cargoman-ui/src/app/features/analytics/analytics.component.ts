import { Component, inject, signal, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService } from '../../core/services/report.service';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule, FormsModule],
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
          <h1 class="page-title">Analytics & Reports</h1>
          <p class="page-sub">Operational intelligence and performance metrics</p>
        </div>
      </div>

      <!-- KPI Summary -->
      @if (dashboard()) {
        <div class="kpi-row">
          <div class="kpi-card glass-card">
            <span class="kpi-label">Total Active</span>
            <span class="kpi-value blue">{{ dashboard()!.totalActiveShipments }}</span>
          </div>
          <div class="kpi-card glass-card">
            <span class="kpi-label">Delivered Today</span>
            <span class="kpi-value green">{{ dashboard()!.deliveredToday }}</span>
          </div>
          <div class="kpi-card glass-card">
            <span class="kpi-label">In Transit</span>
            <span class="kpi-value cyan">{{ dashboard()!.inTransit }}</span>
          </div>
          <div class="kpi-card glass-card">
            <span class="kpi-label">Revenue (Month)</span>
            <span class="kpi-value violet">{{ dashboard()!.revenueThisMonth | currency:'INR':'symbol':'1.0-0' }}</span>
          </div>
          <div class="kpi-card glass-card">
            <span class="kpi-label">Failed Deliveries</span>
            <span class="kpi-value red">{{ dashboard()!.failedDeliveries }}</span>
          </div>
        </div>

        <!-- Charts -->
        <div class="charts-grid">
          <!-- Revenue Trend -->
          <div class="glass-card chart-card">
            <div class="chart-header">
              <h3>Revenue Trend</h3>
              <span class="chart-badge">12 months</span>
            </div>
            <div class="bar-chart">
              @for (m of dashboard()!.monthlyRevenue; track m.month) {
                <div class="bar-col">
                  <div class="bar-tooltip">{{ m.revenue | currency:'INR':'symbol':'1.0-0' }}</div>
                  <div class="bar-fill-wrap">
                    <div class="bar-fill revenue-bar" [style.height.%]="getRevenuePercent(m.revenue)"></div>
                  </div>
                  <span class="bar-label">{{ m.month | slice:0:3 }}</span>
                </div>
              }
            </div>
          </div>

          <!-- Status Donut -->
          <div class="glass-card chart-card">
            <div class="chart-header">
              <h3>Shipment Distribution</h3>
              <span class="chart-badge">Current</span>
            </div>
            <div class="donut-chart">
              <svg viewBox="0 0 120 120" class="donut-svg">
                @for (seg of donutSegments(); track seg.status; let i = $index) {
                  <circle class="donut-segment"
                    cx="60" cy="60" r="45"
                    [attr.stroke]="seg.color"
                    [attr.stroke-dasharray]="seg.dash"
                    [attr.stroke-dashoffset]="seg.offset"
                    fill="none" stroke-width="18"
                    transform="rotate(-90 60 60)" />
                }
                <text x="60" y="56" text-anchor="middle" class="donut-center-num">{{ totalShipments() }}</text>
                <text x="60" y="68" text-anchor="middle" class="donut-center-label">Total</text>
              </svg>
              <div class="donut-legend">
                @for (seg of donutSegments(); track seg.status) {
                  <div class="legend-item">
                    <span class="legend-dot" [style.background]="seg.color"></span>
                    <span class="legend-label">{{ seg.status }}</span>
                    <span class="legend-count">{{ seg.count }}</span>
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Shipment Report -->
      <div class="glass-card report-card">
        <div class="report-header">
          <h3>Shipment Report</h3>
          <div class="report-filters">
            <input [(ngModel)]="fromDate" type="date" class="form-control date-input" />
            <input [(ngModel)]="toDate" type="date" class="form-control date-input" />
            <select [(ngModel)]="reportStatus" class="filter-select">
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="InTransit">In Transit</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <button class="btn btn-primary btn-sm" (click)="loadReport()" [disabled]="loadingReport()">
              @if (loadingReport()) { <span class="spinner"></span> } Generate
            </button>
          </div>
        </div>

        @if (reportData()) {
          <div class="report-summary">
            <div class="rs-item">
              <span class="rs-label">Total Shipments</span>
              <span class="rs-val">{{ reportData()!.totalRecords }}</span>
            </div>
            <div class="rs-item">
              <span class="rs-label">Total Revenue</span>
              <span class="rs-val green">{{ reportData()!.totalRevenue | currency:'INR':'symbol':'1.0-0' }}</span>
            </div>
            <div class="rs-item">
              <span class="rs-label">Avg. Weight</span>
              <span class="rs-val">{{ reportData()!.averageWeight | number:'1.1-1' }} kg</span>
            </div>
            <div class="rs-item">
              <span class="rs-label">Delivery Rate</span>
              <span class="rs-val green">{{ reportData()!.deliveryRate | number:'1.1-1' }}%</span>
            </div>
          </div>

          @if (reportData()!.data?.length) {
            <table class="data-table">
              <thead><tr><th>Tracking #</th><th>Route</th><th>Service</th><th>Weight</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>
                @for (s of reportData()!.data; track s.id) {
                  <tr class="table-row">
                    <td><span class="tracking-num">{{ s.trackingNumber }}</span></td>
                    <td>{{ s.senderCity }} → {{ s.recipientCity }}</td>
                    <td><span class="badge badge-blue">{{ s.serviceType }}</span></td>
                    <td>{{ s.weightKg }}kg</td>
                    <td>{{ s.totalAmount | currency:'INR':'symbol':'1.0-0' }}</td>
                    <td><span class="badge" [class]="'badge-' + getStatusColor(s.status)">{{ s.status }}</span></td>
                    <td>{{ s.createdAt | date:'MMM d' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        }
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 32px; max-width: 1400px; }
    .page-header { margin-bottom: 24px; }
    .page-title { font-size: 24px; font-weight: 800; margin-bottom: 4px; }
    .page-sub { color: var(--text-muted); font-size: 14px; }

    .kpi-row { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .kpi-card { padding: 20px; display: flex; flex-direction: column; gap: 6px; }
    .kpi-label { font-size: 12px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .kpi-value { font-size: 26px; font-weight: 800; font-family: 'Poppins',sans-serif; }
    .kpi-value.blue { color: var(--accent-blue); }
    .kpi-value.green { color: var(--accent-green); }
    .kpi-value.cyan { color: var(--accent-cyan); }
    .kpi-value.violet { color: var(--accent-violet); }
    .kpi-value.red { color: var(--accent-red); }

    .charts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
    .chart-card { padding: 24px; }
    .chart-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
    .chart-header h3 { font-size: 16px; font-weight: 700; }
    .chart-badge { font-size: 11px; padding: 3px 8px; border-radius: 10px; background: rgba(99,102,241,0.15); color: var(--accent-blue); border: 1px solid rgba(99,102,241,0.2); }

    .bar-chart { display: flex; align-items: flex-end; gap: 6px; height: 160px; }
    .bar-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; position: relative; }
    .bar-col:hover .bar-tooltip { opacity: 1; }
    .bar-tooltip { position: absolute; top: -28px; left: 50%; transform: translateX(-50%); background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 6px; padding: 3px 6px; font-size: 10px; white-space: nowrap; opacity: 0; transition: var(--transition-fast); pointer-events: none; z-index: 10; }
    .bar-fill-wrap { flex: 1; width: 100%; display: flex; align-items: flex-end; }
    .revenue-bar { width: 100%; border-radius: 4px 4px 0 0; min-height: 4px; background: linear-gradient(180deg, var(--accent-blue), var(--accent-violet)); transition: height 0.8s cubic-bezier(0.4,0,0.2,1); }
    .bar-label { font-size: 10px; color: var(--text-muted); }

    .donut-chart { display: flex; align-items: center; gap: 24px; }
    .donut-svg { width: 140px; height: 140px; flex-shrink: 0; }
    .donut-segment { transition: stroke-dasharray 0.8s ease; }
    .donut-center-num { font-size: 18px; font-weight: 800; fill: var(--text-primary); font-family: 'Poppins',sans-serif; }
    .donut-center-label { font-size: 8px; fill: var(--text-muted); }
    .donut-legend { display: flex; flex-direction: column; gap: 8px; flex: 1; }
    .legend-item { display: flex; align-items: center; gap: 8px; }
    .legend-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
    .legend-label { font-size: 12px; color: var(--text-secondary); flex: 1; }
    .legend-count { font-size: 12px; font-weight: 700; color: var(--text-primary); }

    .report-card { padding: 24px; }
    .report-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; flex-wrap: wrap; gap: 12px; }
    .report-header h3 { font-size: 16px; font-weight: 700; }
    .report-filters { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    .date-input { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 8px 12px; color: var(--text-primary); font-size: 13px; outline: none; &:focus { border-color: var(--accent-blue); } }
    .filter-select { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 8px 12px; color: var(--text-primary); font-size: 14px; outline: none; cursor: pointer; }

    .report-summary { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; margin-bottom: 20px; padding: 16px; background: var(--bg-secondary); border-radius: var(--radius-md); }
    .rs-item { display: flex; flex-direction: column; gap: 4px; }
    .rs-label { font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .rs-val { font-size: 18px; font-weight: 700; color: var(--text-primary); &.green { color: var(--accent-green); } }

    .data-table { width: 100%; border-collapse: collapse; }
    .data-table thead tr { border-bottom: 1px solid var(--border); }
    .data-table th { padding: 12px 16px; text-align: left; font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .table-row { border-bottom: 1px solid rgba(255,255,255,0.04); transition: var(--transition-fast); &:hover { background: var(--bg-card-hover); } &:last-child { border-bottom: none; } }
    .data-table td { padding: 12px 16px; font-size: 13px; }
    .tracking-num { font-family: 'Poppins',sans-serif; font-weight: 700; font-size: 12px; color: var(--accent-cyan); }

    .spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }

    @media (max-width: 1024px) { .charts-grid { grid-template-columns: 1fr; } }
    @media (max-width: 640px) { .page { padding: 16px; } .kpi-row { grid-template-columns: 1fr 1fr; } }
  `]
})
export class AnalyticsComponent implements OnInit {
  private reportSvc = inject(ReportService);

  dashboard = signal<any>(null);
  reportData = signal<any>(null);
  loadingReport = signal(false);
  fromDate = '';
  toDate = '';
  reportStatus = '';

  ngOnInit(): void {
    this.reportSvc.getDashboard().subscribe(r => { if (r.succeeded) this.dashboard.set(r.data); });
  }

  loadReport(): void {
    this.loadingReport.set(true);
    this.reportSvc.getShipmentReport({ fromDate: this.fromDate || undefined, toDate: this.toDate || undefined, status: this.reportStatus || undefined, page: 1, pageSize: 20 }).subscribe({
      next: r => { this.reportData.set(r.data ?? r); this.loadingReport.set(false); },
      error: () => this.loadingReport.set(false)
    });
  }

  getRevenuePercent(rev: number): number {
    const max = Math.max(...(this.dashboard()?.monthlyRevenue?.map((m: any) => m.revenue) ?? [1]));
    return max > 0 ? (rev / max) * 100 : 0;
  }

  totalShipments(): number { return this.dashboard()?.shipmentsByStatus?.reduce((a: number, s: any) => a + s.count, 0) ?? 0; }

  donutSegments(): any[] {
    const statuses = this.dashboard()?.shipmentsByStatus ?? [];
    const total = statuses.reduce((a: number, s: any) => a + s.count, 0);
    const circumference = 2 * Math.PI * 45;
    const colors: Record<string, string> = { Delivered: '#10b981', InTransit: '#06b6d4', Pending: '#f97316', Booked: '#6366f1', AtWarehouse: '#8b5cf6', Cancelled: '#ef4444', FailedDelivery: '#ef4444', OutForDelivery: '#06b6d4', PickedUp: '#6366f1', Returned: '#f97316' };
    let offset = 0;
    return statuses.map((s: any) => {
      const pct = total > 0 ? s.count / total : 0;
      const dash = `${pct * circumference} ${circumference}`;
      const seg = { status: s.status, count: s.count, color: colors[s.status] ?? '#6366f1', dash, offset: -offset * circumference };
      offset += pct;
      return seg;
    });
  }

  getStatusColor(s: string): string { const m: Record<string, string> = { Delivered: 'green', InTransit: 'cyan', Pending: 'orange', Cancelled: 'red', FailedDelivery: 'red', Booked: 'blue', AtWarehouse: 'violet' }; return m[s] ?? 'blue'; }
}
