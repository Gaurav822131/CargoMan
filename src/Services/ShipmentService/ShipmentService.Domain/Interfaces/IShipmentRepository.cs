using ShipmentService.Domain.Entities;
using ShipmentService.Domain.Enums;

namespace ShipmentService.Domain.Interfaces;

public interface IShipmentRepository
{
    Task<Shipment?> GetByIdAsync(Guid id);
    Task<Shipment?> GetByTrackingNumberAsync(string trackingNumber);
    Task<(IEnumerable<Shipment> Items, int Total)> GetAllAsync(int page, int pageSize, string? search, ShipmentStatus? status);
    Task<(IEnumerable<Shipment> Items, int Total)> GetByCustomerAsync(Guid customerId, int page, int pageSize);
    Task<(IEnumerable<Shipment> Items, int Total)> GetByDriverAsync(Guid driverId, int page, int pageSize);
    Task<Shipment> AddAsync(Shipment shipment);
    Task UpdateAsync(Shipment shipment);
    Task AddTrackingAsync(ShipmentTracking tracking);
    Task<string> GenerateTrackingNumberAsync();

    // Driver availability queries
    // Returns all active (non-delivered/cancelled) shipments per driver
    Task<IEnumerable<Shipment>> GetActiveShipmentsByDriverAsync(Guid driverId);
    // Returns all shipments currently assigned to ANY driver (active only)
    Task<IEnumerable<Shipment>> GetAllActiveAssignedShipmentsAsync();
    // Returns pending unassigned shipments by city
    Task<IEnumerable<Shipment>> GetPendingShipmentsByCityAsync(string city);
    Task<IEnumerable<Shipment>> GetPendingShipmentsByStateAsync(string state);
}
