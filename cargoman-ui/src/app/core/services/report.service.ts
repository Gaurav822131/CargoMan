import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, DashboardSummaryDto } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/reports`;

  getDashboard(): Observable<ApiResponse<DashboardSummaryDto>> {
    return this.http.get<ApiResponse<DashboardSummaryDto>>(`${this.base}/dashboard`);
  }

  getShipmentReport(params: {
    fromDate?: string; toDate?: string; status?: string;
    page?: number; pageSize?: number;
  }): Observable<any> {
    let p = new HttpParams();
    if (params.fromDate) p = p.set('fromDate', params.fromDate);
    if (params.toDate) p = p.set('toDate', params.toDate);
    if (params.status) p = p.set('status', params.status);
    if (params.page) p = p.set('page', params.page);
    if (params.pageSize) p = p.set('pageSize', params.pageSize);
    return this.http.get<any>(`${this.base}/shipments`, { params: p });
  }
}
