using FleetService.Domain.Entities;
using FleetService.Domain.Enums;

namespace FleetService.Domain.Interfaces;

public interface IVehicleRepository
{
    Task<Vehicle?> GetByIdAsync(Guid id);
    Task<Vehicle?> GetByRegistrationAsync(string regNumber);
    Task<(IEnumerable<Vehicle> Items, int Total)> GetAllAsync(int page, int pageSize, VehicleStatus? status, VehicleType? type);
    Task<IEnumerable<Vehicle>> GetAvailableVehiclesAsync();
    Task<IEnumerable<Vehicle>> GetLiveLocationsAsync();
    Task<Vehicle> AddAsync(Vehicle vehicle);
    Task UpdateAsync(Vehicle vehicle);
    Task DeleteAsync(Guid id);
    Task<bool> ExistsAsync(string regNumber);
    Task AddLocationAsync(VehicleLocation location);
}
