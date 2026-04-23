using Shared.Common.BaseEntities;
using WarehouseService.Domain.Enums;

namespace WarehouseService.Domain.Entities;

public class WarehouseBin : AuditableEntity
{
    public string BinCode { get; set; } = string.Empty;
    public string Zone { get; set; } = string.Empty;
    public string Row { get; set; } = string.Empty;
    public string Level { get; set; } = string.Empty;
    public decimal MaxWeightKg { get; set; }
    public decimal MaxVolumeM3 { get; set; }
    public BinStatus Status { get; set; } = BinStatus.Available;
    public string? CurrentTrackingNumber { get; set; }
    public string Notes { get; set; } = string.Empty;
}
