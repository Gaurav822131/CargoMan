import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiResponse } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { ToastService } from '../../core/services/toast.service';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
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
        <h1 class="page-title">Profile</h1>
        <p class="page-sub">Manage your account settings</p>
      </div>

      <div class="profile-grid">
        <!-- Profile Card -->
        <div class="glass-card profile-card">
          <div class="avatar-section">
            <div class="avatar-lg">{{ initials() }}</div>
            <div class="avatar-info">
              <h2 class="profile-name">{{ auth.currentUser()?.fullName }}</h2>
              <span class="badge badge-blue">{{ auth.userRole }}</span>
              <span class="profile-email">{{ auth.currentUser()?.email }}</span>
            </div>
          </div>

          @if (userDetail()) {
            <div class="profile-details">
              <div class="detail-row">
                <span class="detail-label">Department</span>
                <span class="detail-val">{{ userDetail()!.department || '—' }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Account Status</span>
                <span class="badge" [class]="userDetail()!.isActive ? 'badge-green' : 'badge-red'">
                  {{ userDetail()!.isActive ? 'Active' : 'Inactive' }}
                </span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Email Verified</span>
                <span class="badge" [class]="userDetail()!.isEmailVerified ? 'badge-green' : 'badge-orange'">
                  {{ userDetail()!.isEmailVerified ? 'Verified' : 'Unverified' }}
                </span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Member Since</span>
                <span class="detail-val">{{ userDetail()!.createdAt | date:'mediumDate' }}</span>
              </div>
            </div>
          }
        </div>

        <!-- Change Password -->
        <div class="glass-card pwd-card">
          <h3 class="section-title">Change Password</h3>
          <form [formGroup]="pwdForm" (ngSubmit)="changePassword()" class="pwd-form">
            <div class="form-group">
              <label>Current Password</label>
              <input formControlName="currentPassword" type="password" class="form-control" placeholder="••••••••" />
            </div>
            <div class="form-group">
              <label>New Password</label>
              <input formControlName="newPassword" type="password" class="form-control" placeholder="Min. 8 characters" />
            </div>
            <div class="form-group">
              <label>Confirm New Password</label>
              <input formControlName="confirmPassword" type="password" class="form-control" placeholder="Repeat new password" />
            </div>
            @if (pwdForm.errors?.['mismatch'] && pwdForm.get('confirmPassword')?.touched) {
              <p class="form-error">Passwords do not match.</p>
            }
            <button type="submit" class="btn btn-primary" [disabled]="changingPwd()">
              @if (changingPwd()) { <span class="spinner"></span> } Update Password
            </button>
          </form>
        </div>

        <!-- Session Info -->
        <div class="glass-card session-card">
          <h3 class="section-title">Session</h3>
          <div class="session-info">
            <div class="session-item">
              <span class="session-label">Token Status</span>
              <span class="badge badge-green">Active</span>
            </div>
            <div class="session-item">
              <span class="session-label">Role</span>
              <span class="session-val">{{ auth.userRole }}</span>
            </div>
          </div>
          <button class="btn btn-danger btn-sm logout-btn" (click)="auth.logout()">
            Sign Out
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 32px; max-width: 1000px; }
    .page-header { margin-bottom: 28px; }
    .page-title { font-size: 24px; font-weight: 800; margin-bottom: 4px; }
    .page-sub { color: var(--text-muted); font-size: 14px; }

    .profile-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .profile-card { padding: 28px; grid-column: span 2; }
    .avatar-section { display: flex; align-items: center; gap: 20px; margin-bottom: 24px; }
    .avatar-lg { width: 72px; height: 72px; border-radius: 20px; background: linear-gradient(135deg, var(--accent-blue), var(--accent-violet)); display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: 800; color: #fff; flex-shrink: 0; }
    .avatar-info { display: flex; flex-direction: column; gap: 6px; }
    .profile-name { font-size: 22px; font-weight: 800; }
    .profile-email { font-size: 14px; color: var(--text-muted); }

    .profile-details { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; padding-top: 20px; border-top: 1px solid var(--border); }
    .detail-row { display: flex; flex-direction: column; gap: 4px; }
    .detail-label { font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .detail-val { font-size: 14px; font-weight: 600; color: var(--text-primary); }

    .pwd-card { padding: 28px; }
    .section-title { font-size: 16px; font-weight: 700; margin-bottom: 20px; }
    .pwd-form { display: flex; flex-direction: column; gap: 16px; }
    .form-group label { display: block; font-size: 12px; font-weight: 600; color: var(--text-secondary); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
    .form-error { color: var(--accent-red); font-size: 13px; margin-top: -8px; }

    .session-card { padding: 28px; }
    .session-info { display: flex; flex-direction: column; gap: 12px; margin-bottom: 20px; }
    .session-item { display: flex; align-items: center; justify-content: space-between; }
    .session-label { font-size: 13px; color: var(--text-secondary); }
    .session-val { font-size: 13px; font-weight: 600; color: var(--text-primary); }
    .logout-btn { width: 100%; }

    .spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }

    @media (max-width: 768px) {
      .page { padding: 16px; }
      .profile-grid { grid-template-columns: 1fr; }
      .profile-card { grid-column: span 1; }
    }
  `]
})
export class ProfileComponent implements OnInit {
  auth = inject(AuthService);
  private userSvc = inject(UserService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  userDetail = signal<any>(null);
  changingPwd = signal(false);

  pwdForm = this.fb.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  }, { validators: (g) => g.get('newPassword')?.value !== g.get('confirmPassword')?.value ? { mismatch: true } : null });

  ngOnInit(): void {
    this.userSvc.getMe().subscribe((r: ApiResponse<any>) => { if (r.succeeded) this.userDetail.set(r.data); });
  }

  get initials(): () => string {
    return () => {
      const name = this.auth.currentUser()?.fullName ?? '';
      return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
    };
  }

  changePassword(): void {
    if (this.pwdForm.invalid) { this.pwdForm.markAllAsTouched(); return; }
    this.toast.info('Password change requires backend /users/change-password endpoint.');
  }
}
