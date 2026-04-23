export type ShipmentStatus =
  | 'Pending' | 'Booked' | 'PickedUp' | 'InTransit'
  | 'AtWarehouse' | 'OutForDelivery' | 'Delivered'
  | 'FailedDelivery' | 'Cancelled' | 'Returned';

export type CargoType = 'Standard' | 'Fragile' | 'Perishable' | 'Hazardous' | 'Valuable' | 'Oversized';
export type ServiceType = 'Standard' | 'Express' | 'SameDay' | 'International' | 'Economy';
export type PaymentMode = 'Prepaid' | 'CashOnDelivery' | 'ThirdParty';

export interface CreateShipmentRequest {
  senderName: string;
  senderPhone: string;
  senderAddress: string;
  senderCity: string;
  senderState: string;
  senderCountry: string;
  senderPostalCode?: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  recipientCity: string;
  recipientState: string;
  recipientCountry: string;
  recipientPostalCode?: string;
  cargoDescription: string;
  weightKg: number;
  volumeM3?: number;
  quantity: number;
  cargoType: number;
  declaredValue?: number;
  serviceType: number;
  paymentMode: number;
}

export interface TrackingEventDto {
  status: string;
  location: string;
  remarks: string;
  updatedByName: string;
  timestamp: string;
}

export interface ShipmentDto {
  id: string;
  trackingNumber: string;
  customerEmail: string;
  senderName: string;
  senderCity: string;
  senderState: string;
  senderCountry: string;
  recipientName: string;
  recipientCity: string;
  recipientState: string;
  recipientCountry: string;
  cargoDescription: string;
  weightKg: number;
  quantity: number;
  cargoType: string;
  serviceType: string;
  paymentMode: string;
  freightAmount: number;
  totalAmount: number;
  status: string;
  estimatedDelivery?: string;
  actualDelivery?: string;
  assignedDriverName?: string;
  vehicleNumber?: string;
  trackingHistory: TrackingEventDto[];
  createdAt: string;
}

export interface AssignShipmentRequest {
  driverId: string;
  driverName: string;
  vehicleId: string;
  vehicleNumber: string;
}

export interface UpdateShipmentStatusRequest {
  status: number;
  location?: string;
  remarks?: string;
  latitude?: number;
  longitude?: number;
  failureReason?: string;
}

export interface AvailableDriverDto {
  driverId: string;
  driverName: string;
  email: string;
  activeShipmentCount: number;
  activeTrackingNumbers: string[];
  activePickupCities: string[];
  activePickupStates: string[];
  canTakeMoreShipments: boolean;
  hasActiveAssignment: boolean;
  currentVehicleNumber: string;
  availabilityStatus: string;
}

export interface DriverCompatibilityResult {
  isCompatible: boolean;
  reason: string;
  driver?: AvailableDriverDto;
}
