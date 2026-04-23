namespace ReportService.Application.DTOs;

public class DashboardSummaryDto
{
    public int TotalShipmentsToday { get; set; }
    public int DeliveredToday { get; set; }
    public int PendingPickups { get; set; }
    public int InTransit { get; set; }
    public int AtWarehouse { get; set; }
    public int FailedDeliveries { get; set; }
    public int TotalActiveShipments { get; set; }
    public int TotalCustomers { get; set; }
    public int TotalVehicles { get; set; }
    public int ActiveDrivers { get; set; }
    public decimal RevenueThisMonth { get; set; }
    public decimal RevenueToday { get; set; }
    public List<ShipmentStatusCountDto> ShipmentsByStatus { get; set; } = new();
    public List<MonthlyRevenueDto> MonthlyRevenue { get; set; } = new();
}

public class ShipmentStatusCountDto
{
    public string Status { get; set; } = string.Empty;
    public int Count { get; set; }
}

public class MonthlyRevenueDto
{
    public string Month { get; set; } = string.Empty;
    public decimal Revenue { get; set; }
    public int ShipmentCount { get; set; }
}

public class ShipmentReportFilterRequest
{
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public string? Status { get; set; }
    public string? ServiceType { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 50;
}
