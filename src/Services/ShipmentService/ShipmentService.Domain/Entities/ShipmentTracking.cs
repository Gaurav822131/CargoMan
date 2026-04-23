using Shared.Common.BaseEntities;
using ShipmentService.Domain.Enums;

namespace ShipmentService.Domain.Entities;

public class ShipmentTracking : BaseEntity
{
    public Guid ShipmentId { get; set; }
    public ShipmentStatus Status { get; set; }
    public string Location { get; set; } = string.Empty;
    public string Remarks { get; set; } = string.Empty;
    public string UpdatedByName { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }
    public Shipment Shipment { get; set; } = null!;
}
