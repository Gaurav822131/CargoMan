using FleetService.Domain.Entities;
using FleetService.Domain.Enums;
using FleetService.Domain.Interfaces;
using FleetService.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace FleetService.Infrastructure.Repositories;

public class VehicleRepository : IVehicleRepository
{
    private readonly FleetDbContext _db;
    public VehicleRepository(FleetDbContext db) => _db = db;

    public async Task<Vehicle?> GetByIdAsync(Guid id) => await _db.Vehicles.Include(v=>v.LocationHistory.OrderByDescending(l=>l.Timestamp).Take(10)).FirstOrDefaultAsync(v=>v.Id==id);
    public async Task<Vehicle?> GetByRegistrationAsync(string reg) => await _db.Vehicles.FirstOrDefaultAsync(v=>v.RegistrationNumber==reg.ToUpper());
    public async Task<bool> ExistsAsync(string reg) => await _db.Vehicles.AnyAsync(v=>v.RegistrationNumber==reg.ToUpper());

    public async Task<(IEnumerable<Vehicle>, int)> GetAllAsync(int page, int size, VehicleStatus? status, VehicleType? type)
    {
        var q = _db.Vehicles.AsQueryable();
        if (status.HasValue) q=q.Where(v=>v.Status==status.Value);
        if (type.HasValue) q=q.Where(v=>v.Type==type.Value);
        var total=await q.CountAsync();
        var items=await q.OrderByDescending(v=>v.CreatedAt).Skip((page-1)*size).Take(size).ToListAsync();
        return (items, total);
    }

    public async Task<IEnumerable<Vehicle>> GetAvailableVehiclesAsync() => await _db.Vehicles.Where(v=>v.Status==VehicleStatus.Available).ToListAsync();
    public async Task<IEnumerable<Vehicle>> GetLiveLocationsAsync() => await _db.Vehicles.Where(v=>v.Status==VehicleStatus.InUse&&v.GpsConfigured).ToListAsync();
    public async Task<Vehicle> AddAsync(Vehicle v) { await _db.Vehicles.AddAsync(v); await _db.SaveChangesAsync(); return v; }
    public async Task UpdateAsync(Vehicle v) { _db.Vehicles.Update(v); await _db.SaveChangesAsync(); }
    public async Task DeleteAsync(Guid id) { var v=await GetByIdAsync(id); if(v is null) return; v.IsDeleted=true; v.DeletedAt=DateTime.UtcNow; await _db.SaveChangesAsync(); }
    public async Task AddLocationAsync(VehicleLocation loc) { await _db.VehicleLocations.AddAsync(loc); await _db.SaveChangesAsync(); }
}
