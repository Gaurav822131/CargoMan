using Shared.Common.BaseEntities;

namespace FleetService.Domain.Entities;

public class VehicleLocation : BaseEntity
{
    public Guid VehicleId { get; set; }
    public decimal Latitude { get; set; }
    public decimal Longitude { get; set; }
    public decimal SpeedKmh { get; set; }
    public string Address { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public Vehicle Vehicle { get; set; } = null!;
}
