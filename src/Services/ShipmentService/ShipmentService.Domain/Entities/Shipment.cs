using Shared.Common.BaseEntities;
using ShipmentService.Domain.Enums;

namespace ShipmentService.Domain.Entities;

public class Shipment : AuditableEntity
{
    public string TrackingNumber { get; set; } = string.Empty;
    public Guid CustomerId { get; set; }
    public string CustomerEmail { get; set; } = string.Empty;

    // Sender Details
    public string SenderName { get; set; } = string.Empty;
    public string SenderPhone { get; set; } = string.Empty;
    public string SenderAddress { get; set; } = string.Empty;
    public string SenderCity { get; set; } = string.Empty;
    public string SenderState { get; set; } = string.Empty;
    public string SenderCountry { get; set; } = string.Empty;
    public string SenderPostalCode { get; set; } = string.Empty;

    // Recipient Details
    public string RecipientName { get; set; } = string.Empty;
    public string RecipientPhone { get; set; } = string.Empty;
    public string RecipientAddress { get; set; } = string.Empty;
    public string RecipientCity { get; set; } = string.Empty;
    public string RecipientState { get; set; } = string.Empty;
    public string RecipientCountry { get; set; } = string.Empty;
    public string RecipientPostalCode { get; set; } = string.Empty;

    // Cargo Details
    public string CargoDescription { get; set; } = string.Empty;
    public decimal WeightKg { get; set; }
    public decimal VolumeM3 { get; set; }
    public int Quantity { get; set; } = 1;
    public CargoType CargoType { get; set; } = CargoType.Standard;
    public decimal DeclaredValue { get; set; }

    // Service Details
    public ServiceType ServiceType { get; set; } = ServiceType.Standard;
    public PaymentMode PaymentMode { get; set; } = PaymentMode.Prepaid;
    public decimal FreightAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal TotalAmount { get; set; }

    // Status
    public ShipmentStatus Status { get; set; } = ShipmentStatus.Pending;
    public DateTime? EstimatedDelivery { get; set; }
    public DateTime? ActualDelivery { get; set; }
    public string? CancellationReason { get; set; }
    public string? FailureReason { get; set; }

    // Assignment
    public Guid? AssignedDriverId { get; set; }
    public string? AssignedDriverName { get; set; }
    public Guid? AssignedVehicleId { get; set; }
    public string? VehicleNumber { get; set; }

    // Navigation
    public List<ShipmentTracking> TrackingHistory { get; set; } = new();
}
