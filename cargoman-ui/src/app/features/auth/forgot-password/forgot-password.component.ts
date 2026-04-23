import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-bg">
        <div class="bg-orb orb-1"></div>
        <div class="grid-overlay"></div>
      </div>
      <div class="auth-card">
        @if (!step2()) {
          <div class="otp-icon">🔐</div>
          <h1 class="auth-title">Reset password</h1>
          <p class="auth-sub">Enter your email to receive a reset code</p>
          <form [formGroup]="emailForm" (ngSubmit)="sendOtp()" class="auth-form">
            <div class="form-group">
              <label>Email address</label>
              <input formControlName="email" type="email" class="form-control" placeholder="you@company.com" />
            </div>
            <button type="submit" class="btn btn-primary w-full btn-lg" [disabled]="loading()">
              @if (loading()) { <span class="spinner"></span> Sending... }
              @else { Send Reset Code → }
            </button>
          </form>
        } @else {
          <div class="otp-icon">🔑</div>
          <h1 class="auth-title">Set new password</h1>
          <p class="auth-sub">Enter the OTP sent to <strong>{{ emailForm.value.email }}</strong></p>
          <form [formGroup]="resetForm" (ngSubmit)="resetPassword()" class="auth-form">
            <div class="form-group">
              <label>OTP Code</label>
              <input formControlName="otp" type="text" class="form-control otp-input" placeholder="000000" maxlength="6" />
            </div>
            <div class="form-group">
              <label>New Password</label>
              <input formControlName="newPassword" type="password" class="form-control" placeholder="Min. 8 characters" />
            </div>
            <button type="submit" class="btn btn-primary w-full btn-lg" [disabled]="loading()">
              @if (loading()) { <span class="spinner"></span> Resetting... }
              @else { Reset Password → }
            </button>
          </form>
        }
        <p class="auth-footer"><a routerLink="/auth/login">← Back to login</a></p>
      </div>
    </div>
  `,
  styles: [`
    .auth-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; position: relative; padding: 24px; }
    .auth-bg { position: fixed; inset: 0; overflow: hidden; z-index: 0; }
    .bg-orb { position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.12; animation: float 8s ease-in-out infinite; }
    .orb-1 { width: 500px; height: 500px; background: var(--accent-orange); top: -100px; right: -100px; }
    .grid-overlay { position: absolute; inset: 0; background-image: linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px); background-size: 60px 60px; }
    .auth-card { position: relative; z-index: 1; width: 100%; max-width: 400px; background: rgba(13,13,26,0.85); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 40px; backdrop-filter: blur(40px); text-align: center; }
    .otp-icon { font-size: 48px; margin-bottom: 16px; }
    .auth-title { font-size: 24px; font-weight: 800; margin-bottom: 8px; }
    .auth-sub { color: var(--text-muted); font-size: 14px; margin-bottom: 28px; }
    .auth-form { display: flex; flex-direction: column; gap: 20px; text-align: left; }
    .otp-input { text-align: center; font-size: 24px; letter-spacing: 0.3em; font-weight: 700; }
    .auth-footer { text-align: center; font-size: 14px; color: var(--text-muted); margin-top: 20px; }
    .spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }
  `]
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  loading = signal(false);
  step2 = signal(false);

  emailForm = this.fb.group({ email: ['', [Validators.required, Validators.email]] });
  resetForm = this.fb.group({
    otp: ['', [Validators.required, Validators.minLength(6)]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]]
  });

  sendOtp(): void {
    if (this.emailForm.invalid) return;
    this.loading.set(true);
    this.auth.forgotPassword({ email: this.emailForm.value.email! }).subscribe({
      next: () => { this.toast.info('Reset code sent to your email.'); this.step2.set(true); this.loading.set(false); },
      error: () => { this.loading.set(false); }
    });
  }

  resetPassword(): void {
    if (this.resetForm.invalid) return;
    this.loading.set(true);
    this.auth.resetPassword({
      email: this.emailForm.value.email!,
      otp: this.resetForm.value.otp!,
      newPassword: this.resetForm.value.newPassword!
    }).subscribe({
      next: res => {
        if (res.succeeded) { this.toast.success('Password reset! Please log in.'); this.router.navigate(['/auth/login']); }
        else { this.toast.error(res.message); }
        this.loading.set(false);
      },
      error: err => { this.toast.error(err.error?.message ?? 'Reset failed.'); this.loading.set(false); }
    });
  }
}
