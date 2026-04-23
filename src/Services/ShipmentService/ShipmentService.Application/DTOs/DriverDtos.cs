namespace ShipmentService.Application.DTOs;

// Returned when dispatcher queries available drivers
public class AvailableDriverDto
{
    public Guid DriverId { get; set; }
    public string DriverName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public int ActiveShipmentCount { get; set; }
    public List<string> ActiveTrackingNumbers { get; set; } = new();
    public List<string> ActivePickupCities { get; set; } = new();
    public List<string> ActivePickupStates { get; set; } = new();
    // Can this driver take a shipment from a given city?
    public bool CanTakeMoreShipments => ActiveShipmentCount < 10;
    public bool HasActiveAssignment => ActiveShipmentCount > 0;
    public string CurrentVehicleNumber { get; set; } = string.Empty;
    public string AvailabilityStatus { get; set; } = string.Empty;
}

public class DriverCompatibilityResult
{
    public bool IsCompatible { get; set; }
    public string Reason { get; set; } = string.Empty;
    public AvailableDriverDto? Driver { get; set; }
}
