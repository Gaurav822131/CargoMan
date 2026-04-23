import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ShipmentService } from '../../../core/services/shipment.service';
import { FleetService } from '../../../core/services/fleet.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ShipmentDto, AvailableDriverDto } from '../../../core/models/shipment.models';
import { VehicleDto } from '../../../core/models/vehicle.models';
import { ApiResponse } from '../../../core/models/api.models';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-shipment-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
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
        <a routerLink="/shipments" class="back-link">← Back to Shipments</a>
        @if (shipment()) {
          <div class="header-row">
            <div>
              <h1 class="tracking-title">{{ shipment()!.trackingNumber }}</h1>
              <span class="badge" [class]="'badge-' + getStatusColor(shipment()!.status)">{{ shipment()!.status }}</span>
            </div>
            <div class="header-actions">
              @if (canUpdateStatus()) {
                <button class="btn btn-secondary btn-sm" (click)="showStatusModal.set(true)">Update Status</button>
              }
              @if (canAssign()) {
                <button class="btn btn-primary btn-sm" (click)="openAssign()">Assign Driver</button>
              }
              @if (canCancel()) {
                <button class="btn btn-danger btn-sm" (click)="showCancelModal.set(true)">Cancel</button>
              }
            </div>
          </div>
        }
      </div>

      @if (loading()) {
        <div class="detail-skeleton">
          <div class="sk-block"></div>
          <div class="sk-block"></div>
        </div>
      } @else if (shipment()) {
        <div class="detail-grid">
          <!-- Route Card -->
          <div class="glass-card route-card">
            <div class="route-endpoint">
              <div class="endpoint-dot dot-blue"></div>
              <div>
                <span class="endpoint-label">From</span>
                <span class="endpoint-name">{{ shipment()!.senderName }}</span>
                <span class="endpoint-addr">{{ shipment()!.senderCity }}, {{ shipment()!.senderCountry }}</span>
              </div>
            </div>
            <div class="route-connector">
              <div class="connector-line"></div>
              <span class="connector-icon">🚛</span>
            </div>
            <div class="route-endpoint">
              <div class="endpoint-dot dot-green"></div>
              <div>
                <span class="endpoint-label">To</span>
                <span class="endpoint-name">{{ shipment()!.recipientName }}</span>
                <span class="endpoint-addr">{{ shipment()!.recipientCity }}, {{ shipment()!.recipientCountry }}</span>
              </div>
            </div>
          </div>

          <!-- Info Cards -->
          <div class="info-grid">
            <div class="glass-card info-card">
              <span class="info-label">Cargo</span>
              <span class="info-val">{{ shipment()!.cargoDescription }}</span>
            </div>
            <div class="glass-card info-card">
              <span class="info-label">Weight / Qty</span>
              <span class="info-val">{{ shipment()!.weightKg }}kg · {{ shipment()!.quantity }} pcs</span>
            </div>
            <div class="glass-card info-card">
              <span class="info-label">Cargo Type</span>
              <span class="info-val">{{ shipment()!.cargoType }}</span>
            </div>
            <div class="glass-card info-card">
              <span class="info-label">Service</span>
              <span class="info-val">{{ shipment()!.serviceType }}</span>
            </div>
            <div class="glass-card info-card">
              <span class="info-label">Payment Mode</span>
              <span class="info-val">{{ shipment()!.paymentMode }}</span>
            </div>
            <div class="glass-card info-card">
              <span class="info-label">Total Amount</span>
              <span class="info-val amount">{{ shipment()!.totalAmount | currency:'INR':'symbol':'1.0-0' }}</span>
            </div>
            @if (shipment()!.assignedDriverName) {
              <div class="glass-card info-card">
                <span class="info-label">Driver</span>
                <span class="info-val">{{ shipment()!.assignedDriverName }}</span>
              </div>
              <div class="glass-card info-card">
                <span class="info-label">Vehicle</span>
                <span class="info-val">{{ shipment()!.vehicleNumber }}</span>
              </div>
            }
            @if (shipment()!.estimatedDelivery) {
              <div class="glass-card info-card">
                <span class="info-label">Est. Delivery</span>
                <span class="info-val">{{ shipment()!.estimatedDelivery | date:'mediumDate' }}</span>
              </div>
            }
          </div>

          <!-- Timeline -->
          <div class="glass-card timeline-card">
            <h3>Tracking History</h3>
            @if (shipment()!.trackingHistory.length) {
              <div class="timeline">
                @for (e of shipment()!.trackingHistory; track e.timestamp; let first = $first) {
                  <div class="tl-item" [class.tl-active]="first">
                    <div class="tl-dot" [class.tl-dot-active]="first"></div>
                    <div class="tl-body">
                      <div class="tl-top">
                        <span class="tl-status">{{ e.status }}</span>
                        <span class="tl-time">{{ e.timestamp | date:'MMM d, h:mm a' }}</span>
                      </div>
                      <span class="tl-loc">📍 {{ e.location }}</span>
                      @if (e.remarks) { <span class="tl-rem">{{ e.remarks }}</span> }
                      <span class="tl-by">by {{ e.updatedByName }}</span>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <p class="no-history">No tracking events yet.</p>
            }
          </div>
        </div>
      }

      <!-- Status Modal -->
      @if (showStatusModal()) {
        <div class="modal-overlay" (click)="showStatusModal.set(false)">
          <div class="modal glass-card" (click)="$event.stopPropagation()">
            <h3>Update Shipment Status</h3>
            <div class="form-group">
              <label>New Status</label>
              <select [(ngModel)]="newStatus" class="form-control">
                @for (s of statuses; track s.val) {
                  <option [ngValue]="s.val">{{ s.label }}</option>
                }
              </select>
            </div>
            <div class="form-group">
              <label>Location</label>
              <input [(ngModel)]="statusLocation" type="text" class="form-control" placeholder="Current location" />
            </div>
            <div class="form-group">
              <label>Remarks</label>
              <input [(ngModel)]="statusRemarks" type="text" class="form-control" placeholder="Optional remarks" />
            </div>
            <div class="modal-actions">
              <button class="btn btn-ghost" (click)="showStatusModal.set(false)">Cancel</button>
              <button class="btn btn-primary" (click)="updateStatus()" [disabled]="updatingStatus()">
                @if (updatingStatus()) { <span class="spinner"></span> } Update
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Assign Modal -->
      @if (showAssignModal()) {
        <div class="modal-overlay" (click)="showAssignModal.set(false)">
          <div class="modal glass-card large-modal" (click)="$event.stopPropagation()">
            <h3>Assign Driver & Vehicle</h3>
            
            @if (loadingDrivers()) {
              <div class="loading-state">
                <span class="spinner large"></span>
                <p>Loading available drivers...</p>
              </div>
            } @else {
              <div class="assign-content">
                <!-- Driver Selection -->
                <div class="driver-section">
                  <h4>Select Driver</h4>
                  <p class="section-desc">
                    Showing drivers compatible with pickup from {{ shipment()!.senderCity }}, {{ shipment()!.senderState }}
                  </p>
                  
                  @if (availableDrivers().length === 0) {
                    <div class="empty-drivers">
                      <span class="empty-icon">🚫</span>
                      <p>No available drivers found</p>
                      <span class="empty-hint">All drivers may be at capacity or incompatible with this pickup location</span>
                    </div>
                  } @else {
                    <div class="driver-list">
                      @for (driver of availableDrivers(); track driver.driverId) {
                        <div class="driver-card" 
                             [class.selected]="assignDriverId === driver.driverId"
                             (click)="selectDriver(driver)">
                          <div class="driver-header">
                            <div class="driver-avatar">{{ driver.driverName[0] }}</div>
                            <div class="driver-info">
                              <span class="driver-name">{{ driver.driverName }}</span>
                              <span class="driver-email">{{ driver.email }}</span>
                            </div>
                            <span class="status-badge" [class]="getDriverStatusClass(driver)">
                              {{ driver.availabilityStatus }}
                            </span>
                          </div>
                          
                          <div class="driver-stats">
                            <div class="stat-item">
                              <span class="stat-label">Active Shipments</span>
                              <span class="stat-value">{{ driver.activeShipmentCount }}/10</span>
                            </div>
                            @if (driver.currentVehicleNumber) {
                              <div class="stat-item">
                                <span class="stat-label">Vehicle</span>
                                <span class="stat-value">{{ driver.currentVehicleNumber }}</span>
                              </div>
                            }
                          </div>
                          
                          @if (driver.hasActiveAssignment) {
                            <div class="driver-routes">
                              <span class="routes-label">Current Routes:</span>
                              <div class="routes-tags">
                                @for (city of driver.activePickupCities; track city) {
                                  <span class="route-tag">📍 {{ city }}</span>
                                }
                              </div>
                            </div>
                          }
                          
                          @if (!driver.canTakeMoreShipments) {
                            <div class="driver-warning">
                              ⚠️ Driver at maximum capacity (10 shipments)
                            </div>
                          }
                        </div>
                      }
                    </div>
                  }
                </div>

                <!-- Vehicle Selection -->
                <div class="vehicle-section">
                  <h4>Select Vehicle</h4>
                  <div class="form-group">
                    <select [(ngModel)]="selectedVehicleId" (ngModelChange)="onVehicleSelect($event)" class="form-control">
                      <option value="">-- Select Vehicle --</option>
                      @for (v of availableVehicles(); track v.id) {
                        <option [value]="v.id">
                          {{ v.registrationNumber }} · {{ v.type }} · {{ v.status }}
                        </option>
                      }
                    </select>
                  </div>
                </div>

                <!-- Selected Summary -->
                @if (assignDriverId && selectedVehicleId) {
                  <div class="assignment-summary">
                    <h4>Assignment Summary</h4>
                    <div class="summary-grid">
                      <div class="summary-item">
                        <span class="summary-label">Driver</span>
                        <span class="summary-value">{{ assignDriverName }}</span>
                      </div>
                      <div class="summary-item">
                        <span class="summary-label">Vehicle</span>
                        <span class="summary-value">{{ selectedVehicleNumber }}</span>
                      </div>
                      <div class="summary-item">
                        <span class="summary-label">Pickup Location</span>
                        <span class="summary-value">{{ shipment()!.senderCity }}, {{ shipment()!.senderState }}</span>
                      </div>
                    </div>
                  </div>
                }
              </div>
            }

            <div class="modal-actions">
              <button class="btn btn-ghost" (click)="showAssignModal.set(false)">Cancel</button>
              <button class="btn btn-primary" 
                      (click)="assign()" 
                      [disabled]="assigning() || !assignDriverId || !selectedVehicleId">
                @if (assigning()) { <span class="spinner"></span> }
                Assign to Shipment
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Cancel Modal -->
      @if (showCancelModal()) {
        <div class="modal-overlay" (click)="showCancelModal.set(false)">
          <div class="modal glass-card" (click)="$event.stopPropagation()">
            <h3>Cancel Shipment</h3>
            <p class="modal-desc">This action cannot be undone. Please provide a reason.</p>
            <div class="form-group">
              <label>Cancellation Reason *</label>
              <input [(ngModel)]="cancelReason" type="text" class="form-control" placeholder="Reason for cancellation" />
            </div>
            <div class="modal-actions">
              <button class="btn btn-ghost" (click)="showCancelModal.set(false)">Keep Shipment</button>
              <button class="btn btn-danger" (click)="cancelShipment()" [disabled]="cancelling()">
                @if (cancelling()) { <span class="spinner"></span> } Cancel Shipment
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .page { padding: 32px; max-width: 1200px; }
    .back-link { color: var(--text-muted); font-size: 13px; display: block; margin-bottom: 12px; transition: var(--transition-fast); &:hover { color: var(--accent-blue); } }
    .header-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 24px; }
    .tracking-title { font-size: 24px; font-weight: 800; font-family: 'Poppins',sans-serif; color: var(--accent-cyan); margin-bottom: 8px; }
    .header-actions { display: flex; gap: 10px; flex-wrap: wrap; }

    .detail-grid { display: flex; flex-direction: column; gap: 20px; }
    .route-card { padding: 24px; display: flex; align-items: center; gap: 20px; }
    .route-endpoint { display: flex; align-items: flex-start; gap: 12px; flex: 1; }
    .endpoint-dot { width: 14px; height: 14px; border-radius: 50%; flex-shrink: 0; margin-top: 4px; }
    .dot-blue { background: var(--accent-blue); box-shadow: 0 0 10px rgba(99,102,241,0.5); }
    .dot-green { background: var(--accent-green); box-shadow: 0 0 10px rgba(16,185,129,0.5); }
    .endpoint-label { display: block; font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .endpoint-name { display: block; font-size: 16px; font-weight: 700; color: var(--text-primary); }
    .endpoint-addr { display: block; font-size: 13px; color: var(--text-secondary); }
    .route-connector { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .connector-line { width: 100%; height: 2px; background: linear-gradient(90deg, var(--accent-blue), var(--accent-green)); border-radius: 1px; }
    .connector-icon { font-size: 20px; }

    .info-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
    .info-card { padding: 16px 20px; }
    .info-label { display: block; font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
    .info-val { font-size: 15px; font-weight: 600; color: var(--text-primary); &.amount { color: var(--accent-green); } }

    .timeline-card { padding: 24px; }
    .timeline-card h3 { font-size: 16px; font-weight: 700; margin-bottom: 20px; }
    .timeline { display: flex; flex-direction: column; }
    .tl-item { display: flex; gap: 16px; padding-bottom: 20px; position: relative;
      &:not(:last-child)::before { content: ''; position: absolute; left: 5px; top: 14px; bottom: 0; width: 2px; background: var(--border); }
    }
    .tl-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--border); flex-shrink: 0; margin-top: 4px; z-index: 1; }
    .tl-dot-active { background: var(--accent-cyan); box-shadow: 0 0 10px rgba(6,182,212,0.5); }
    .tl-body { flex: 1; }
    .tl-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
    .tl-status { font-size: 14px; font-weight: 600; color: var(--text-primary); }
    .tl-time { font-size: 12px; color: var(--text-muted); }
    .tl-loc { display: block; font-size: 13px; color: var(--text-secondary); margin-bottom: 2px; }
    .tl-rem { display: block; font-size: 12px; color: var(--text-muted); font-style: italic; }
    .tl-by { display: block; font-size: 11px; color: var(--text-muted); margin-top: 2px; }
    .no-history { color: var(--text-muted); font-size: 14px; }

    .detail-skeleton { display: flex; flex-direction: column; gap: 16px; }
    .sk-block { height: 120px; border-radius: var(--radius-lg); background: linear-gradient(90deg, var(--bg-card) 25%, rgba(255,255,255,0.05) 50%, var(--bg-card) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; }
    @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; }
    .modal { padding: 32px; width: 100%; max-width: 480px; display: flex; flex-direction: column; gap: 20px; }
    .large-modal { max-width: 800px; max-height: 90vh; overflow-y: auto; }
    .modal h3 { font-size: 18px; font-weight: 700; }
    .modal h4 { font-size: 15px; font-weight: 700; margin-bottom: 12px; }
    .modal-desc { color: var(--text-muted); font-size: 14px; margin-top: -8px; }
    .section-desc { color: var(--text-muted); font-size: 13px; margin-bottom: 16px; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; padding-top: 16px; border-top: 1px solid var(--border); }
    .spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; &.large { width: 32px; height: 32px; } }

    .loading-state { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 40px; }
    .assign-content { display: flex; flex-direction: column; gap: 24px; }
    
    .driver-section, .vehicle-section { }
    .driver-list { display: flex; flex-direction: column; gap: 12px; max-height: 400px; overflow-y: auto; padding-right: 8px; }
    .driver-card {
      padding: 16px; border-radius: var(--radius-lg); border: 2px solid var(--border);
      background: var(--bg-secondary); cursor: pointer; transition: var(--transition);
      &:hover { border-color: rgba(99,102,241,0.4); background: var(--bg-card); }
      &.selected { border-color: var(--accent-blue); background: rgba(99,102,241,0.1); box-shadow: 0 0 20px rgba(99,102,241,0.2); }
    }
    .driver-header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
    .driver-avatar {
      width: 40px; height: 40px; border-radius: 10px; flex-shrink: 0;
      background: linear-gradient(135deg, var(--accent-blue), var(--accent-violet));
      display: flex; align-items: center; justify-content: center;
      font-size: 16px; font-weight: 700; color: #fff;
    }
    .driver-info { flex: 1; }
    .driver-name { display: block; font-size: 15px; font-weight: 600; color: var(--text-primary); }
    .driver-email { display: block; font-size: 12px; color: var(--text-muted); }
    .status-badge {
      padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 600;
      text-transform: uppercase; letter-spacing: 0.03em;
      &.free { background: rgba(16,185,129,0.15); color: var(--accent-green); border: 1px solid rgba(16,185,129,0.3); }
      &.on-route { background: rgba(6,182,212,0.15); color: var(--accent-cyan); border: 1px solid rgba(6,182,212,0.3); }
      &.busy { background: rgba(249,115,22,0.15); color: var(--accent-orange); border: 1px solid rgba(249,115,22,0.3); }
    }
    .driver-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }
    .stat-item { display: flex; flex-direction: column; gap: 2px; }
    .stat-label { font-size: 11px; color: var(--text-muted); text-transform: uppercase; }
    .stat-value { font-size: 14px; font-weight: 600; color: var(--text-primary); }
    .driver-routes { padding-top: 12px; border-top: 1px solid var(--border); }
    .routes-label { display: block; font-size: 11px; color: var(--text-muted); margin-bottom: 6px; }
    .routes-tags { display: flex; flex-wrap: wrap; gap: 6px; }
    .route-tag { 
      padding: 4px 8px; border-radius: 8px; font-size: 11px; font-weight: 500;
      background: rgba(6,182,212,0.1); color: var(--accent-cyan); border: 1px solid rgba(6,182,212,0.2);
    }
    .driver-warning {
      margin-top: 8px; padding: 8px 12px; border-radius: 8px; font-size: 12px;
      background: rgba(249,115,22,0.1); color: var(--accent-orange); border: 1px solid rgba(249,115,22,0.2);
    }
    .empty-drivers {
      display: flex; flex-direction: column; align-items: center; gap: 8px;
      padding: 40px; text-align: center; border: 2px dashed var(--border); border-radius: var(--radius-lg);
    }
    .empty-icon { font-size: 40px; opacity: 0.5; }
    .empty-hint { font-size: 12px; color: var(--text-muted); }

    .assignment-summary {
      padding: 20px; border-radius: var(--radius-lg);
      background: linear-gradient(135deg, rgba(99,102,241,0.1), rgba(6,182,212,0.05));
      border: 1px solid rgba(99,102,241,0.2);
    }
    .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
    .summary-item { display: flex; flex-direction: column; gap: 4px; }
    .summary-label { font-size: 11px; color: var(--text-muted); text-transform: uppercase; }
    .summary-value { font-size: 14px; font-weight: 600; color: var(--text-primary); }

    @media (max-width: 640px) {
      .page { padding: 16px; }
      .route-card { flex-direction: column; }
      .connector-line { width: 2px; height: 30px; }
    }
  `]
})
export class ShipmentDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private svc = inject(ShipmentService);
  private fleetSvc = inject(FleetService);
  auth = inject(AuthService);
  private toast = inject(ToastService);

  shipment = signal<ShipmentDto | null>(null);
  loading = signal(true);
  availableVehicles = signal<VehicleDto[]>([]);
  availableDrivers = signal<AvailableDriverDto[]>([]);
  loadingDrivers = signal(false);

  showStatusModal = signal(false);
  showAssignModal = signal(false);
  showCancelModal = signal(false);
  updatingStatus = signal(false);
  assigning = signal(false);
  cancelling = signal(false);

  newStatus = 0;
  statusLocation = '';
  statusRemarks = '';
  selectedVehicleId = '';
  selectedVehicleNumber = '';
  assignDriverId = '';
  assignDriverName = '';
  cancelReason = '';

  statuses = [
    { val: 1, label: 'Booked' }, { val: 2, label: 'PickedUp' }, { val: 3, label: 'InTransit' },
    { val: 4, label: 'AtWarehouse' }, { val: 5, label: 'OutForDelivery' }, { val: 6, label: 'Delivered' },
    { val: 7, label: 'FailedDelivery' }, { val: 9, label: 'Returned' }
  ];

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.svc.getById(id).subscribe({
      next: (r: ApiResponse<ShipmentDto>) => { if (r.succeeded) this.shipment.set(r.data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  canUpdateStatus(): boolean { return this.auth.hasRole('SuperAdmin', 'OperationsManager', 'Dispatcher', 'WarehouseManager', 'Driver'); }
  canAssign(): boolean { return this.auth.hasRole('SuperAdmin', 'OperationsManager', 'Dispatcher') && this.shipment()?.status === 'Booked'; }
  canCancel(): boolean { return this.auth.hasRole('SuperAdmin', 'OperationsManager') && !['Delivered', 'Cancelled'].includes(this.shipment()?.status ?? ''); }

  openAssign(): void {
    if (!this.shipment()) return;
    
    this.loadingDrivers.set(true);
    this.showAssignModal.set(true);
    
    // Load available drivers filtered by pickup city
    const pickupCity = this.shipment()!.senderCity;
    const pickupState = this.shipment()!.senderState;
    
    this.svc.getAvailableDrivers(pickupCity, pickupState).subscribe({
      next: (r: ApiResponse<AvailableDriverDto[]>) => {
        if (r.succeeded) {
          this.availableDrivers.set(r.data);
        }
        this.loadingDrivers.set(false);
      },
      error: () => {
        this.toast.error('Failed to load available drivers');
        this.loadingDrivers.set(false);
      }
    });
    
    // Load available vehicles
    this.fleetSvc.getAvailable().subscribe({
      next: (r: ApiResponse<VehicleDto[]>) => {
        if (r.succeeded) this.availableVehicles.set(r.data);
      }
    });
  }

  selectDriver(driver: AvailableDriverDto): void {
    this.assignDriverId = driver.driverId;
    this.assignDriverName = driver.driverName;
    
    // If driver has a current vehicle, pre-select it
    if (driver.currentVehicleNumber) {
      const vehicle = this.availableVehicles().find(v => v.registrationNumber === driver.currentVehicleNumber);
      if (vehicle) {
        this.selectedVehicleId = vehicle.id;
        this.selectedVehicleNumber = vehicle.registrationNumber;
      }
    }
  }

  getDriverStatusClass(driver: AvailableDriverDto): string {
    if (driver.activeShipmentCount === 0) return 'free';
    if (driver.activeShipmentCount >= 8) return 'busy';
    return 'on-route';
  }

  onVehicleSelect(id: string): void {
    const v = this.availableVehicles().find(x => x.id === id);
    if (v) { this.selectedVehicleNumber = v.registrationNumber; this.assignDriverName = v.assignedDriverName ?? ''; }
  }

  updateStatus(): void {
    if (!this.shipment()) return;
    this.updatingStatus.set(true);
    this.svc.updateStatus(this.shipment()!.id, { status: this.newStatus, location: this.statusLocation, remarks: this.statusRemarks }).subscribe({
      next: (r: ApiResponse<ShipmentDto>) => {
        if (r.succeeded) { this.shipment.set(r.data); this.toast.success('Status updated.'); this.showStatusModal.set(false); }
        else this.toast.error(r.message);
        this.updatingStatus.set(false);
      },
      error: () => { this.toast.error('Failed to update status.'); this.updatingStatus.set(false); }
    });
  }

  assign(): void {
    if (!this.shipment() || !this.selectedVehicleId || !this.assignDriverId) { this.toast.error('Please fill all fields.'); return; }
    this.assigning.set(true);
    this.svc.assign(this.shipment()!.id, { driverId: this.assignDriverId, driverName: this.assignDriverName, vehicleId: this.selectedVehicleId, vehicleNumber: this.selectedVehicleNumber }).subscribe({
      next: (r: ApiResponse<ShipmentDto>) => {
        if (r.succeeded) { this.shipment.set(r.data); this.toast.success('Driver assigned.'); this.showAssignModal.set(false); }
        else this.toast.error(r.message);
        this.assigning.set(false);
      },
      error: () => { this.toast.error('Failed to assign.'); this.assigning.set(false); }
    });
  }

  cancelShipment(): void {
    if (!this.cancelReason.trim()) { this.toast.error('Please provide a reason.'); return; }
    this.cancelling.set(true);
    this.svc.cancel(this.shipment()!.id, this.cancelReason).subscribe({
      next: (r: ApiResponse<string>) => {
        if (r.succeeded) { this.toast.success('Shipment cancelled.'); this.showCancelModal.set(false); this.shipment.update((s: ShipmentDto | null) => s ? { ...s, status: 'Cancelled' } : s); }
        else this.toast.error(r.message);
        this.cancelling.set(false);
      },
      error: () => { this.toast.error('Failed to cancel.'); this.cancelling.set(false); }
    });
  }

  getStatusColor(status: string): string {
    const map: Record<string, string> = { Delivered: 'green', InTransit: 'cyan', Pending: 'orange', Cancelled: 'red', FailedDelivery: 'red', Booked: 'blue', AtWarehouse: 'violet', OutForDelivery: 'cyan', PickedUp: 'blue', Returned: 'orange' };
    return map[status] ?? 'blue';
  }
}
