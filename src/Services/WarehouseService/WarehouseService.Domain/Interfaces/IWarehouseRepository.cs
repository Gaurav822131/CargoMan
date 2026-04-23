using WarehouseService.Domain.Entities;
using WarehouseService.Domain.Enums;

namespace WarehouseService.Domain.Interfaces;

public interface IWarehouseRepository
{
    Task<bool> ShipmentExistsAsync(string trackingNumber);
    Task<WarehouseBin?> GetBinByIdAsync(Guid id);
    Task<WarehouseBin?> GetBinByCodeAsync(string code);
    Task<IEnumerable<WarehouseBin>> GetAvailableBinsAsync();
    Task<(IEnumerable<WarehouseBin> Items, int Total)> GetAllBinsAsync(int page, int pageSize, BinStatus? status);
    Task<IEnumerable<WarehouseInventoryItem>> GetCurrentInventoryAsync();
    Task<WarehouseBin> AddBinAsync(WarehouseBin bin);
    Task UpdateBinAsync(WarehouseBin bin);
    Task<WarehouseReceipt?> GetReceiptByTrackingAsync(string trackingNumber);
    Task<(IEnumerable<WarehouseReceipt> Items, int Total)> GetAllReceiptsAsync(int page, int pageSize);
    Task<WarehouseReceipt> AddReceiptAsync(WarehouseReceipt receipt);
    Task UpdateReceiptAsync(WarehouseReceipt receipt);
}

public class WarehouseInventoryItem
{
    public string BinCode { get; set; } = string.Empty;
    public string Zone { get; set; } = string.Empty;
    public string Row { get; set; } = string.Empty;
    public string Level { get; set; } = string.Empty;
    public string TrackingNumber { get; set; } = string.Empty;
    public string Condition { get; set; } = string.Empty;
    public string ReceivedByName { get; set; } = string.Empty;
    public DateTime ReceivedAt { get; set; }
    public bool IsDamageReportCreated { get; set; }
}
