import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  LoginRequest, RegisterRequest, VerifyOtpRequest, ForgotPasswordRequest,
  ResetPasswordRequest, AuthResponse, UserProfileDto
} from '../models/auth.models';
import { ApiResponse } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private base = `${environment.apiUrl}/auth`;

  currentUser = signal<UserProfileDto | null>(this.loadUser());

  private loadUser(): UserProfileDto | null {
    try {
      const raw = localStorage.getItem('cargo_user');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  get token(): string | null { return localStorage.getItem('cargo_token'); }
  get refreshToken(): string | null { return localStorage.getItem('cargo_refresh'); }
  get isLoggedIn(): boolean { return !!this.token; }
  get userRole(): string { return this.currentUser()?.role ?? ''; }

  isStaff(): boolean {
    const staffRoles = ['SuperAdmin','OperationsManager','WarehouseManager','FinanceOfficer','Dispatcher','SupportAgent'];
    return staffRoles.includes(this.userRole);
  }

  hasRole(...roles: string[]): boolean { return roles.includes(this.userRole); }

  register(req: RegisterRequest): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.base}/register`, req);
  }

  verifyOtp(req: VerifyOtpRequest): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.base}/verify-otp`, req);
  }

  resendOtp(email: string): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.base}/resend-otp`, { email });
  }

  login(req: LoginRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.base}/login`, req).pipe(
      tap(res => {
        if (res.succeeded && res.data) {
          localStorage.setItem('cargo_token', res.data.accessToken);
          localStorage.setItem('cargo_refresh', res.data.refreshToken);
          localStorage.setItem('cargo_user', JSON.stringify(res.data.user));
          this.currentUser.set(res.data.user);
        }
      })
    );
  }

  forgotPassword(req: ForgotPasswordRequest): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.base}/forgot-password`, req);
  }

  resetPassword(req: ResetPasswordRequest): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.base}/reset-password`, req);
  }

  refresh(): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.base}/refresh`, {
      refreshToken: this.refreshToken
    }).pipe(
      tap(res => {
        if (res.succeeded && res.data) {
          localStorage.setItem('cargo_token', res.data.accessToken);
          localStorage.setItem('cargo_refresh', res.data.refreshToken);
          localStorage.setItem('cargo_user', JSON.stringify(res.data.user));
          this.currentUser.set(res.data.user);
        }
      }),
      catchError(err => { this.logout(); return throwError(() => err); })
    );
  }

  logout(): void {
    if (this.token) {
      this.http.post(`${this.base}/logout`, {}).subscribe({ error: () => {} });
    }
    localStorage.removeItem('cargo_token');
    localStorage.removeItem('cargo_refresh');
    localStorage.removeItem('cargo_user');
    this.currentUser.set(null);
    this.router.navigate(['/auth/login']);
  }
}
