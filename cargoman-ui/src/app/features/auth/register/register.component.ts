import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-bg">
        <div class="bg-orb orb-1"></div>
        <div class="bg-orb orb-2"></div>
        <div class="grid-overlay"></div>
      </div>

      <div class="auth-card wide">
        <div class="auth-logo">
          <svg width="32" height="32" viewBox="0 0 28 28" fill="none">
            <path d="M4 8L14 3L24 8V20L14 25L4 20V8Z" stroke="url(#g2)" stroke-width="1.5" fill="none"/>
            <defs><linearGradient id="g2" x1="4" y1="3" x2="24" y2="25" gradientUnits="userSpaceOnUse">
              <stop stop-color="#6366f1"/><stop offset="1" stop-color="#06b6d4"/>
            </linearGradient></defs>
          </svg>
          <span class="auth-brand">CargoMan</span>
        </div>

        <h1 class="auth-title">Create account</h1>
        <p class="auth-sub">Join the cargo intelligence platform</p>

        <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
          <div class="form-row">
            <div class="form-group">
              <label>First Name</label>
              <input formControlName="firstName" type="text" class="form-control" placeholder="John" />
            </div>
            <div class="form-group">
              <label>Last Name</label>
              <input formControlName="lastName" type="text" class="form-control" placeholder="Doe" />
            </div>
          </div>

          <div class="form-group">
            <label>Email address</label>
            <input formControlName="email" type="email" class="form-control" placeholder="you@company.com" />
          </div>

          <div class="form-group">
            <label>Phone Number</label>
            <input formControlName="phoneNumber" type="tel" class="form-control" placeholder="+1 234 567 8900" />
          </div>

          <div class="form-group">
            <label>Password</label>
            <input formControlName="password" type="password" class="form-control" placeholder="Min. 8 characters" />
          </div>

          <button type="submit" class="btn btn-primary w-full btn-lg" [disabled]="loading()">
            @if (loading()) { <span class="spinner"></span> Creating account... }
            @else { Create Account → }
          </button>
        </form>

        <p class="auth-footer">
          Already have an account? <a routerLink="/auth/login">Sign in</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      position: relative; padding: 24px;
    }
    .auth-bg { position: fixed; inset: 0; overflow: hidden; z-index: 0; }
    .bg-orb { position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.12; animation: float 8s ease-in-out infinite; }
    .orb-1 { width: 500px; height: 500px; background: var(--accent-violet); top: -150px; right: -100px; }
    .orb-2 { width: 400px; height: 400px; background: var(--accent-cyan); bottom: -100px; left: -100px; animation-delay: -4s; }
    .grid-overlay {
      position: absolute; inset: 0;
      background-image: linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px);
      background-size: 60px 60px;
    }
    .auth-card {
      position: relative; z-index: 1; width: 100%; max-width: 420px;
      background: rgba(13,13,26,0.85); border: 1px solid var(--border);
      border-radius: var(--radius-xl); padding: 40px;
      backdrop-filter: blur(40px);
      box-shadow: 0 32px 80px rgba(0,0,0,0.5);
    }
    .auth-card.wide { max-width: 480px; }
    .auth-logo { display: flex; align-items: center; gap: 10px; margin-bottom: 28px; }
    .auth-brand { font-family: 'Poppins',sans-serif; font-weight: 800; font-size: 20px; }
    .auth-title { font-size: 26px; font-weight: 800; margin-bottom: 6px; }
    .auth-sub { color: var(--text-muted); font-size: 14px; margin-bottom: 28px; }
    .auth-form { display: flex; flex-direction: column; gap: 18px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .auth-footer { text-align: center; font-size: 14px; color: var(--text-muted); margin-top: 20px; }
    .spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }
  `]
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  loading = signal(false);

  form = this.fb.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.auth.register(this.form.value as any).subscribe({
      next: res => {
        if (res.succeeded) {
          this.toast.success('Account created! Check your email for the OTP.');
          this.router.navigate(['/auth/verify-otp'], { queryParams: { email: this.form.value.email } });
        } else {
          this.toast.error(res.message);
        }
        this.loading.set(false);
      },
      error: err => {
        this.toast.error(err.error?.message ?? 'Registration failed.');
        this.loading.set(false);
      }
    });
  }
}
