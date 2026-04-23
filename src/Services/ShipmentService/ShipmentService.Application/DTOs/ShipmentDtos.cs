using System.ComponentModel.DataAnnotations;
using ShipmentService.Domain.Enums;

namespace ShipmentService.Application.DTOs;

public class CreateShipmentRequest
{
    // Sender
    [Required] public string SenderName { get; set; } = string.Empty;
    [Required] public string SenderPhone { get; set; } = string.Empty;
    [Required] public string SenderAddress { get; set; } = string.Empty;
    [Required] public string SenderCity { get; set; } = string.Empty;
    [Required] public string SenderState { get; set; } = string.Empty;
    [Required] public string SenderCountry { get; set; } = string.Empty;
    public string SenderPostalCode { get; set; } = string.Empty;
    // Recipient
    [Required] public string RecipientName { get; set; } = string.Empty;
    [Required] public string RecipientPhone { get; set; } = string.Empty;
    [Required] public string RecipientAddress { get; set; } = string.Empty;
    [Required] public string RecipientCity { get; set; } = string.Empty;
    [Required] public string RecipientState { get; set; } = string.Empty;
    [Required] public string RecipientCountry { get; set; } = string.Empty;
    public string RecipientPostalCode { get; set; } = string.Empty;
    // Cargo
    [Required] public string CargoDescription { get; set; } = string.Empty;
    [Range(0.1, 10000)] public decimal WeightKg { get; set; }
    public decimal VolumeM3 { get; set; }
    [Range(1, 10000)] public int Quantity { get; set; } = 1;
    public CargoType CargoType { get; set; } = CargoType.Standard;
    public decimal DeclaredValue { get; set; }
    // Service
    public ServiceType ServiceType { get; set; } = ServiceType.Standard;
    public PaymentMode PaymentMode { get; set; } = PaymentMode.Prepaid;
}

public class UpdateShipmentStatusRequest
{
    [Required] public ShipmentStatus Status { get; set; }
    public string Location { get; set; } = string.Empty;
    public string Remarks { get; set; } = string.Empty;
    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }
    public string? FailureReason { get; set; }
}

public class CancelShipmentRequest
{
    [Required] public string Reason { get; set; } = string.Empty;
}

public class ShipmentDto
{
    public Guid Id { get; set; }
    public string TrackingNumber { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public string SenderName { get; set; } = string.Empty;
    public string SenderCity { get; set; } = string.Empty;
    public string SenderCountry { get; set; } = string.Empty;
    public string RecipientName { get; set; } = string.Empty;
    public string RecipientCity { get; set; } = string.Empty;
    public string RecipientCountry { get; set; } = string.Empty;
    public string CargoDescription { get; set; } = string.Empty;
    public decimal WeightKg { get; set; }
    public int Quantity { get; set; }
    public string CargoType { get; set; } = string.Empty;
    public string ServiceType { get; set; } = string.Empty;
    public string PaymentMode { get; set; } = string.Empty;
    public decimal FreightAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? EstimatedDelivery { get; set; }
    public DateTime? ActualDelivery { get; set; }
    public string? AssignedDriverName { get; set; }
    public string? VehicleNumber { get; set; }
    public List<TrackingEventDto> TrackingHistory { get; set; } = new();
    public DateTime CreatedAt { get; set; }
}

public class TrackingEventDto
{
    public string Status { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string Remarks { get; set; } = string.Empty;
    public string UpdatedByName { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
}

public class AssignShipmentRequest
{
    public Guid DriverId { get; set; }
    public string DriverName { get; set; } = string.Empty;
    public Guid VehicleId { get; set; }
    public string VehicleNumber { get; set; } = string.Empty;
}
