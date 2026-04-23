import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ShipmentService } from '../../../core/services/shipment.service';
import { ToastService } from '../../../core/services/toast.service';
import { ShipmentDto } from '../../../core/models/shipment.models';
import { ApiResponse } from '../../../core/models/api.models';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-shipment-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, CommonModule],
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('400ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <div class="page" [@fadeUp]>
      <div class="page-header">
        <div>
          <a routerLink="/shipments" class="back-link">← Back to Shipments</a>
          <h1 class="page-title">New Shipment</h1>
        </div>
      </div>

      <form [formGroup]="form" (ngSubmit)="submit()" class="shipment-form">
        <div class="form-grid">
          <!-- Sender -->
          <div class="form-section glass-card">
            <h3 class="section-title">
              <span class="section-icon">📤</span> Sender Details
            </h3>
            <div class="fields-grid">
              <div class="form-group">
                <label>Sender Name *</label>
                <input formControlName="senderName" type="text" class="form-control" placeholder="Full name" />
              </div>
              <div class="form-group">
                <label>Phone *</label>
                <input formControlName="senderPhone" type="tel" class="form-control" placeholder="+91 XXXXX XXXXX" />
              </div>
              <div class="form-group full">
                <label>Address *</label>
                <input formControlName="senderAddress" type="text" class="form-control" placeholder="Street address" />
              </div>
              <div class="form-group">
                <label>City *</label>
                <input formControlName="senderCity" type="text" class="form-control" placeholder="City" />
              </div>
              <div class="form-group">
                <label>State *</label>
                <input formControlName="senderState" type="text" class="form-control" placeholder="State" />
              </div>
              <div class="form-group">
                <label>Country *</label>
                <input formControlName="senderCountry" type="text" class="form-control" placeholder="Country" />
              </div>
              <div class="form-group">
                <label>Postal Code</label>
                <input formControlName="senderPostalCode" type="text" class="form-control" placeholder="PIN/ZIP" />
              </div>
            </div>
          </div>

          <!-- Recipient -->
          <div class="form-section glass-card">
            <h3 class="section-title">
              <span class="section-icon">📥</span> Recipient Details
            </h3>
            <div class="fields-grid">
              <div class="form-group">
                <label>Recipient Name *</label>
                <input formControlName="recipientName" type="text" class="form-control" placeholder="Full name" />
              </div>
              <div class="form-group">
                <label>Phone *</label>
                <input formControlName="recipientPhone" type="tel" class="form-control" placeholder="+91 XXXXX XXXXX" />
              </div>
              <div class="form-group full">
                <label>Address *</label>
                <input formControlName="recipientAddress" type="text" class="form-control" placeholder="Street address" />
              </div>
              <div class="form-group">
                <label>City *</label>
                <input formControlName="recipientCity" type="text" class="form-control" placeholder="City" />
              </div>
              <div class="form-group">
                <label>State *</label>
                <input formControlName="recipientState" type="text" class="form-control" placeholder="State" />
              </div>
              <div class="form-group">
                <label>Country *</label>
                <input formControlName="recipientCountry" type="text" class="form-control" placeholder="Country" />
              </div>
              <div class="form-group">
                <label>Postal Code</label>
                <input formControlName="recipientPostalCode" type="text" class="form-control" placeholder="PIN/ZIP" />
              </div>
            </div>
          </div>

          <!-- Cargo -->
          <div class="form-section glass-card full-width">
            <h3 class="section-title">
              <span class="section-icon">📦</span> Cargo Details
            </h3>
            <div class="fields-grid">
              <div class="form-group full">
                <label>Cargo Description *</label>
                <input formControlName="cargoDescription" type="text" class="form-control" placeholder="Describe the cargo contents" />
              </div>
              <div class="form-group">
                <label>Weight (kg) *</label>
                <input formControlName="weightKg" type="number" class="form-control" placeholder="0.0" min="0.1" step="0.1" />
              </div>
              <div class="form-group">
                <label>Volume (m³)</label>
                <input formControlName="volumeM3" type="number" class="form-control" placeholder="0.0" min="0" step="0.01" />
              </div>
              <div class="form-group">
                <label>Quantity *</label>
                <input formControlName="quantity" type="number" class="form-control" placeholder="1" min="1" />
              </div>
              <div class="form-group">
                <label>Declared Value (₹)</label>
                <input formControlName="declaredValue" type="number" class="form-control" placeholder="0" min="0" />
              </div>
              <div class="form-group">
                <label>Cargo Type *</label>
                <select formControlName="cargoType" class="form-control">
                  <option value="0">Standard</option>
                  <option value="1">Fragile</option>
                  <option value="2">Perishable</option>
                  <option value="3">Hazardous</option>
                  <option value="4">Valuable</option>
                  <option value="5">Oversized</option>
                </select>
              </div>
              <div class="form-group">
                <label>Service Type *</label>
                <select formControlName="serviceType" class="form-control">
                  <option value="0">Standard</option>
                  <option value="1">Express</option>
                  <option value="2">Same Day</option>
                  <option value="3">International</option>
                  <option value="4">Economy</option>
                </select>
              </div>
              <div class="form-group">
                <label>Payment Mode *</label>
                <select formControlName="paymentMode" class="form-control">
                  <option value="0">Prepaid</option>
                  <option value="1">Cash on Delivery</option>
                  <option value="2">Third Party</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div class="form-actions">
          <a routerLink="/shipments" class="btn btn-ghost">Cancel</a>
          <button type="submit" class="btn btn-primary btn-lg" [disabled]="loading()">
            @if (loading()) { <span class="spinner"></span> Creating... }
            @else { Create Shipment → }
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .page { padding: 32px; max-width: 1200px; }
    .page-header { margin-bottom: 28px; }
    .back-link { color: var(--text-muted); font-size: 13px; display: block; margin-bottom: 8px; transition: var(--transition-fast); &:hover { color: var(--accent-blue); } }
    .page-title { font-size: 24px; font-weight: 800; }

    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
    .form-section { padding: 24px; }
    .form-section.full-width { grid-column: span 2; }
    .section-title { font-size: 15px; font-weight: 700; margin-bottom: 20px; display: flex; align-items: center; gap: 8px; }
    .section-icon { font-size: 18px; }

    .fields-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .form-group.full { grid-column: span 2; }
    .form-group label { display: block; font-size: 12px; font-weight: 600; color: var(--text-secondary); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em; }

    .form-actions { display: flex; justify-content: flex-end; gap: 12px; }
    .spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }

    @media (max-width: 768px) {
      .page { padding: 16px; }
      .form-grid { grid-template-columns: 1fr; }
      .form-section.full-width { grid-column: span 1; }
      .fields-grid { grid-template-columns: 1fr; }
      .form-group.full { grid-column: span 1; }
    }
  `]
})
export class ShipmentFormComponent {
  private fb = inject(FormBuilder);
  private svc = inject(ShipmentService);
  private router = inject(Router);
  private toast = inject(ToastService);

  loading = signal(false);

  form = this.fb.group({
    senderName: ['', Validators.required],
    senderPhone: ['', Validators.required],
    senderAddress: ['', Validators.required],
    senderCity: ['', Validators.required],
    senderState: ['', Validators.required],
    senderCountry: ['', Validators.required],
    senderPostalCode: [''],
    recipientName: ['', Validators.required],
    recipientPhone: ['', Validators.required],
    recipientAddress: ['', Validators.required],
    recipientCity: ['', Validators.required],
    recipientState: ['', Validators.required],
    recipientCountry: ['', Validators.required],
    recipientPostalCode: [''],
    cargoDescription: ['', Validators.required],
    weightKg: [null as number | null, [Validators.required, Validators.min(0.1)]],
    volumeM3: [null as number | null],
    quantity: [1, [Validators.required, Validators.min(1)]],
    declaredValue: [null as number | null],
    cargoType: [0, Validators.required],
    serviceType: [0, Validators.required],
    paymentMode: [0, Validators.required],
  });

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); this.toast.error('Please fill all required fields.'); return; }
    this.loading.set(true);
    this.svc.create(this.form.value as any).subscribe({
      next: (r: ApiResponse<ShipmentDto>) => {
        if (r.succeeded) {
          this.toast.success(`Shipment created! Tracking: ${r.data.trackingNumber}`);
          this.router.navigate(['/shipments', r.data.id]);
        } else {
          this.toast.error(r.message);
        }
        this.loading.set(false);
      },
      error: (err: any) => { this.toast.error(err.error?.message ?? 'Failed to create shipment.'); this.loading.set(false); }
    });
  }
}
