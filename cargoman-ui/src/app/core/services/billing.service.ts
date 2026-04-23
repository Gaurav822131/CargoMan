import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResponse } from '../models/api.models';
import { InvoiceDto, GenerateInvoiceRequest, PayByTrackingRequest } from '../models/billing.models';

@Injectable({ providedIn: 'root' })
export class BillingService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/billing`;

  getAll(page = 1, pageSize = 10, status?: number): Observable<PagedResponse<InvoiceDto>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (status !== undefined) params = params.set('status', status);
    return this.http.get<PagedResponse<InvoiceDto>>(`${this.base}/invoices`, { params });
  }

  getMyInvoices(page = 1, pageSize = 10): Observable<PagedResponse<InvoiceDto>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<PagedResponse<InvoiceDto>>(`${this.base}/my-invoices`, { params });
  }

  getByTracking(trackingNumber: string): Observable<ApiResponse<InvoiceDto>> {
    return this.http.get<ApiResponse<InvoiceDto>>(`${this.base}/invoices/tracking/${trackingNumber}`);
  }

  generate(req: GenerateInvoiceRequest): Observable<ApiResponse<InvoiceDto>> {
    return this.http.post<ApiResponse<InvoiceDto>>(`${this.base}/invoices`, req);
  }

  initiatePayment(trackingNumber: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.base}/pay/initiate/${trackingNumber}`);
  }

  verifyRazorpay(req: { trackingNumber: string; razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.base}/pay/verify-razorpay`, req);
  }

  payOffline(req: PayByTrackingRequest): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.base}/pay`, req);
  }

  downloadPdf(id: string): Observable<Blob> {
    return this.http.get(`${this.base}/invoices/${id}/pdf`, { responseType: 'blob' });
  }

  cancel(id: string, reason: string): Observable<ApiResponse<string>> {
    return this.http.delete<ApiResponse<string>>(`${this.base}/invoices/${id}`, { body: reason });
  }
}
