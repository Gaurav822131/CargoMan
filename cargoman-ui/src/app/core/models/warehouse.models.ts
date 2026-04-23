export interface BinDto {
  id: string;
  binCode: string;
  zone: string;
  row: string;
  level: string;
  maxWeightKg: number;
  maxVolumeM3: number;
  status: string;
  currentTrackingNumber?: string;
  notes: string;
}

export interface InventoryItemDto {
  binCode: string;
  zone: string;
  row: string;
  level: string;
  trackingNumber: string;
  condition: string;
  receivedByName: string;
  receivedAt: string;
  isDamageReportCreated: boolean;
}

export interface ReceiptDto {
  id: string;
  trackingNumber: string;
  binCode: string;
  receivedByName: string;
  condition: string;
  remarks: string;
  isDamageReportCreated: boolean;
  receivedAt: string;
  releasedAt?: string;
}

export interface ReceiveCargoRequest {
  trackingNumber: string;
  binId: string;
  condition: number;
  remarks?: string;
}

export interface ReleaseCargoRequest {
  trackingNumber: string;
  remarks?: string;
}

export interface CreateBinRequest {
  binCode: string;
  zone: string;
  row: string;
  level: string;
  maxWeightKg?: number;
  maxVolumeM3?: number;
  notes?: string;
}
