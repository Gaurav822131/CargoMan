using BillingService.Domain.Entities;
using BillingService.Domain.Enums;
using BillingService.Domain.Interfaces;
using BillingService.Infrastructure.Persistence;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace BillingService.Infrastructure.Repositories;

public class BillingRepository : IBillingRepository
{
    private readonly BillingDbContext _db;
    private readonly IConfiguration _config;
    public BillingRepository(BillingDbContext db, IConfiguration config) { _db=db; _config=config; }

    public async Task<Invoice?> GetInvoiceByIdAsync(Guid id) => await _db.Invoices.Include(i=>i.Payments).FirstOrDefaultAsync(i=>i.Id==id);
    public async Task<Invoice?> GetInvoiceByNumberAsync(string num) => await _db.Invoices.Include(i=>i.Payments).FirstOrDefaultAsync(i=>i.InvoiceNumber==num);
    public async Task<Invoice?> GetInvoiceByTrackingAsync(string tn) => await _db.Invoices.Include(i=>i.Payments).FirstOrDefaultAsync(i=>i.TrackingNumber==tn);
    public async Task<(IEnumerable<Invoice>,int)> GetAllInvoicesAsync(int page,int size,InvoiceStatus? status,Guid? customerId)
    { var q=_db.Invoices.Include(i=>i.Payments).AsQueryable(); if(status.HasValue) q=q.Where(i=>i.Status==status.Value); if(customerId.HasValue) q=q.Where(i=>i.CustomerId==customerId.Value); var total=await q.CountAsync(); var items=await q.OrderByDescending(i=>i.InvoiceDate).Skip((page-1)*size).Take(size).ToListAsync(); return (items,total); }
    public async Task<Invoice> AddInvoiceAsync(Invoice i) { await _db.Invoices.AddAsync(i); await _db.SaveChangesAsync(); return i; }
    public async Task UpdateInvoiceAsync(Invoice i) { _db.Invoices.Update(i); await _db.SaveChangesAsync(); }
    public async Task<Payment> AddPaymentAsync(Payment p) { await _db.Payments.AddAsync(p); await _db.SaveChangesAsync(); return p; }
    public async Task<string> GenerateInvoiceNumberAsync() { var count=await _db.Invoices.IgnoreQueryFilters().CountAsync(); return "INV-"+DateTime.UtcNow.Year+"-"+(count+1).ToString("D6"); }

    // Cross-service: read shipment details from ShipmentDB directly
    public async Task<ShipmentInfoDto?> GetShipmentInfoAsync(string trackingNumber)
    {
        var connStr=_config.GetConnectionString("ShipmentDb");
        using var conn=new SqlConnection(connStr);
        await conn.OpenAsync();
        var cmd=conn.CreateCommand();
        cmd.CommandText=@"SELECT Id,CustomerId,CustomerEmail,FreightAmount,TaxAmount,TotalAmount,WeightKg,ServiceType,CargoType,Status FROM Shipments WHERE TrackingNumber=@tn AND IsDeleted=0";
        cmd.Parameters.AddWithValue("@tn",trackingNumber);
        using var reader=await cmd.ExecuteReaderAsync();
        if(!await reader.ReadAsync()) return null;
        return new ShipmentInfoDto { ShipmentId=reader.GetGuid(0), CustomerId=reader.GetGuid(1), CustomerEmail=reader.GetString(2), FreightAmount=reader.GetDecimal(3), TaxAmount=reader.GetDecimal(4), TotalAmount=reader.GetDecimal(5), WeightKg=reader.GetDecimal(6), ServiceType=reader.GetInt32(7), CargoType=reader.GetInt32(8), Status=reader.GetInt32(9).ToString() };
    }
}
