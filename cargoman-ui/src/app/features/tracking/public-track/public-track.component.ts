import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ShipmentService } from '../../../core/services/shipment.service';
import { ShipmentDto } from '../../../core/models/shipment.models';
import { ApiResponse } from '../../../core/models/api.models';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-public-track',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, CommonModule],
  animations: [
    trigger('slideIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('400ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <div class="track-page">
      <div class="track-bg">
        <div class="orb orb-1"></div>
        <div class="orb orb-2"></div>
        <div class="grid-lines"></div>
      </div>

      <nav class="track-nav">
        <a routerLink="/landing" class="nav-logo">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M4 8L14 3L24 8V20L14 25L4 20V8Z" stroke="url(#tg)" stroke-width="1.5" fill="none"/>
            <defs><linearGradient id="tg" x1="4" y1="3" x2="24" y2="25" gradientUnits="userSpaceOnUse">
              <stop stop-color="#6366f1"/><stop offset="1" stop-color="#06b6d4"/>
            </linearGradient></defs>
          </svg>
          <span>CargoMan</span>
        </a>
        <a routerLink="/auth/login" class="btn btn-secondary btn-sm">Sign In</a>
      </nav>

      <div class="track-content">
        <div class="track-header">
          <h1>Track Your Shipment</h1>
          <p>Enter your tracking number to get real-time status updates</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="track()" class="track-form">
          <div class="track-input-wrap">
            <span class="track-icon">📍</span>
            <input formControlName="trackingNumber" type="text" class="track-input"
                   placeholder="Enter tracking number (e.g. CGO-2025-XXXXX)" />
            <button type="submit" class="btn btn-primary" [disabled]="loading()">
              @if (loading()) { <span class="spinner"></span> }
              @else { Track }
            </button>
          </div>
        </form>

        @if (error()) {
          <div class="track-error" [@slideIn]>
            <span>⚠️</span> {{ error() }}
          </div>
        }

        @if (shipment()) {
          <div class="track-result" [@slideIn]>
            <!-- Header -->
            <div class="result-header glass-card">
              <div class="result-tracking">
                <span class="tracking-label">Tracking Number</span>
                <span class="tracking-num">{{ shipment()!.trackingNumber }}</span>
              </div>
              <div class="result-status">
                <span class="badge" [class]="'badge-' + getStatusColor(shipment()!.status)">
                  {{ shipment()!.status }}
                </span>
              </div>
            </div>

            <!-- Route -->
            <div class="route-card glass-card">
              <div class="route-point">
                <div class="route-dot dot-from"></div>
                <div class="route-info">
                  <span class="route-label">From</span>
                  <span class="route-city">{{ shipment()!.senderName }}</span>
                  <span class="route-loc">{{ shipment()!.senderCity }}, {{ shipment()!.senderCountry }}</span>
                </div>
              </div>
              <div class="route-line">
                <div class="route-progress" [style.width.%]="getProgress()"></div>
                <span class="route-icon-mid">🚛</span>
              </div>
              <div class="route-point">
                <div class="route-dot dot-to"></div>
                <div class="route-info">
                  <span class="route-label">To</span>
                  <span class="route-city">{{ shipment()!.recipientName }}</span>
                  <span class="route-loc">{{ shipment()!.recipientCity }}, {{ shipment()!.recipientCountry }}</span>
                </div>
              </div>
            </div>

            <!-- Details -->
            <div class="details-grid">
              <div class="detail-card glass-card">
                <span class="detail-label">Cargo</span>
                <span class="detail-val">{{ shipment()!.cargoDescription }}</span>
              </div>
              <div class="detail-card glass-card">
                <span class="detail-label">Weight</span>
                <span class="detail-val">{{ shipment()!.weightKg }} kg</span>
              </div>
              <div class="detail-card glass-card">
                <span class="detail-label">Service</span>
                <span class="detail-val">{{ shipment()!.serviceType }}</span>
              </div>
              <div class="detail-card glass-card">
                <span class="detail-label">Est. Delivery</span>
                <span class="detail-val">{{ shipment()!.estimatedDelivery ? (shipment()!.estimatedDelivery! | date:'mediumDate') : 'TBD' }}</span>
              </div>
            </div>

            <!-- Timeline -->
            @if (shipment()!.trackingHistory.length) {
              <div class="timeline-card glass-card">
                <h3>Tracking History</h3>
                <div class="timeline">
                  @for (event of shipment()!.trackingHistory; track event.timestamp; let first = $first) {
                    <div class="timeline-item" [class.active]="first">
                      <div class="tl-dot" [class.tl-dot-active]="first"></div>
                      <div class="tl-content">
                        <div class="tl-header">
                          <span class="tl-status">{{ event.status }}</span>
                          <span class="tl-time">{{ event.timestamp | date:'MMM d, h:mm a' }}</span>
                        </div>
                        <span class="tl-location">📍 {{ event.location }}</span>
                        @if (event.remarks) { <span class="tl-remarks">{{ event.remarks }}</span> }
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .track-page { min-height: 100vh; position: relative; }
    .track-bg { position: fixed; inset: 0; z-index: 0; overflow: hidden; }
    .orb { position: absolute; border-radius: 50%; filter: blur(100px); animation: float 10s ease-in-out infinite; }
    .orb-1 { width: 600px; height: 600px; background: rgba(6,182,212,0.1); top: -200px; right: -100px; }
    .orb-2 { width: 400px; height: 400px; background: rgba(99,102,241,0.08); bottom: -100px; left: -100px; animation-delay: -5s; }
    .grid-lines { position: absolute; inset: 0; background-image: linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px); background-size: 80px 80px; }

    .track-nav { position: relative; z-index: 10; display: flex; align-items: center; justify-content: space-between; padding: 20px 48px; border-bottom: 1px solid var(--border); background: rgba(8,8,16,0.6); backdrop-filter: blur(20px); }
    .nav-logo { display: flex; align-items: center; gap: 10px; text-decoration: none; color: var(--text-primary); font-family: 'Poppins',sans-serif; font-weight: 800; font-size: 18px; }

    .track-content { position: relative; z-index: 1; max-width: 800px; margin: 0 auto; padding: 60px 24px; }
    .track-header { text-align: center; margin-bottom: 40px; }
    .track-header h1 { font-size: 36px; font-weight: 800; margin-bottom: 8px; }
    .track-header p { color: var(--text-muted); font-size: 16px; }

    .track-form { margin-bottom: 24px; }
    .track-input-wrap {
      display: flex; align-items: center; gap: 12px;
      background: var(--bg-card); border: 1px solid var(--border);
      border-radius: var(--radius-lg); padding: 8px 8px 8px 16px;
      transition: var(--transition);
      &:focus-within { border-color: var(--accent-cyan); box-shadow: 0 0 0 3px rgba(6,182,212,0.1); }
    }
    .track-icon { font-size: 18px; flex-shrink: 0; }
    .track-input { flex: 1; background: none; border: none; outline: none; color: var(--text-primary); font-size: 15px; &::placeholder { color: var(--text-muted); } }

    .track-error { padding: 14px 18px; border-radius: var(--radius-md); background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.2); color: #f87171; font-size: 14px; display: flex; align-items: center; gap: 8px; margin-bottom: 20px; }

    .track-result { display: flex; flex-direction: column; gap: 16px; }
    .result-header { padding: 20px 24px; display: flex; align-items: center; justify-content: space-between; }
    .tracking-label { display: block; font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
    .tracking-num { font-size: 20px; font-weight: 800; font-family: 'Poppins',sans-serif; color: var(--accent-cyan); }

    .route-card { padding: 24px; display: flex; align-items: center; gap: 16px; }
    .route-point { display: flex; align-items: flex-start; gap: 12px; flex: 1; }
    .route-dot { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; margin-top: 4px; }
    .dot-from { background: var(--accent-blue); box-shadow: 0 0 8px rgba(99,102,241,0.5); }
    .dot-to { background: var(--accent-green); box-shadow: 0 0 8px rgba(16,185,129,0.5); }
    .route-label { display: block; font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .route-city { display: block; font-size: 15px; font-weight: 700; color: var(--text-primary); }
    .route-loc { display: block; font-size: 13px; color: var(--text-secondary); }
    .route-line { flex: 1; position: relative; height: 2px; background: var(--border); margin: 0 8px; }
    .route-progress { position: absolute; left: 0; top: 0; height: 100%; background: linear-gradient(90deg, var(--accent-blue), var(--accent-cyan)); border-radius: 1px; transition: width 1s ease; }
    .route-icon-mid { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 18px; }

    .details-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .detail-card { padding: 16px 20px; }
    .detail-label { display: block; font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
    .detail-val { font-size: 15px; font-weight: 600; color: var(--text-primary); }

    .timeline-card { padding: 24px; }
    .timeline-card h3 { font-size: 16px; font-weight: 700; margin-bottom: 20px; }
    .timeline { display: flex; flex-direction: column; gap: 0; }
    .timeline-item { display: flex; gap: 16px; padding-bottom: 20px; position: relative;
      &:not(:last-child)::before { content: ''; position: absolute; left: 5px; top: 14px; bottom: 0; width: 2px; background: var(--border); }
      &.active .tl-dot { background: var(--accent-cyan); box-shadow: 0 0 10px rgba(6,182,212,0.5); }
    }
    .tl-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--border); flex-shrink: 0; margin-top: 4px; z-index: 1; }
    .tl-content { flex: 1; }
    .tl-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
    .tl-status { font-size: 14px; font-weight: 600; color: var(--text-primary); }
    .tl-time { font-size: 12px; color: var(--text-muted); }
    .tl-location { display: block; font-size: 13px; color: var(--text-secondary); margin-bottom: 2px; }
    .tl-remarks { display: block; font-size: 12px; color: var(--text-muted); font-style: italic; }

    .spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }

    @media (max-width: 640px) {
      .track-nav { padding: 16px 20px; }
      .route-card { flex-direction: column; }
      .route-line { width: 2px; height: 40px; margin: 0; }
      .details-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class PublicTrackComponent {
  private fb = inject(FormBuilder);
  private shipmentSvc = inject(ShipmentService);
  private route = inject(ActivatedRoute);

  loading = signal(false);
  shipment = signal<ShipmentDto | null>(null);
  error = signal('');

  form = this.fb.group({ trackingNumber: ['', Validators.required] });

  track(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set('');
    this.shipment.set(null);
    this.shipmentSvc.track(this.form.value.trackingNumber!).subscribe({
      next: (r: ApiResponse<ShipmentDto>) => {
        if (r.succeeded) this.shipment.set(r.data);
        else this.error.set(r.message ?? 'Shipment not found.');
        this.loading.set(false);
      },
      error: () => { this.error.set('Shipment not found. Please check the tracking number.'); this.loading.set(false); }
    });
  }

  getStatusColor(status: string): string {
    const map: Record<string, string> = { Delivered: 'green', InTransit: 'cyan', Pending: 'orange', Cancelled: 'red', FailedDelivery: 'red', Booked: 'blue', AtWarehouse: 'violet', OutForDelivery: 'cyan' };
    return map[status] ?? 'blue';
  }

  getProgress(): number {
    const steps: Record<string, number> = { Pending: 5, Booked: 15, PickedUp: 30, InTransit: 50, AtWarehouse: 65, OutForDelivery: 80, Delivered: 100, FailedDelivery: 80, Cancelled: 0, Returned: 20 };
    return steps[this.shipment()?.status ?? ''] ?? 0;
  }
}
