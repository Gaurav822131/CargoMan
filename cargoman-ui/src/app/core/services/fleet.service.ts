import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResponse } from '../models/api.models';
import { VehicleDto, LiveLocationDto, RegisterVehicleRequest } from '../models/vehicle.models';

@Injectable({ providedIn: 'root' })
export class FleetService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/vehicles`;

  getAll(page = 1, pageSize = 10, status?: number, type?: number): Observable<PagedResponse<VehicleDto>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (status !== undefined) params = params.set('status', status);
    if (type !== undefined) params = params.set('type', type);
    return this.http.get<PagedResponse<VehicleDto>>(this.base, { params });
  }

  getAvailable(): Observable<ApiResponse<VehicleDto[]>> {
    return this.http.get<ApiResponse<VehicleDto[]>>(`${this.base}/available`);
  }

  getLiveLocations(): Observable<ApiResponse<LiveLocationDto[]>> {
    return this.http.get<ApiResponse<LiveLocationDto[]>>(`${this.base}/live-locations`);
  }

  getById(id: string): Observable<ApiResponse<VehicleDto>> {
    return this.http.get<ApiResponse<VehicleDto>>(`${this.base}/${id}`);
  }

  register(req: RegisterVehicleRequest): Observable<ApiResponse<VehicleDto>> {
    return this.http.post<ApiResponse<VehicleDto>>(this.base, req);
  }

  update(id: string, req: Partial<RegisterVehicleRequest>): Observable<ApiResponse<VehicleDto>> {
    return this.http.put<ApiResponse<VehicleDto>>(`${this.base}/${id}`, req);
  }

  delete(id: string): Observable<ApiResponse<string>> {
    return this.http.delete<ApiResponse<string>>(`${this.base}/${id}`);
  }

  updateGps(vehicleId: string, lat: number, lng: number, speed = 0): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.base}/gps-update`, { vehicleId, latitude: lat, longitude: lng, speedKmh: speed });
  }
}
