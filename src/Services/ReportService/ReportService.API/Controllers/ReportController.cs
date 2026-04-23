using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using ReportService.Application.DTOs;
using Shared.Common.Wrappers;

namespace ReportService.API.Controllers;

[ApiController][Route("api/v1/reports")][Authorize]
public class ReportController : ControllerBase
{
    private readonly IConfiguration _config;
    public ReportController(IConfiguration config) => _config = config;

    /// <summary>[ADMIN+OPS] Main dashboard — KPI metrics for operations overview. Auto-refresh every 60 seconds on frontend.</summary>
    [HttpGet("dashboard")][Authorize(Roles="SuperAdmin,OperationsManager,FinanceOfficer")]
    public async Task<IActionResult> GetDashboard()
    {
        var shipConn = _config.GetConnectionString("ShipmentDb");
        var billConn = _config.GetConnectionString("BillingDb");
        var summary = new DashboardSummaryDto();
        var today = DateTime.UtcNow.Date;
        using (var conn = new SqlConnection(shipConn))
        {
            await conn.OpenAsync();
            var cmd = conn.CreateCommand();
            cmd.CommandText = @"SELECT Status, COUNT(*) as Cnt FROM Shipments WHERE IsDeleted=0 GROUP BY Status";
            var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var status = reader.GetInt32(0); var count = reader.GetInt32(1);
                summary.ShipmentsByStatus.Add(new ShipmentStatusCountDto { Status=GetStatusName(status), Count=count });
                summary.TotalActiveShipments += count;
                if (status==0) summary.PendingPickups=count;
                if (status==3) summary.InTransit=count;
                if (status==4) summary.AtWarehouse=count;
                if (status==7) summary.FailedDeliveries=count;
            }
            await reader.CloseAsync();
            cmd.CommandText=$"SELECT COUNT(*) FROM Shipments WHERE IsDeleted=0 AND CAST(CreatedAt AS DATE)=CAST(GETUTCDATE() AS DATE)";
            summary.TotalShipmentsToday=(int)(await cmd.ExecuteScalarAsync()??0);
            cmd.CommandText=$"SELECT COUNT(*) FROM Shipments WHERE IsDeleted=0 AND Status=6 AND CAST(ActualDelivery AS DATE)=CAST(GETUTCDATE() AS DATE)";
            summary.DeliveredToday=(int)(await cmd.ExecuteScalarAsync()??0);
        }
        using (var conn = new SqlConnection(billConn))
        {
            await conn.OpenAsync();
            var cmd = conn.CreateCommand();
            cmd.CommandText=$"SELECT ISNULL(SUM(PaidAmount),0) FROM Invoices WHERE IsDeleted=0 AND MONTH(InvoiceDate)=MONTH(GETUTCDATE()) AND YEAR(InvoiceDate)=YEAR(GETUTCDATE())";
            summary.RevenueThisMonth=Convert.ToDecimal(await cmd.ExecuteScalarAsync()??0);
            cmd.CommandText=$"SELECT ISNULL(SUM(PaidAmount),0) FROM Invoices WHERE IsDeleted=0 AND CAST(InvoiceDate AS DATE)=CAST(GETUTCDATE() AS DATE)";
            summary.RevenueToday=Convert.ToDecimal(await cmd.ExecuteScalarAsync()??0);
            cmd.CommandText=$"SELECT TOP 6 FORMAT(InvoiceDate,'MMM yyyy') as Month, SUM(PaidAmount) as Revenue, COUNT(*) as Cnt FROM Invoices WHERE IsDeleted=0 GROUP BY FORMAT(InvoiceDate,'MMM yyyy'), YEAR(InvoiceDate), MONTH(InvoiceDate) ORDER BY YEAR(InvoiceDate) DESC, MONTH(InvoiceDate) DESC";
            var reader2=await cmd.ExecuteReaderAsync();
            while(await reader2.ReadAsync()) summary.MonthlyRevenue.Add(new MonthlyRevenueDto{Month=reader2.GetString(0),Revenue=reader2.GetDecimal(1),ShipmentCount=reader2.GetInt32(2)});
        }
        return Ok(ApiResponse<DashboardSummaryDto>.Success(summary, "Dashboard loaded."));
    }

    /// <summary>[ADMIN+OPS+FINANCE] Shipment report with filters. Dates format: 2026-01-01</summary>
    [HttpGet("shipments")][Authorize(Roles="SuperAdmin,OperationsManager,FinanceOfficer,SupportAgent")]
    public async Task<IActionResult> GetShipmentReport([FromQuery]DateTime? fromDate,[FromQuery]DateTime? toDate,[FromQuery]string? status,[FromQuery]string? serviceType,[FromQuery]int page=1,[FromQuery]int pageSize=50)
    {
        var shipConn=_config.GetConnectionString("ShipmentDb");
        var results=new List<object>();
        using var conn=new SqlConnection(shipConn);
        await conn.OpenAsync();
        var where=new List<string>{"IsDeleted=0"};
        if(fromDate.HasValue) where.Add($"CreatedAt>='{fromDate.Value:yyyy-MM-dd}'");
        if(toDate.HasValue) where.Add($"CreatedAt<='{toDate.Value:yyyy-MM-dd} 23:59:59'");
        var whereClause=string.Join(" AND ",where);
        var countCmd=conn.CreateCommand(); countCmd.CommandText=$"SELECT COUNT(*) FROM Shipments WHERE {whereClause}";
        var total=Convert.ToInt32(await countCmd.ExecuteScalarAsync()??0);
        var offset=(page-1)*pageSize;
        var cmd=conn.CreateCommand(); cmd.CommandText=$"SELECT TrackingNumber,SenderCity,RecipientCity,Status,TotalAmount,CreatedAt FROM Shipments WHERE {whereClause} ORDER BY CreatedAt DESC OFFSET {offset} ROWS FETCH NEXT {pageSize} ROWS ONLY";
        var reader=await cmd.ExecuteReaderAsync();
        while(await reader.ReadAsync()) results.Add(new{TrackingNumber=reader.GetString(0),From=reader.GetString(1),To=reader.GetString(2),Status=GetStatusName(reader.GetInt32(3)),Amount=reader.GetDecimal(4),Date=reader.GetDateTime(5)});
        return Ok(new{succeeded=true,data=results,totalRecords=total,page,pageSize,totalPages=(int)Math.Ceiling(total/(double)pageSize)});
    }

    private static string GetStatusName(int status) => status switch { 0=>"Pending",1=>"Booked",2=>"PickedUp",3=>"InTransit",4=>"AtWarehouse",5=>"OutForDelivery",6=>"Delivered",7=>"FailedDelivery",8=>"Cancelled",9=>"Returned",_=>"Unknown"};
}
