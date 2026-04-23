using Shared.Common.BaseEntities;
using WarehouseService.Domain.Enums;

namespace WarehouseService.Domain.Entities;

public class WarehouseReceipt : AuditableEntity
{
    public string TrackingNumber { get; set; } = string.Empty;
    public Guid BinId { get; set; }
    public string BinCode { get; set; } = string.Empty;
    public string ReceivedByName { get; set; } = string.Empty;
    public CargoCondition Condition { get; set; } = CargoCondition.Good;
    public string Remarks { get; set; } = string.Empty;
    public DateTime ReceivedAt { get; set; } = DateTime.UtcNow;
    public bool IsDamageReportCreated { get; set; } = false;
    public DateTime? ReleasedAt { get; set; }
}
