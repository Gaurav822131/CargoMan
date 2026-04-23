import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ApiResponse } from '../../../core/models/api.models';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(30px)' }),
        animate('500ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <div class="auth-page">
      <div class="auth-bg">
        <div class="bg-orb orb-1"></div>
        <div class="bg-orb orb-2"></div>
        <div class="bg-orb orb-3"></div>
        <div class="grid-overlay"></div>
      </div>

      <div class="auth-card" [@fadeUp]>
        <div class="auth-logo">
          <svg width="40" height="40" viewBox="0 0 28 28" fill="none">
            <path d="M4 8L14 3L24 8V20L14 25L4 20V8Z" stroke="url(#g1)" stroke-width="1.5" fill="none"/>
            <defs><linearGradient id="g1" x1="4" y1="3" x2="24" y2="25" gradientUnits="userSpaceOnUse">
              <stop stop-color="#6366f1"/><stop offset="1" stop-color="#06b6d4"/>
            </linearGradient></defs>
          </svg>
          <span class="auth-brand">CargoMan</span>
        </div>

        <h1 class="auth-title">Welcome back</h1>
        <p class="auth-sub">Sign in to your intelligence platform</p>

        <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
          <div class="form-group">
            <label>Email address</label>
            <input formControlName="email" type="email" class="form-control"
                   placeholder="you@company.com"
                   [class.error]="form.get('email')?.invalid && form.get('email')?.touched" />
          </div>

          <div class="form-group">
            <label>Password</label>
            <div class="input-wrap">
              <input formControlName="password" [type]="showPwd() ? 'text' : 'password'"
                     class="form-control" placeholder="••••••••"
                     [class.error]="form.get('password')?.invalid && form.get('password')?.touched" />
              <button type="button" class="pwd-toggle" (click)="showPwd.set(!showPwd())">
                {{ showPwd() ? '🙈' : '👁' }}
              </button>
            </div>
          </div>

          <div class="auth-links">
            <a routerLink="/auth/forgot-password" class="forgot-link">Forgot password?</a>
          </div>

          <button type="submit" class="btn btn-primary w-full btn-lg" [disabled]="loading()">
            @if (loading()) { <span class="spinner"></span> Signing in... }
            @else { Sign In → }
          </button>
        </form>

        <div class="auth-divider"><span>or</span></div>

        <a href="http://localhost:5001/api/v1/auth/google" class="btn btn-secondary w-full">
          <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          Continue with Google
        </a>

        <p class="auth-footer">
          Don't have an account? <a routerLink="/auth/register">Create one</a>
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
    .bg-orb {
      position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.15;
      animation: float 8s ease-in-out infinite;
    }
    .orb-1 { width: 600px; height: 600px; background: var(--accent-blue); top: -200px; left: -200px; }
    .orb-2 { width: 400px; height: 400px; background: var(--accent-violet); bottom: -100px; right: -100px; animation-delay: -3s; }
    .orb-3 { width: 300px; height: 300px; background: var(--accent-cyan); top: 50%; left: 50%; animation-delay: -6s; }
    .grid-overlay {
      position: absolute; inset: 0;
      background-image: linear-gradient(rgba(99,102,241,0.05) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(99,102,241,0.05) 1px, transparent 1px);
      background-size: 60px 60px;
    }

    .auth-card {
      position: relative; z-index: 1;
      width: 100%; max-width: 420px;
      background: rgba(13,13,26,0.8);
      border: 1px solid var(--border);
      border-radius: var(--radius-xl);
      padding: 40px;
      backdrop-filter: blur(40px);
      box-shadow: 0 32px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(99,102,241,0.1);
    }

    .auth-logo {
      display: flex; align-items: center; gap: 10px; margin-bottom: 32px;
    }
    .auth-brand { font-family: 'Poppins',sans-serif; font-weight: 800; font-size: 20px; }

    .auth-title { font-size: 28px; font-weight: 800; margin-bottom: 6px; }
    .auth-sub { color: var(--text-muted); font-size: 14px; margin-bottom: 32px; }

    .auth-form { display: flex; flex-direction: column; gap: 20px; }

    .input-wrap { position: relative; }
    .input-wrap .form-control { padding-right: 44px; }
    .pwd-toggle {
      position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
      background: none; border: none; cursor: pointer; font-size: 16px;
    }

    .auth-links { display: flex; justify-content: flex-end; margin-top: -8px; }
    .forgot-link { font-size: 13px; color: var(--accent-blue); }

    .auth-divider {
      display: flex; align-items: center; gap: 12px; margin: 20px 0;
      &::before, &::after { content: ''; flex: 1; height: 1px; background: var(--border); }
      span { font-size: 12px; color: var(--text-muted); }
    }

    .auth-footer { text-align: center; font-size: 14px; color: var(--text-muted); margin-top: 20px; }

    .spinner {
      width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3);
      border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite;
    }
  `]
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  loading = signal(false);
  showPwd = signal(false);

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.auth.login(this.form.value as any).subscribe({
      next: (res: ApiResponse<any>) => {
        if (res.succeeded) {
          this.toast.success(`Welcome back, ${res.data.user.fullName}!`);
          this.router.navigate(['/dashboard']);
        } else {
          this.toast.error(res.message);
        }
        this.loading.set(false);
      },
      error: (err: any) => {
        this.toast.error(err.error?.message ?? 'Login failed. Please try again.');
        this.loading.set(false);
      }
    });
  }
}
