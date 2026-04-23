import { Component, inject, signal, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { interval, Subscription } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';
import { ReportService } from '../../core/services/report.service';
import { AuthService } from '../../core/services/auth.service';
import { DashboardSummaryDto, ApiResponse } from '../../core/models/api.models';
import { trigger, transition, style, animate, stagger, query } from '@angular/animations';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('staggerIn', [
      transition(':enter', [
        query('.stat-card', [
          style({ opacity: 0, transform: 'translateY(24px)' }),
          stagger(80, [animate('400ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' }))])
        ], { optional: true })
      ])
    ]),
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('500ms 200ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <div class="dashboard">
      <!-- Header -->
      <div class="page-header" [@fadeUp]>
        <div>
          <h1 class="page-title">Operations Dashboard</h1>
          <p class="page-sub">Real-time logistics intelligence · Auto-refreshes every 60s</p>
        </div>
        <div class="header-actions">
          <span class="live-badge">
            <span class="live-dot"></span> LIVE
          </span>
          <a routerLink="/analytics" class="btn btn-secondary btn-sm">View Analytics →</a>
        </div>
      </div>

      @if (loading()) {
        <div class="skeleton-grid" [@staggerIn]>
          @for (i of [1,2,3,4,5,6,7,8]; track i) {
            <div class="stat-card skeleton-card">
              <div class="sk-line sk-short"></div>
              <div class="sk-line sk-tall"></div>
              <div class="sk-line sk-medium"></div>
            </div>
          }
        </div>
      } @else if (data()) {
        <!-- KPI Grid -->
        <div class="stats-grid" [@staggerIn]>
          <div class="stat-card accent-blue">
            <div class="stat-icon">📦</div>
            <div class="stat-body">
              <span class="stat-label">Active Shipments</span>
              <span class="stat-value">{{ data()!.totalActiveShipments | number }}</span>
              <span class="stat-delta positive">+{{ data()!.totalShipmentsToday }} today</span>
            </div>
            <div class="stat-glow"></div>
          </div>

          <div class="stat-card accent-green">
            <div class="stat-icon">✅</div>
            <div class="stat-body">
              <span class="stat-label">Delivered Today</span>
              <span class="stat-value">{{ data()!.deliveredToday | number }}</span>
              <span class="stat-delta positive">On track</span>
            </div>
            <div class="stat-glow"></div>
          </div>

          <div class="stat-card accent-cyan">
            <div class="stat-icon">🚛</div>
            <div class="stat-body">
              <span class="stat-label">In Transit</span>
              <span class="stat-value">{{ data()!.inTransit | number }}</span>
              <span class="stat-delta">Moving now</span>
            </div>
            <div class="stat-glow"></div>
          </div>

          <div class="stat-card accent-violet">
            <div class="stat-icon">🏭</div>
            <div class="stat-body">
              <span class="stat-label">At Warehouse</span>
              <span class="stat-value">{{ data()!.atWarehouse | number }}</span>
              <span class="stat-delta">Awaiting dispatch</span>
            </div>
            <div class="stat-glow"></div>
          </div>

          <div class="stat-card accent-orange">
            <div class="stat-icon">⏳</div>
            <div class="stat-body">
              <span class="stat-label">Pending Pickups</span>
              <span class="stat-value">{{ data()!.pendingPickups | number }}</span>
              <span class="stat-delta warning">Needs attention</span>
            </div>
            <div class="stat-glow"></div>
          </div>

          <div class="stat-card accent-red">
            <div class="stat-icon">⚠️</div>
            <div class="stat-body">
              <span class="stat-label">Failed Deliveries</span>
              <span class="stat-value">{{ data()!.failedDeliveries | number }}</span>
              <span class="stat-delta danger">Requires action</span>
            </div>
            <div class="stat-glow"></div>
          </div>

          <div class="stat-card accent-green wide">
            <div class="stat-icon">💰</div>
            <div class="stat-body">
              <span class="stat-label">Revenue This Month</span>
              <span class="stat-value">{{ data()!.revenueThisMonth | currency:'INR':'symbol':'1.0-0' }}</span>
              <span class="stat-delta positive">{{ data()!.revenueToday | currency:'INR':'symbol':'1.0-0' }} today</span>
            </div>
            <div class="stat-glow"></div>
          </div>
        </div>

        <!-- Charts Row -->
        <div class="charts-row" [@fadeUp]>
          <!-- Status Distribution -->
          <div class="glass-card chart-card">
            <div class="card-header">
              <h3>Shipment Status</h3>
              <span class="card-badge">Live</span>
            </div>
            <div class="status-bars">
              @for (s of data()!.shipmentsByStatus; track s.status) {
                <div class="status-bar-row">
                  <span class="status-label">{{ s.status }}</span>
                  <div class="bar-track">
                    <div class="bar-fill" [style.width.%]="getPercent(s.count)"
                         [class]="'bar-' + getStatusColor(s.status)"></div>
                  </div>
                  <span class="bar-count">{{ s.count }}</span>
                </div>
              }
            </div>
          </div>

          <!-- Monthly Revenue -->
          <div class="glass-card chart-card">
            <div class="card-header">
              <h3>Monthly Revenue</h3>
              <span class="card-badge">6 months</span>
            </div>
            <div class="revenue-chart">
              @for (m of lastSixMonths(); track m.month) {
                <div class="rev-col">
                  <div class="rev-bar-wrap">
                    <div class="rev-bar" [style.height.%]="getRevenuePercent(m.revenue)"
                         [title]="m.revenue | currency:'INR':'symbol':'1.0-0'">
                      <div class="rev-glow"></div>
                    </div>
                  </div>
                  <span class="rev-label">{{ m.month | slice:0:3 }}</span>
                  <span class="rev-count">{{ m.shipmentCount }}</span>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="quick-actions" [@fadeUp]>
          <h3 class="section-title">Quick Actions</h3>
          <div class="action-grid">
            <a routerLink="/shipments/new" class="action-card">
              <span class="action-icon">➕</span>
              <span class="action-label">New Shipment</span>
            </a>
            <a routerLink="/shipments" class="action-card">
              <span class="action-icon">📋</span>
              <span class="action-label">All Shipments</span>
            </a>
            <a routerLink="/fleet" class="action-card">
              <span class="action-icon">🗺️</span>
              <span class="action-label">Live Fleet</span>
            </a>
            <a routerLink="/billing" class="action-card">
              <span class="action-icon">🧾</span>
              <span class="action-label">Billing</span>
            </a>
            <a routerLink="/warehouse" class="action-card">
              <span class="action-icon">🏭</span>
              <span class="action-label">Warehouse</span>
            </a>
            <a routerLink="/analytics" class="action-card">
              <span class="action-icon">📊</span>
              <span class="action-label">Analytics</span>
            </a>
          </div>
        </div>
      } @else {
        <!-- Empty/Error State -->
        <div class="empty-state" [@fadeUp]>
          <div class="empty-icon">📊</div>
          <h3>No Dashboard Data Available</h3>
          <p>Unable to load dashboard statistics. This could be because:</p>
          <ul class="empty-reasons">
            <li>The backend services are not running</li>
            <li>There's no data in the system yet</li>
            <li>You don't have permission to view this data</li>
          </ul>
          <div class="empty-actions">
            <button class="btn btn-primary" (click)="retry()">🔄 Retry</button>
            <a routerLink="/shipments/new" class="btn btn-secondary">+ Create First Shipment</a>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .dashboard { padding: 32px; max-width: 1400px; }

    .page-header {
      display: flex; align-items: flex-start; justify-content: space-between;
      margin-bottom: 32px; gap: 16px; flex-wrap: wrap;
    }
    .page-title { font-size: 28px; font-weight: 800; margin-bottom: 4px; }
    .page-sub { color: var(--text-muted); font-size: 14px; }
    .header-actions { display: flex; align-items: center; gap: 12px; }
    .live-badge {
      display: flex; align-items: center; gap: 6px;
      padding: 6px 12px; border-radius: 20px;
      background: rgba(16,185,129,0.1); border: 1px solid rgba(16,185,129,0.3);
      color: var(--accent-green); font-size: 11px; font-weight: 700; letter-spacing: 0.1em;
    }
    .live-dot {
      width: 6px; height: 6px; border-radius: 50%; background: var(--accent-green);
      animation: pulse-glow 1.5s ease-in-out infinite;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 16px; margin-bottom: 24px;
    }
    .stat-card {
      position: relative; overflow: hidden;
      background: var(--bg-card); border: 1px solid var(--border);
      border-radius: var(--radius-lg); padding: 20px;
      display: flex; align-items: center; gap: 16px;
      transition: var(--transition); cursor: default;
      &:hover { transform: translateY(-3px); }
      &.wide { grid-column: span 2; }
    }
    .stat-icon { font-size: 28px; flex-shrink: 0; }
    .stat-body { display: flex; flex-direction: column; gap: 2px; flex: 1; }
    .stat-label { font-size: 12px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .stat-value { font-size: 28px; font-weight: 800; font-family: 'Poppins',sans-serif; line-height: 1.1; }
    .stat-delta { font-size: 12px; font-weight: 500;
      &.positive { color: var(--accent-green); }
      &.warning { color: var(--accent-orange); }
      &.danger { color: var(--accent-red); }
      color: var(--text-muted);
    }
    .stat-glow {
      position: absolute; right: -20px; top: -20px;
      width: 80px; height: 80px; border-radius: 50%; opacity: 0.08; filter: blur(20px);
    }
    .accent-blue  { border-color: rgba(99,102,241,0.2);  .stat-glow { background: var(--accent-blue); } .stat-value { color: var(--accent-blue); } }
    .accent-green { border-color: rgba(16,185,129,0.2);  .stat-glow { background: var(--accent-green); } .stat-value { color: var(--accent-green); } }
    .accent-cyan  { border-color: rgba(6,182,212,0.2);   .stat-glow { background: var(--accent-cyan); } .stat-value { color: var(--accent-cyan); } }
    .accent-violet{ border-color: rgba(139,92,246,0.2);  .stat-glow { background: var(--accent-violet); } .stat-value { color: var(--accent-violet); } }
    .accent-orange{ border-color: rgba(249,115,22,0.2);  .stat-glow { background: var(--accent-orange); } .stat-value { color: var(--accent-orange); } }
    .accent-red   { border-color: rgba(239,68,68,0.2);   .stat-glow { background: var(--accent-red); } .stat-value { color: var(--accent-red); } }

    .skeleton-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .skeleton-card { padding: 20px; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); }
    .sk-line { border-radius: 4px; background: linear-gradient(90deg, var(--bg-card) 25%, rgba(255,255,255,0.05) 50%, var(--bg-card) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; margin-bottom: 10px; }
    .sk-short { height: 12px; width: 60%; }
    .sk-tall  { height: 36px; width: 80%; }
    .sk-medium{ height: 12px; width: 40%; }
    @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

    .charts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
    .chart-card { padding: 24px; }
    .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
    .card-header h3 { font-size: 16px; font-weight: 700; }
    .card-badge { font-size: 11px; padding: 3px 8px; border-radius: 10px; background: rgba(99,102,241,0.15); color: var(--accent-blue); border: 1px solid rgba(99,102,241,0.2); }

    .status-bars { display: flex; flex-direction: column; gap: 10px; }
    .status-bar-row { display: flex; align-items: center; gap: 10px; }
    .status-label { font-size: 12px; color: var(--text-secondary); width: 110px; flex-shrink: 0; }
    .bar-track { flex: 1; height: 6px; background: var(--bg-secondary); border-radius: 3px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 3px; transition: width 0.8s cubic-bezier(0.4,0,0.2,1); }
    .bar-blue   { background: linear-gradient(90deg, var(--accent-blue), var(--accent-cyan)); }
    .bar-green  { background: linear-gradient(90deg, var(--accent-green), #34d399); }
    .bar-cyan   { background: linear-gradient(90deg, var(--accent-cyan), #67e8f9); }
    .bar-orange { background: linear-gradient(90deg, var(--accent-orange), #fb923c); }
    .bar-red    { background: linear-gradient(90deg, var(--accent-red), #f87171); }
    .bar-violet { background: linear-gradient(90deg, var(--accent-violet), #a78bfa); }
    .bar-count  { font-size: 12px; font-weight: 700; color: var(--text-primary); width: 30px; text-align: right; }

    .revenue-chart { display: flex; align-items: flex-end; gap: 8px; height: 140px; }
    .rev-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; }
    .rev-bar-wrap { flex: 1; width: 100%; display: flex; align-items: flex-end; }
    .rev-bar {
      width: 100%; border-radius: 4px 4px 0 0; min-height: 4px;
      background: linear-gradient(180deg, var(--accent-blue), var(--accent-violet));
      position: relative; transition: height 0.8s cubic-bezier(0.4,0,0.2,1);
      cursor: pointer;
      &:hover { background: linear-gradient(180deg, var(--accent-cyan), var(--accent-blue)); }
    }
    .rev-glow { position: absolute; inset: 0; background: inherit; filter: blur(8px); opacity: 0.3; border-radius: inherit; }
    .rev-label { font-size: 11px; color: var(--text-muted); }
    .rev-count { font-size: 10px; color: var(--text-muted); }

    .quick-actions { margin-bottom: 24px; }
    .section-title { font-size: 16px; font-weight: 700; margin-bottom: 16px; }
    .action-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; }
    .action-card {
      display: flex; flex-direction: column; align-items: center; gap: 10px;
      padding: 20px 16px; border-radius: var(--radius-lg);
      background: var(--bg-card); border: 1px solid var(--border);
      text-decoration: none; color: var(--text-secondary);
      transition: var(--transition); cursor: pointer;
      &:hover {
        background: var(--bg-card-hover); color: var(--text-primary);
        border-color: rgba(99,102,241,0.3); transform: translateY(-2px);
        box-shadow: 0 8px 24px rgba(99,102,241,0.15);
      }
    }
    .action-icon { font-size: 24px; }
    .action-label { font-size: 13px; font-weight: 600; text-align: center; }

    @media (max-width: 1024px) { .charts-row { grid-template-columns: 1fr; } }
    @media (max-width: 640px) {
      .dashboard { padding: 16px; }
      .stats-grid { grid-template-columns: 1fr 1fr; }
      .stat-card.wide { grid-column: span 2; }
    }

    .empty-state {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 80px 24px; text-align: center; min-height: 400px;
    }
    .empty-icon { font-size: 64px; margin-bottom: 20px; opacity: 0.5; }
    .empty-state h3 { font-size: 20px; font-weight: 700; margin-bottom: 12px; }
    .empty-state p { color: var(--text-muted); font-size: 14px; margin-bottom: 16px; max-width: 500px; }
    .empty-reasons {
      list-style: none; padding: 0; margin: 0 0 24px 0;
      display: flex; flex-direction: column; gap: 8px; text-align: left;
    }
    .empty-reasons li {
      color: var(--text-secondary); font-size: 13px;
      padding-left: 24px; position: relative;
      &::before { content: '•'; position: absolute; left: 8px; color: var(--accent-blue); }
    }
    .empty-actions { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  private report = inject(ReportService);
  auth = inject(AuthService);

  data = signal<DashboardSummaryDto | null>(null);
  loading = signal(true);
  private sub?: Subscription;

  ngOnInit(): void {
    this.loadData();
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  loadData(): void {
    this.sub = interval(60000).pipe(startWith(0), switchMap(() => this.report.getDashboard()))
      .subscribe({ 
        next: (r: ApiResponse<DashboardSummaryDto>) => { if (r.succeeded) this.data.set(r.data); this.loading.set(false); }, 
        error: () => this.loading.set(false) 
      });
  }

  retry(): void {
    this.loading.set(true);
    this.data.set(null);
    this.sub?.unsubscribe();
    this.loadData();
  }

  getPercent(count: number): number {
    const max = Math.max(...(this.data()?.shipmentsByStatus.map((s: any) => s.count) ?? [1]));
    return max > 0 ? (count / max) * 100 : 0;
  }

  getRevenuePercent(rev: number): number {
    const max = Math.max(...(this.data()?.monthlyRevenue.map((m: any) => m.revenue) ?? [1]));
    return max > 0 ? (rev / max) * 100 : 0;
  }

  lastSixMonths() { return this.data()?.monthlyRevenue.slice(-6) ?? []; }

  getStatusColor(status: string): string {
    const map: Record<string, string> = {
      Delivered: 'green', InTransit: 'cyan', Pending: 'orange',
      Booked: 'blue', AtWarehouse: 'violet', Cancelled: 'red',
      FailedDelivery: 'red', OutForDelivery: 'cyan', PickedUp: 'blue', Returned: 'orange'
    };
    return map[status] ?? 'blue';
  }
}
