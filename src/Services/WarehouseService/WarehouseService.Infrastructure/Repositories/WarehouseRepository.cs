using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using WarehouseService.Domain.Entities;
using WarehouseService.Domain.Enums;
using WarehouseService.Domain.Interfaces;
using WarehouseService.Infrastructure.Persistence;

namespace WarehouseService.Infrastructure.Repositories;

public class WarehouseRepository : IWarehouseRepository
{
    private readonly WarehouseDbContext _db;
    private readonly IConfiguration _config;
    public WarehouseRepository(WarehouseDbContext db, IConfiguration config) { _db=db; _config=config; }

    // Cross-service validation: Check ShipmentDB directly
    public async Task<bool> ShipmentExistsAsync(string trackingNumber)
    {
        var connStr = _config.GetConnectionString("ShipmentDb");
        using var conn = new SqlConnection(connStr);
        await conn.OpenAsync();
        var cmd = conn.CreateCommand();
        cmd.CommandText = "SELECT COUNT(1) FROM Shipments WHERE TrackingNumber=@tn AND IsDeleted=0";
        cmd.Parameters.AddWithValue("@tn", trackingNumber);
        var result = await cmd.ExecuteScalarAsync();
        return Convert.ToInt32(result) > 0;
    }

    public async Task<IEnumerable<WarehouseInventoryItem>> GetCurrentInventoryAsync()
    {
        var items = await _db.Bins
            .Where(b => b.Status == BinStatus.Occupied && b.CurrentTrackingNumber != null)
            .Join(_db.Receipts.Where(r => r.ReleasedAt == null),
                  bin => bin.CurrentTrackingNumber,
                  receipt => receipt.TrackingNumber,
                  (bin, receipt) => new WarehouseInventoryItem
                  {
                      BinCode=bin.BinCode, Zone=bin.Zone, Row=bin.Row, Level=bin.Level,
                      TrackingNumber=receipt.TrackingNumber, Condition=receipt.Condition.ToString(),
                      ReceivedByName=receipt.ReceivedByName, ReceivedAt=receipt.ReceivedAt,
                      IsDamageReportCreated=receipt.IsDamageReportCreated
                  }).ToListAsync();
        return items;
    }

    public async Task<WarehouseBin?> GetBinByIdAsync(Guid id) => await _db.Bins.FirstOrDefaultAsync(b=>b.Id==id);
    public async Task<WarehouseBin?> GetBinByCodeAsync(string code) => await _db.Bins.FirstOrDefaultAsync(b=>b.BinCode==code.ToUpper());
    public async Task<IEnumerable<WarehouseBin>> GetAvailableBinsAsync() => await _db.Bins.Where(b=>b.Status==BinStatus.Available).ToListAsync();
    public async Task<(IEnumerable<WarehouseBin>,int)> GetAllBinsAsync(int page,int size,BinStatus? status) { var q=_db.Bins.AsQueryable(); if(status.HasValue) q=q.Where(b=>b.Status==status.Value); var total=await q.CountAsync(); var items=await q.OrderBy(b=>b.BinCode).Skip((page-1)*size).Take(size).ToListAsync(); return (items,total); }
    public async Task<WarehouseBin> AddBinAsync(WarehouseBin b) { await _db.Bins.AddAsync(b); await _db.SaveChangesAsync(); return b; }
    public async Task UpdateBinAsync(WarehouseBin b) { _db.Bins.Update(b); await _db.SaveChangesAsync(); }
    public async Task<WarehouseReceipt?> GetReceiptByTrackingAsync(string tn) => await _db.Receipts.OrderByDescending(r=>r.ReceivedAt).FirstOrDefaultAsync(r=>r.TrackingNumber==tn);
    public async Task<(IEnumerable<WarehouseReceipt>,int)> GetAllReceiptsAsync(int page,int size) { var total=await _db.Receipts.CountAsync(); var items=await _db.Receipts.OrderByDescending(r=>r.ReceivedAt).Skip((page-1)*size).Take(size).ToListAsync(); return (items,total); }
    public async Task<WarehouseReceipt> AddReceiptAsync(WarehouseReceipt r) { await _db.Receipts.AddAsync(r); await _db.SaveChangesAsync(); return r; }
    public async Task UpdateReceiptAsync(WarehouseReceipt r) { _db.Receipts.Update(r); await _db.SaveChangesAsync(); }
}
