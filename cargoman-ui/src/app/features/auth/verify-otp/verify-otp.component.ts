import { Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ApiResponse } from '../../../core/models/api.models';

@Component({
  selector: 'app-verify-otp',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="auth-page">
      <div class="auth-bg">
        <div class="bg-orb orb-1"></div>
        <div class="grid-overlay"></div>
      </div>
      <div class="auth-card">
        <div class="otp-icon">📧</div>
        <h1 class="auth-title">Verify your email</h1>
        <p class="auth-sub">We sent a 6-digit code to <strong>{{ email() }}</strong></p>

        <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
          <div class="form-group">
            <label>OTP Code</label>
            <input formControlName="otp" type="text" class="form-control otp-input"
                   placeholder="000000" maxlength="6" />
          </div>

          <button type="submit" class="btn btn-primary w-full btn-lg" [disabled]="loading()">
            @if (loading()) { <span class="spinner"></span> Verifying... }
            @else { Verify Email → }
          </button>
        </form>

        <button class="resend-btn" (click)="resend()" [disabled]="resendCooldown() > 0">
          @if (resendCooldown() > 0) { Resend in {{ resendCooldown() }}s }
          @else { Resend OTP }
        </button>
      </div>
    </div>
  `,
  styles: [`
    .auth-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; position: relative; padding: 24px; }
    .auth-bg { position: fixed; inset: 0; overflow: hidden; z-index: 0; }
    .bg-orb { position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.12; animation: float 8s ease-in-out infinite; }
    .orb-1 { width: 500px; height: 500px; background: var(--accent-cyan); top: -100px; left: 50%; transform: translateX(-50%); }
    .grid-overlay { position: absolute; inset: 0; background-image: linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px); background-size: 60px 60px; }
    .auth-card { position: relative; z-index: 1; width: 100%; max-width: 400px; background: rgba(13,13,26,0.85); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 40px; backdrop-filter: blur(40px); text-align: center; }
    .otp-icon { font-size: 48px; margin-bottom: 16px; }
    .auth-title { font-size: 24px; font-weight: 800; margin-bottom: 8px; }
    .auth-sub { color: var(--text-muted); font-size: 14px; margin-bottom: 28px; }
    .auth-form { display: flex; flex-direction: column; gap: 20px; }
    .otp-input { text-align: center; font-size: 24px; letter-spacing: 0.3em; font-weight: 700; }
    .resend-btn { background: none; border: none; color: var(--accent-blue); cursor: pointer; font-size: 14px; margin-top: 16px; &:disabled { color: var(--text-muted); cursor: default; } }
    .spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }
  `]
})
export class VerifyOtpComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  loading = signal(false);
  email = signal('');
  resendCooldown = signal(0);

  form = this.fb.group({
    otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
  });

  ngOnInit(): void {
    this.email.set(this.route.snapshot.queryParamMap.get('email') ?? '');
  }

  submit(): void {
    if (this.form.invalid || !this.email()) return;
    this.loading.set(true);
    this.auth.verifyOtp({ email: this.email(), otp: this.form.value.otp! }).subscribe({
      next: (res: ApiResponse<any>) => {
        if (res.succeeded) {
          this.toast.success('Email verified! You can now log in.');
          this.router.navigate(['/auth/login']);
        } else {
          this.toast.error(res.message);
        }
        this.loading.set(false);
      },
      error: (err: any) => { this.toast.error(err.error?.message ?? 'Verification failed.'); this.loading.set(false); }
    });
  }

  resend(): void {
    if (!this.email()) return;
    this.auth.resendOtp(this.email()).subscribe({
      next: () => {
        this.toast.info('OTP resent to your email.');
        this.resendCooldown.set(60);
        const interval = setInterval(() => {
          this.resendCooldown.update((v: number) => { if (v <= 1) { clearInterval(interval); return 0; } return v - 1; });
        }, 1000);
      }
    });
  }
}
