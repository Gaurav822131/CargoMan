using FleetService.Domain.Enums;
using Shared.Common.BaseEntities;

namespace FleetService.Domain.Entities;

public class Vehicle : AuditableEntity
{
    public string RegistrationNumber { get; set; } = string.Empty;
    public VehicleType Type { get; set; }
    public string Make { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public int Year { get; set; }
    public decimal CapacityKg { get; set; }
    public decimal CapacityM3 { get; set; }
    public FuelType FuelType { get; set; }
    public string GpsDeviceId { get; set; } = string.Empty;
    public VehicleStatus Status { get; set; } = VehicleStatus.Available;
    public DateTime? NextServiceDate { get; set; }
    public decimal MileageThreshold { get; set; }
    public decimal CurrentMileage { get; set; }
    public string InsuranceNumber { get; set; } = string.Empty;
    public DateTime? InsuranceExpiry { get; set; }
    public bool GpsConfigured { get; set; } = false;
    public Guid? AssignedDriverId { get; set; }
    public string? AssignedDriverName { get; set; }
    // Last known GPS location
    public decimal? LastLatitude { get; set; }
    public decimal? LastLongitude { get; set; }
    public DateTime? LastLocationUpdate { get; set; }
    public decimal? CurrentSpeedKmh { get; set; }
    public List<VehicleLocation> LocationHistory { get; set; } = new();
}
