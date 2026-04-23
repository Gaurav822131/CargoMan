using Microsoft.EntityFrameworkCore;
using ShipmentService.Domain.Entities;
using ShipmentService.Domain.Enums;
using ShipmentService.Domain.Interfaces;
using ShipmentService.Infrastructure.Persistence;

namespace ShipmentService.Infrastructure.Repositories;

public class ShipmentRepository : IShipmentRepository
{
    private readonly ShipmentDbContext _db;

    public ShipmentRepository(ShipmentDbContext db)
    {
        _db = db;
    }

    // Active = not Delivered, not Cancelled, not Returned
    private static readonly List<ShipmentStatus> ActiveStatuses = new()
    {
        ShipmentStatus.Pending,
        ShipmentStatus.Booked,
        ShipmentStatus.PickedUp,
        ShipmentStatus.InTransit,
        ShipmentStatus.AtWarehouse,
        ShipmentStatus.OutForDelivery,
        ShipmentStatus.FailedDelivery
    };

    public async Task<Shipment?> GetByIdAsync(Guid id) =>
        await _db.Shipments
            .Include(s => s.TrackingHistory)
            .FirstOrDefaultAsync(s => s.Id == id);

    public async Task<Shipment?> GetByTrackingNumberAsync(string tn) =>
        await _db.Shipments
            .Include(s => s.TrackingHistory)
            .FirstOrDefaultAsync(s => s.TrackingNumber == tn);

    public async Task<(IEnumerable<Shipment>, int)> GetAllAsync(int page, int size, string? search, ShipmentStatus? status)
    {
        var q = _db.Shipments
            .Include(s => s.TrackingHistory)
            .AsQueryable();

        if (!string.IsNullOrEmpty(search))
        {
            q = q.Where(s =>
                s.TrackingNumber.Contains(search) ||
                s.CustomerEmail.Contains(search) ||
                s.RecipientName.Contains(search));
        }

        if (status.HasValue)
        {
            q = q.Where(s => s.Status == status.Value);
        }

        var total = await q.CountAsync();

        var items = await q
            .OrderByDescending(s => s.CreatedAt)
            .Skip((page - 1) * size)
            .Take(size)
            .ToListAsync();

        return (items, total);
    }

    public async Task<(IEnumerable<Shipment>, int)> GetByCustomerAsync(Guid cId, int page, int size)
    {
        var q = _db.Shipments
            .Include(s => s.TrackingHistory)
            .Where(s => s.CustomerId == cId);

        var total = await q.CountAsync();

        var items = await q
            .OrderByDescending(s => s.CreatedAt)
            .Skip((page - 1) * size)
            .Take(size)
            .ToListAsync();

        return (items, total);
    }

    public async Task<(IEnumerable<Shipment>, int)> GetByDriverAsync(Guid dId, int page, int size)
    {
        var q = _db.Shipments
            .Include(s => s.TrackingHistory)
            .Where(s => s.AssignedDriverId == dId);

        var total = await q.CountAsync();

        var items = await q
            .OrderByDescending(s => s.CreatedAt)
            .Skip((page - 1) * size)
            .Take(size)
            .ToListAsync();

        return (items, total);
    }

    public async Task<Shipment> AddAsync(Shipment s)
    {
        await _db.Shipments.AddAsync(s);
        await _db.SaveChangesAsync();
        return s;
    }

    public async Task UpdateAsync(Shipment s)
    {
        _db.Shipments.Update(s);
        await _db.SaveChangesAsync();
    }

    public async Task AddTrackingAsync(ShipmentTracking t)
    {
        await _db.ShipmentTrackings.AddAsync(t);
        await _db.SaveChangesAsync();
    }

    public async Task<string> GenerateTrackingNumberAsync()
    {
        var count = await _db.Shipments.IgnoreQueryFilters().CountAsync();
        return "CMS-" + DateTime.UtcNow.Year + "-" + (count + 1).ToString("D6");
    }

    // Returns active shipments currently held by a driver
    public async Task<IEnumerable<Shipment>> GetActiveShipmentsByDriverAsync(Guid driverId)
    {
        return await _db.Shipments
            .Where(s => s.AssignedDriverId == driverId &&
                        ActiveStatuses.Contains(s.Status))
            .OrderBy(s => s.CreatedAt)
            .ToListAsync();
    }

    // Returns all active assigned shipments across all drivers
    public async Task<IEnumerable<Shipment>> GetAllActiveAssignedShipmentsAsync()
    {
        return await _db.Shipments
            .Where(s => s.AssignedDriverId != null &&
                        ActiveStatuses.Contains(s.Status))
            .OrderBy(s => s.AssignedDriverId)
            .ToListAsync();
    }

    // Pending unassigned shipments from a specific city
    public async Task<IEnumerable<Shipment>> GetPendingShipmentsByCityAsync(string city)
    {
        return await _db.Shipments
            .Where(s => s.Status == ShipmentStatus.Pending &&
                        s.AssignedDriverId == null &&
                        s.SenderCity == city)
            .ToListAsync();
    }

    // Pending unassigned shipments from a specific state
    public async Task<IEnumerable<Shipment>> GetPendingShipmentsByStateAsync(string state)
    {
        return await _db.Shipments
            .Where(s => s.Status == ShipmentStatus.Pending &&
                        s.AssignedDriverId == null &&
                        s.SenderState == state)
            .ToListAsync();
    }
}