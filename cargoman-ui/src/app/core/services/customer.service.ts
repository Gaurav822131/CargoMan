import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResponse } from '../models/api.models';
import { CustomerDto, CreateCustomerRequest } from '../models/customer.models';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/customers`;

  getAll(page = 1, pageSize = 10, search?: string): Observable<PagedResponse<CustomerDto>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (search) params = params.set('search', search);
    return this.http.get<PagedResponse<CustomerDto>>(this.base, { params });
  }

  getById(id: string): Observable<ApiResponse<CustomerDto>> {
    return this.http.get<ApiResponse<CustomerDto>>(`${this.base}/${id}`);
  }

  getMyProfile(): Observable<ApiResponse<CustomerDto>> {
    return this.http.get<ApiResponse<CustomerDto>>(`${this.base}/my-profile`);
  }

  createMyProfile(req: Partial<CreateCustomerRequest>): Observable<ApiResponse<CustomerDto>> {
    return this.http.post<ApiResponse<CustomerDto>>(`${this.base}/my-profile`, req);
  }

  updateMyProfile(req: Partial<CreateCustomerRequest>): Observable<ApiResponse<CustomerDto>> {
    return this.http.put<ApiResponse<CustomerDto>>(`${this.base}/my-profile`, req);
  }

  update(id: string, req: Partial<CreateCustomerRequest>): Observable<ApiResponse<CustomerDto>> {
    return this.http.put<ApiResponse<CustomerDto>>(`${this.base}/${id}`, req);
  }

  delete(id: string): Observable<ApiResponse<string>> {
    return this.http.delete<ApiResponse<string>>(`${this.base}/${id}`);
  }
}
