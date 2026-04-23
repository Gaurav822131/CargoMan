export interface VehicleDto {
  id: string;
  registrationNumber: string;
  type: string;
  make: string;
  model: string;
  year: number;
  capacityKg: number;
  capacityM3: number;
  fuelType: string;
  gpsDeviceId: string;
  status: string;
  gpsConfigured: boolean;
  nextServiceDate?: string;
  insuranceNumber: string;
  insuranceExpiry?: string;
  currentMileage: number;
  assignedDriverName?: string;
  lastLatitude?: number;
  lastLongitude?: number;
  lastLocationUpdate?: string;
  currentSpeedKmh?: number;
  createdAt: string;
}

export interface LiveLocationDto {
  vehicleId: string;
  registrationNumber: string;
  driverName: string;
  vehicleType: string;
  latitude?: number;
  longitude?: number;
  speedKmh?: number;
  status: string;
  lastUpdate?: string;
  signalLost: boolean;
  isStationary: boolean;
}

export interface RegisterVehicleRequest {
  registrationNumber: string;
  type: number;
  make: string;
  model: string;
  year: number;
  capacityKg: number;
  capacityM3?: number;
  fuelType: number;
  gpsDeviceId?: string;
  nextServiceDate?: string;
  insuranceNumber?: string;
  insuranceExpiry?: string;
}
