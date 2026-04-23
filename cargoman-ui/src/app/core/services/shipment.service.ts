import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResponse } from '../models/api.models';
import {
  ShipmentDto, CreateShipmentRequest, AssignShipmentRequest,
  UpdateShipmentStatusRequest, AvailableDriverDto, DriverCompatibilityResult
} from '../models/shipment.models';

@Injectable({ providedIn: 'root' })
export class ShipmentService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/shipments`;

  track(trackingNumber: string): Observable<ApiResponse<ShipmentDto>> {
    return this.http.get<ApiResponse<ShipmentDto>>(`${this.base}/track/${trackingNumber}`);
  }

  getAll(page = 1, pageSize = 10, search?: string, status?: number): Observable<PagedResponse<ShipmentDto>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (search) params = params.set('search', search);
    if (status !== undefined) params = params.set('status', status);
    return this.http.get<PagedResponse<ShipmentDto>>(this.base, { params });
  }

  getMyShipments(page = 1, pageSize = 10): Observable<PagedResponse<ShipmentDto>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<PagedResponse<ShipmentDto>>(`${this.base}/my-shipments`, { params });
  }

  getMyDeliveries(page = 1, pageSize = 10): Observable<PagedResponse<ShipmentDto>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<PagedResponse<ShipmentDto>>(`${this.base}/my-deliveries`, { params });
  }

  getById(id: string): Observable<ApiResponse<ShipmentDto>> {
    return this.http.get<ApiResponse<ShipmentDto>>(`${this.base}/${id}`);
  }

  create(req: CreateShipmentRequest): Observable<ApiResponse<ShipmentDto>> {
    return this.http.post<ApiResponse<ShipmentDto>>(this.base, req);
  }

  assign(id: string, req: AssignShipmentRequest): Observable<ApiResponse<ShipmentDto>> {
    return this.http.patch<ApiResponse<ShipmentDto>>(`${this.base}/${id}/assign`, req);
  }

  updateStatus(id: string, req: UpdateShipmentStatusRequest): Observable<ApiResponse<ShipmentDto>> {
    return this.http.patch<ApiResponse<ShipmentDto>>(`${this.base}/${id}/status`, req);
  }

  cancel(id: string, reason: string): Observable<ApiResponse<string>> {
    return this.http.delete<ApiResponse<string>>(`${this.base}/${id}`, { body: { reason } });
  }

  getAvailableDrivers(filterCity?: string, filterState?: string): Observable<ApiResponse<AvailableDriverDto[]>> {
    let params = new HttpParams();
    if (filterCity) params = params.set('filterCity', filterCity);
    if (filterState) params = params.set('filterState', filterState);
    return this.http.get<ApiResponse<AvailableDriverDto[]>>(`${this.base}/available-drivers`, { params });
  }

  checkDriverCompatibility(driverId: string, pickupCity: string, pickupState: string): Observable<ApiResponse<DriverCompatibilityResult>> {
    const params = new HttpParams()
      .set('pickupCity', pickupCity)
      .set('pickupState', pickupState);
    return this.http.get<ApiResponse<DriverCompatibilityResult>>(`${this.base}/check-driver/${driverId}`, { params });
  }
}
