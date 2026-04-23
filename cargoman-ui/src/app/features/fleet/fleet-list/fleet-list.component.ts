import { Component, inject, signal, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { FleetService } from '../../../core/services/fleet.service';
import { ToastService } from '../../../core/services/toast.service';
import { VehicleDto, LiveLocationDto, RegisterVehicleRequest } from '../../../core/models/vehicle.models';
import { ApiResponse, PagedResponse } from '../../../core/models/api.models';
import { interval, Subscription } from 'rxjs';
import { startWith } from 'rxjs/operators';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-fleet-list',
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
          <h1 class="page-title">Fleet Management</h1>
          <p class="page-sub">{{ vehicles().length }} vehicles · Live GPS updates every 30s</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary btn-sm" (click)="activeTab.set('live')" [class.active-tab]="activeTab() === 'live'">🗺️ Live Map</button>
          <button class="btn btn-secondary btn-sm" (click)="activeTab.set('list')" [class.active-tab]="activeTab() === 'list'">📋 Fleet List</button>
          <button class="btn btn-primary btn-sm" (click)="showForm.set(true)">+ Register Vehicle</button>
        </div>
      </div>

      @if (activeTab() === 'live') {
        <!-- Live Locations -->
        <div class="live-section">
          <div class="live-header">
            <span class="live-badge"><span class="live-dot"></span> LIVE TRACKING</span>
            <span class="live-count">{{ liveLocations().length }} active vehicles</span>
          </div>
          <div class="live-grid">
            @if (liveLocations().length === 0) {
              <div class="empty-state glass-card">
                <span class="empty-icon">🗺️</span>
                <p>No active vehicles with GPS data</p>
              </div>
            }
            @for (loc of liveLocations(); track loc.vehicleId) {
              <div class="live-card glass-card" [class.signal-lost]="loc.signalLost" [class.stationary]="loc.isStationary">
                <div class="live-card-header">
                  <div class="vehicle-icon">{{ getVehicleIcon(loc.vehicleType) }}</div>
                  <div class="vehicle-info">
                    <span class="vehicle-reg">{{ loc.registrationNumber }}</span>
                    <span class="vehicle-driver">{{ loc.driverName || 'Unassigned' }}</span>
                  </div>
                  <span class="vehicle-status-badge" [class]="'status-' + loc.status.toLowerCase()">{{ loc.status }}</span>
                </div>
                <div class="live-card-body">
                  @if (loc.latitude && loc.longitude) {
                    <div class="gps-info">
                      <span class="gps-coord">{{ loc.latitude | number:'1.4-4' }}°N, {{ loc.longitude | number:'1.4-4' }}°E</span>
                      <span class="gps-speed">{{ loc.speedKmh ?? 0 }} km/h</span>
                    </div>
                  }
                  @if (loc.signalLost) {
                    <div class="signal-alert">⚠️ Signal Lost</div>
                  }
                  @if (loc.isStationary) {
                    <div class="stationary-alert">🅿️ Stationary 30+ min</div>
                  }
                  <span class="last-update">Updated: {{ loc.lastUpdate | date:'h:mm a' }}</span>
                </div>
              </div>
            }
          </div>
        </div>
      } @else {
        <!-- Fleet List -->
        <div class="filters glass-card">
          <select [(ngModel)]="statusFilter" (ngModelChange)="load()" class="filter-select">
            <option [ngValue]="undefined">All Statuses</option>
            <option [ngValue]="0">Available</option>
            <option [ngValue]="1">In Use</option>
            <option [ngValue]="2">Under Maintenance</option>
            <option [ngValue]="3">Out of Service</option>
          </select>
          <select [(ngModel)]="typeFilter" (ngModelChange)="load()" class="filter-select">
            <option [ngValue]="undefined">All Types</option>
            <option [ngValue]="0">Truck</option>
            <option [ngValue]="1">Van</option>
            <option [ngValue]="2">Motorcycle</option>
            <option [ngValue]="3">Container</option>
            <option [ngValue]="4">Pickup</option>
          </select>
        </div>

        <div class="table-wrap glass-card">
          @if (loading()) {
            <div class="table-skeleton">
              @for (i of [1,2,3,4]; track i) {
                <div class="sk-row"><div class="sk-cell sk-wide"></div><div class="sk-cell"></div><div class="sk-cell"></div></div>
              }
            </div>
          } @else if (vehicles().length === 0) {
            <div class="empty-state"><span class="empty-icon">🚛</span><p>No vehicles found</p></div>
          } @else {
            <table class="data-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Type</th>
                  <th>Capacity</th>
                  <th>Fuel</th>
                  <th>Driver</th>
                  <th>Status</th>
                  <th>GPS</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (v of vehicles(); track v.id) {
                  <tr class="table-row">
                    <td>
                      <div class="vehicle-cell">
                        <span class="v-icon">{{ getVehicleIcon(v.type) }}</span>
                        <div>
                          <span class="v-reg">{{ v.registrationNumber }}</span>
                          <span class="v-make">{{ v.make }} {{ v.model }} {{ v.year }}</span>
                        </div>
                      </div>
                    </td>
                    <td><span class="badge badge-blue">{{ v.type }}</span></td>
                    <td><span class="capacity">{{ v.capacityKg }}kg</span></td>
                    <td><span class="fuel">{{ v.fuelType }}</span></td>
                    <td><span class="driver">{{ v.assignedDriverName ?? '—' }}</span></td>
                    <td><span class="badge" [class]="'badge-' + getVehicleStatusColor(v.status)">{{ v.status }}</span></td>
                    <td>
                      <span class="gps-badge" [class.gps-ok]="v.gpsConfigured">
                        {{ v.gpsConfigured ? '📡 Active' : '❌ None' }}
                      </span>
                    </td>
                    <td>
                      <button class="btn btn-ghost btn-xs" (click)="editVehicle(v)">Edit</button>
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
      }

      <!-- Register/Edit Modal -->
      @if (showForm()) {
        <div class="modal-overlay" (click)="closeForm()">
          <div class="modal glass-card" (click)="$event.stopPropagation()">
            <h3>{{ editingId() ? 'Edit Vehicle' : 'Register Vehicle' }}</h3>
            <form [formGroup]="form" (ngSubmit)="submit()" class="modal-form">
              <div class="form-row">
                <div class="form-group">
                  <label>Registration Number *</label>
                  <input formControlName="registrationNumber" type="text" class="form-control" placeholder="MH01AB1234" />
                </div>
                <div class="form-group">
                  <label>Type *</label>
                  <select formControlName="type" class="form-control">
                    <option value="0">Truck</option><option value="1">Van</option>
                    <option value="2">Motorcycle</option><option value="3">Container</option><option value="4">Pickup</option>
                  </select>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Make *</label>
                  <input formControlName="make" type="text" class="form-control" placeholder="Tata, Ashok Leyland..." />
                </div>
                <div class="form-group">
                  <label>Model *</label>
                  <input formControlName="model" type="text" class="form-control" placeholder="Model name" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Year *</label>
                  <input formControlName="year" type="number" class="form-control" placeholder="2024" />
                </div>
                <div class="form-group">
                  <label>Capacity (kg) *</label>
                  <input formControlName="capacityKg" type="number" class="form-control" placeholder="5000" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Fuel Type *</label>
                  <select formControlName="fuelType" class="form-control">
                    <option value="0">Petrol</option><option value="1">Diesel</option>
                    <option value="2">Electric</option><option value="3">CNG</option><option value="4">Hybrid</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>GPS Device ID</label>
                  <input formControlName="gpsDeviceId" type="text" class="form-control" placeholder="GPS-XXXX" />
                </div>
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-ghost" (click)="closeForm()">Cancel</button>
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  @if (saving()) { <span class="spinner"></span> }
                  {{ editingId() ? 'Update' : 'Register' }}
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

    .live-section { }
    .live-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
    .live-badge { display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 20px; background: rgba(16,185,129,0.1); border: 1px solid rgba(16,185,129,0.3); color: var(--accent-green); font-size: 11px; font-weight: 700; letter-spacing: 0.1em; }
    .live-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent-green); animation: pulse-glow 1.5s ease-in-out infinite; }
    .live-count { font-size: 13px; color: var(--text-muted); }
    .live-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
    .live-card { padding: 20px; transition: var(--transition); &:hover { transform: translateY(-2px); } }
    .live-card.signal-lost { border-color: rgba(239,68,68,0.3); }
    .live-card.stationary { border-color: rgba(249,115,22,0.3); }
    .live-card-header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
    .vehicle-icon { font-size: 24px; }
    .vehicle-info { flex: 1; }
    .vehicle-reg { display: block; font-weight: 700; font-size: 14px; color: var(--text-primary); }
    .vehicle-driver { display: block; font-size: 12px; color: var(--text-muted); }
    .vehicle-status-badge { font-size: 11px; padding: 3px 8px; border-radius: 10px; font-weight: 600; }
    .status-available { background: rgba(16,185,129,0.15); color: var(--accent-green); }
    .status-inuse { background: rgba(99,102,241,0.15); color: var(--accent-blue); }
    .status-undermaintenance { background: rgba(249,115,22,0.15); color: var(--accent-orange); }
    .live-card-body { display: flex; flex-direction: column; gap: 6px; }
    .gps-info { display: flex; justify-content: space-between; }
    .gps-coord { font-size: 12px; color: var(--accent-cyan); font-family: monospace; }
    .gps-speed { font-size: 12px; font-weight: 700; color: var(--text-primary); }
    .signal-alert { font-size: 12px; color: var(--accent-red); }
    .stationary-alert { font-size: 12px; color: var(--accent-orange); }
    .last-update { font-size: 11px; color: var(--text-muted); }

    .filters { display: flex; gap: 12px; padding: 16px 20px; margin-bottom: 16px; flex-wrap: wrap; }
    .filter-select { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 8px 12px; color: var(--text-primary); font-size: 14px; outline: none; cursor: pointer; &:focus { border-color: var(--accent-blue); } }

    .table-wrap { overflow: hidden; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table thead tr { border-bottom: 1px solid var(--border); }
    .data-table th { padding: 12px 16px; text-align: left; font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .table-row { border-bottom: 1px solid rgba(255,255,255,0.04); transition: var(--transition-fast); &:hover { background: var(--bg-card-hover); } &:last-child { border-bottom: none; } }
    .data-table td { padding: 14px 16px; font-size: 14px; }
    .vehicle-cell { display: flex; align-items: center; gap: 10px; }
    .v-icon { font-size: 20px; }
    .v-reg { display: block; font-weight: 700; color: var(--text-primary); font-size: 14px; }
    .v-make { display: block; font-size: 12px; color: var(--text-muted); }
    .capacity, .fuel, .driver { font-size: 13px; color: var(--text-secondary); }
    .gps-badge { font-size: 12px; color: var(--text-muted); &.gps-ok { color: var(--accent-green); } }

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

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; }
    .modal { padding: 32px; width: 100%; max-width: 560px; }
    .modal h3 { font-size: 18px; font-weight: 700; margin-bottom: 20px; }
    .modal-form { display: flex; flex-direction: column; gap: 16px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .form-group label { display: block; font-size: 12px; font-weight: 600; color: var(--text-secondary); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }
    .spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }

    @media (max-width: 768px) { .page { padding: 16px; } .form-row { grid-template-columns: 1fr; } }
  `]
})
export class FleetListComponent implements OnInit, OnDestroy {
  private svc = inject(FleetService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  vehicles = signal<VehicleDto[]>([]);
  liveLocations = signal<LiveLocationDto[]>([]);
  loading = signal(true);
  saving = signal(false);
  page = signal(1);
  totalPages = signal(1);
  statusFilter: number | undefined = undefined;
  typeFilter: number | undefined = undefined;
  activeTab = signal<'live' | 'list'>('live');
  showForm = signal(false);
  editingId = signal<string | null>(null);
  private liveSub?: Subscription;

  form = this.fb.group({
    registrationNumber: ['', Validators.required],
    type: [0, Validators.required],
    make: ['', Validators.required],
    model: ['', Validators.required],
    year: [new Date().getFullYear(), Validators.required],
    capacityKg: [null as number | null, Validators.required],
    fuelType: [1, Validators.required],
    gpsDeviceId: [''],
  });

  ngOnInit(): void {
    this.load();
    this.liveSub = interval(30000).pipe(startWith(0)).subscribe(() => {
      this.svc.getLiveLocations().subscribe((r: ApiResponse<LiveLocationDto[]>) => { if (r.succeeded) this.liveLocations.set(r.data); });
    });
  }

  ngOnDestroy(): void { this.liveSub?.unsubscribe(); }

  load(): void {
    this.loading.set(true);
    this.svc.getAll(this.page(), 10, this.statusFilter, this.typeFilter).subscribe({
      next: (r: PagedResponse<VehicleDto>) => { this.vehicles.set(r.data); this.totalPages.set(r.totalPages); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  prevPage(): void { if (this.page() > 1) { this.page.update((p: number) => p - 1); this.load(); } }
  nextPage(): void { if (this.page() < this.totalPages()) { this.page.update((p: number) => p + 1); this.load(); } }

  editVehicle(v: VehicleDto): void {
    this.editingId.set(v.id);
    this.form.patchValue({ registrationNumber: v.registrationNumber, make: v.make, model: v.model, year: v.year, capacityKg: v.capacityKg });
    this.showForm.set(true);
  }

  closeForm(): void { this.showForm.set(false); this.editingId.set(null); this.form.reset(); }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const req = this.form.value as RegisterVehicleRequest;
    const obs = this.editingId() ? this.svc.update(this.editingId()!, req) : this.svc.register(req);
    obs.subscribe({
      next: (r: ApiResponse<VehicleDto>) => {
        if (r.succeeded) { this.toast.success(this.editingId() ? 'Vehicle updated.' : 'Vehicle registered.'); this.closeForm(); this.load(); }
        else this.toast.error(r.message);
        this.saving.set(false);
      },
      error: (err: any) => { this.toast.error(err.error?.message ?? 'Operation failed.'); this.saving.set(false); }
    });
  }

  getVehicleIcon(type: string): string {
    const map: Record<string, string> = { Truck: '🚛', Van: '🚐', Motorcycle: '🏍️', Container: '🚢', Pickup: '🛻' };
    return map[type] ?? '🚗';
  }

  getVehicleStatusColor(status: string): string {
    const map: Record<string, string> = { Available: 'green', InUse: 'blue', UnderMaintenance: 'orange', OutOfService: 'red' };
    return map[status] ?? 'blue';
  }
}
