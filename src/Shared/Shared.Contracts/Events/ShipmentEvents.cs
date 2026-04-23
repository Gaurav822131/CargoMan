namespace Shared.Contracts.Events;

// Published by ShipmentService when status changes
public record ShipmentStatusChangedEvent
{
    public Guid ShipmentId { get; init; }
    public string TrackingNumber { get; init; } = string.Empty;
    public string CustomerEmail { get; init; } = string.Empty;
    public string CustomerName { get; init; } = string.Empty;
    public string OldStatus { get; init; } = string.Empty;
    public string NewStatus { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public string UpdatedByName { get; init; } = string.Empty;
    public DateTime? EstimatedDelivery { get; init; }
    public DateTime OccurredOn { get; init; } = DateTime.UtcNow;
}

// Published when shipment is delivered - triggers billing
public record ShipmentDeliveredEvent
{
    public Guid ShipmentId { get; init; }
    public string TrackingNumber { get; init; } = string.Empty;
    public Guid CustomerId { get; init; }
    public string CustomerEmail { get; init; } = string.Empty;
    public string CustomerName { get; init; } = string.Empty;
    public decimal FreightAmount { get; init; }
    public decimal TaxAmount { get; init; }
    public decimal TotalAmount { get; init; }
    public DateTime DeliveredAt { get; init; } = DateTime.UtcNow;
}

// Published by BillingService when invoice is generated
public record InvoiceGeneratedEvent
{
    public string InvoiceNumber { get; init; } = string.Empty;
    public string TrackingNumber { get; init; } = string.Empty;
    public string CustomerEmail { get; init; } = string.Empty;
    public string CustomerName { get; init; } = string.Empty;
    public decimal TotalAmount { get; init; }
    public DateTime DueDate { get; init; }
    public DateTime OccurredOn { get; init; } = DateTime.UtcNow;
}
