namespace ShipmentService.Domain.Enums;

public enum ShipmentStatus
{
    Pending,
    Booked,
    PickedUp,
    InTransit,
    AtWarehouse,
    OutForDelivery,
    Delivered,
    FailedDelivery,
    Cancelled,
    Returned
}
