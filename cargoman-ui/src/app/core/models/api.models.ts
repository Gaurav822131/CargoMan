export interface ApiResponse<T> {
  succeeded: boolean;
  message: string;
  data: T;
  errors?: string[];
}

export interface PagedResponse<T> {
  succeeded: boolean;
  data: T[];
  totalRecords: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DashboardSummaryDto {
  totalActiveShipments: number;
  totalShipmentsToday: number;
  deliveredToday: number;
  pendingPickups: number;
  inTransit: number;
  atWarehouse: number;
  failedDeliveries: number;
  revenueThisMonth: number;
  revenueToday: number;
  shipmentsByStatus: ShipmentStatusCountDto[];
  monthlyRevenue: MonthlyRevenueDto[];
}

export interface ShipmentStatusCountDto {
  status: string;
  count: number;
}

export interface MonthlyRevenueDto {
  month: string;
  revenue: number;
  shipmentCount: number;
}
