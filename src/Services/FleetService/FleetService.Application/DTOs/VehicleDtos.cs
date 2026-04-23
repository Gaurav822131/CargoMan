using System.ComponentModel.DataAnnotations;
using FleetService.Domain.Enums;

namespace FleetService.Application.DTOs;

public class RegisterVehicleRequest
{
    [Required] public string RegistrationNumber { get; set; } = string.Empty;
    [Required] public VehicleType Type { get; set; }
    [Required] public string Make { get; set; } = string.Empty;
    [Required] public string Model { get; set; } = string.Empty;
    [Required] public int Year { get; set; }
    [Required] public decimal CapacityKg { get; set; }
    public decimal CapacityM3 { get; set; }
    [Required] public FuelType FuelType { get; set; }
    public string GpsDeviceId { get; set; } = string.Empty;
    public DateTime? NextServiceDate { get; set; }
    public decimal MileageThreshold { get; set; }
    public string InsuranceNumber { get; set; } = string.Empty;
    public DateTime? InsuranceExpiry { get; set; }
}

public class UpdateVehicleRequest
{
    public string Make { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public decimal CapacityKg { get; set; }
    public decimal CapacityM3 { get; set; }
    public DateTime? NextServiceDate { get; set; }
    public decimal MileageThreshold { get; set; }
    public string InsuranceNumber { get; set; } = string.Empty;
    public DateTime? InsuranceExpiry { get; set; }
    public VehicleStatus Status { get; set; }
    public decimal CurrentMileage { get; set; }
}

public class UpdateGpsLocationRequest
{
    [Required] public Guid VehicleId { get; set; }
    [Required] public decimal Latitude { get; set; }
    [Required] public decimal Longitude { get; set; }
    public decimal SpeedKmh { get; set; }
    public string Address { get; set; } = string.Empty;
}

public class VehicleDto
{
    public Guid Id { get; set; }
    public string RegistrationNumber { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string Make { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public int Year { get; set; }
    public decimal CapacityKg { get; set; }
    public decimal CapacityM3 { get; set; }
    public string FuelType { get; set; } = string.Empty;
    public string GpsDeviceId { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public bool GpsConfigured { get; set; }
    public DateTime? NextServiceDate { get; set; }
    public string InsuranceNumber { get; set; } = string.Empty;
    public DateTime? InsuranceExpiry { get; set; }
    public decimal CurrentMileage { get; set; }
    public string? AssignedDriverName { get; set; }
    public decimal? LastLatitude { get; set; }
    public decimal? LastLongitude { get; set; }
    public DateTime? LastLocationUpdate { get; set; }
    public decimal? CurrentSpeedKmh { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class LiveLocationDto
{
    public Guid VehicleId { get; set; }
    public string RegistrationNumber { get; set; } = string.Empty;
    public string DriverName { get; set; } = string.Empty;
    public string VehicleType { get; set; } = string.Empty;
    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }
    public decimal? SpeedKmh { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? LastUpdate { get; set; }
    public bool SignalLost => LastUpdate.HasValue && (DateTime.UtcNow - LastUpdate.Value).TotalMinutes > 5;
    public bool IsStationary => SpeedKmh == 0 && LastUpdate.HasValue && (DateTime.UtcNow - LastUpdate.Value).TotalMinutes > 30;
}
