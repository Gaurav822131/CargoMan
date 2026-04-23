import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';

export interface UserDto {
  id: string;
  fullName: string;
  email: string;
  role: string;
  department: string;
  isActive: boolean;
  isEmailVerified: boolean;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/users`;

  getAll(): Observable<ApiResponse<UserDto[]>> {
    return this.http.get<ApiResponse<UserDto[]>>(this.base);
  }

  getMe(): Observable<ApiResponse<UserDto>> {
    return this.http.get<ApiResponse<UserDto>>(`${this.base}/me`);
  }

  changeRole(userId: string, role: string, reason = ''): Observable<ApiResponse<string>> {
    return this.http.put<ApiResponse<string>>(`${this.base}/${userId}/role`, { role, reason });
  }

  changeStatus(userId: string, isActive: boolean): Observable<ApiResponse<string>> {
    return this.http.put<ApiResponse<string>>(`${this.base}/${userId}/status`, { isActive });
  }

  unlock(userId: string): Observable<ApiResponse<string>> {
    return this.http.put<ApiResponse<string>>(`${this.base}/${userId}/unlock`, {});
  }

  delete(userId: string): Observable<ApiResponse<string>> {
    return this.http.delete<ApiResponse<string>>(`${this.base}/${userId}`);
  }
}
