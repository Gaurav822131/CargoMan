import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResponse } from '../models/api.models';
import { BinDto, InventoryItemDto, ReceiptDto, ReceiveCargoRequest, ReleaseCargoRequest, CreateBinRequest } from '../models/warehouse.models';

@Injectable({ providedIn: 'root' })
export class WarehouseService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/warehouse`;

  getInventory(): Observable<ApiResponse<InventoryItemDto[]>> {
    return this.http.get<ApiResponse<InventoryItemDto[]>>(`${this.base}/inventory`);
  }

  getBins(page = 1, pageSize = 20, status?: number): Observable<PagedResponse<BinDto>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (status !== undefined) params = params.set('status', status);
    return this.http.get<PagedResponse<BinDto>>(`${this.base}/bins`, { params });
  }

  getAvailableBins(): Observable<ApiResponse<BinDto[]>> {
    return this.http.get<ApiResponse<BinDto[]>>(`${this.base}/bins/available`);
  }

  createBin(req: CreateBinRequest): Observable<ApiResponse<BinDto>> {
    return this.http.post<ApiResponse<BinDto>>(`${this.base}/bins`, req);
  }

  receiveCargo(req: ReceiveCargoRequest): Observable<ApiResponse<ReceiptDto>> {
    return this.http.post<ApiResponse<ReceiptDto>>(`${this.base}/receive`, req);
  }

  releaseCargo(req: ReleaseCargoRequest): Observable<ApiResponse<ReceiptDto>> {
    return this.http.post<ApiResponse<ReceiptDto>>(`${this.base}/release`, req);
  }

  getReceipt(trackingNumber: string): Observable<ApiResponse<ReceiptDto>> {
    return this.http.get<ApiResponse<ReceiptDto>>(`${this.base}/receipt/${trackingNumber}`);
  }

  getReceipts(page = 1, pageSize = 20): Observable<PagedResponse<ReceiptDto>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<PagedResponse<ReceiptDto>>(`${this.base}/receipts`, { params });
  }
}
