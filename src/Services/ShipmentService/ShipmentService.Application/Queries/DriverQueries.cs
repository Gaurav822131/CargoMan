using MediatR;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Shared.Common.Wrappers;
using ShipmentService.Application.DTOs;
using ShipmentService.Domain.Interfaces;

namespace ShipmentService.Application.Queries;

// Get all drivers with their current load — for dispatcher board
public record GetAvailableDriversQuery(string? FilterCity = null, string? FilterState = null)
    : IRequest<ApiResponse<List<AvailableDriverDto>>>;

// Check if specific driver is compatible with a new shipment pickup city
public record CheckDriverCompatibilityQuery(Guid DriverId, string PickupCity, string PickupState)
    : IRequest<ApiResponse<DriverCompatibilityResult>>;

// ─────────────────────────────────────────────────────────────────
// HANDLER: Get Available Drivers
// Cross-service: reads Driver list from AuthDB, shipment load from ShipmentDB
// ─────────────────────────────────────────────────────────────────
public class GetAvailableDriversHandler : IRequestHandler<GetAvailableDriversQuery, ApiResponse<List<AvailableDriverDto>>>
{
    private readonly IShipmentRepository _repo;
    private readonly IConfiguration _config;

    public GetAvailableDriversHandler(IShipmentRepository repo, IConfiguration config)
    { _repo = repo; _config = config; }

    public async Task<ApiResponse<List<AvailableDriverDto>>> Handle(GetAvailableDriversQuery req, CancellationToken ct)
    {
        // Step 1: Fetch all users with Role=Driver from AuthDB
        var drivers = new List<(Guid Id, string Name, string Email)>();
        var authConn = _config.GetConnectionString("AuthDb");
        using (var conn = new SqlConnection(authConn))
        {
            await conn.OpenAsync(ct);
            var cmd = conn.CreateCommand();
            cmd.CommandText = "SELECT Id, FirstName + ' ' + LastName AS FullName, Email FROM Users WHERE Role = 'Driver' AND IsActive = 1 AND IsDeleted = 0";
            using var reader = await cmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
                drivers.Add((reader.GetGuid(0), reader.GetString(1), reader.GetString(2)));
        }

        if (!drivers.Any())
            return ApiResponse<List<AvailableDriverDto>>.Success(new(), "No drivers found in the system.");

        // Step 2: Get all active shipments grouped by driver
        var activeShipments = (await _repo.GetAllActiveAssignedShipmentsAsync()).ToList();

        // Step 3: Build AvailableDriverDto for each driver
        var result = new List<AvailableDriverDto>();

        foreach (var (id, name, email) in drivers)
        {
            var myShipments = activeShipments.Where(s => s.AssignedDriverId == id).ToList();

            var dto = new AvailableDriverDto
            {
                DriverId             = id,
                DriverName           = name,
                Email                = email,
                ActiveShipmentCount  = myShipments.Count,
                ActiveTrackingNumbers = myShipments.Select(s => s.TrackingNumber).ToList(),
                ActivePickupCities   = myShipments.Select(s => s.SenderCity).Distinct().ToList(),
                ActivePickupStates   = myShipments.Select(s => s.SenderState).Distinct().ToList(),
                CurrentVehicleNumber = myShipments.FirstOrDefault()?.VehicleNumber ?? string.Empty,
            };

            // Availability label
            dto.AvailabilityStatus = myShipments.Count == 0
                ? "Free"
                : $"On Route ({myShipments.Count} shipment{(myShipments.Count > 1 ? "s" : "")})";

            // Apply city/state filter if provided
            if (!string.IsNullOrEmpty(req.FilterCity))
            {
                // Include driver only if: free OR already picking up from same city
                bool isFree = myShipments.Count == 0;
                bool sameCity = myShipments.Any(s => s.SenderCity.ToLower() == req.FilterCity.ToLower());
                bool sameState = !string.IsNullOrEmpty(req.FilterState) &&
                                 myShipments.Any(s => s.SenderState.ToLower() == req.FilterState.ToLower());
                if (!isFree && !sameCity && !sameState) continue;
            }

            result.Add(dto);
        }

        // Sort: free drivers first, then by shipment count ascending
        result = result.OrderBy(d => d.ActiveShipmentCount).ToList();

        var msg = req.FilterCity != null
            ? $"{result.Count} driver(s) available for pickup from {req.FilterCity}"
            : $"{result.Count} driver(s) found. {result.Count(d => d.ActiveShipmentCount == 0)} free, {result.Count(d => d.ActiveShipmentCount > 0)} on route.";

        return ApiResponse<List<AvailableDriverDto>>.Success(result, msg);
    }
}

// ─────────────────────────────────────────────────────────────────
// HANDLER: Check if a driver can take a new shipment from a city
// Rule: Driver can only carry shipments from SAME city OR same state
// ─────────────────────────────────────────────────────────────────
public class CheckDriverCompatibilityHandler : IRequestHandler<CheckDriverCompatibilityQuery, ApiResponse<DriverCompatibilityResult>>
{
    private readonly IShipmentRepository _repo;
    private readonly IConfiguration _config;

    public CheckDriverCompatibilityHandler(IShipmentRepository repo, IConfiguration config)
    { _repo = repo; _config = config; }

    public async Task<ApiResponse<DriverCompatibilityResult>> Handle(CheckDriverCompatibilityQuery req, CancellationToken ct)
    {
        var active = (await _repo.GetActiveShipmentsByDriverAsync(req.DriverId)).ToList();

        // Driver is free — compatible with any city
        if (!active.Any())
        {
            return ApiResponse<DriverCompatibilityResult>.Success(new DriverCompatibilityResult
            { IsCompatible = true, Reason = $"Driver is free. Can pick up from {req.PickupCity}." });
        }

        var existingCities  = active.Select(s => s.SenderCity.ToLower()).Distinct().ToList();
        var existingStates  = active.Select(s => s.SenderState.ToLower()).Distinct().ToList();
        bool sameCity  = existingCities.Contains(req.PickupCity.ToLower());
        bool sameState = existingStates.Contains(req.PickupState.ToLower());

        if (sameCity)
        {
            return ApiResponse<DriverCompatibilityResult>.Success(new DriverCompatibilityResult
            { IsCompatible = true, Reason = $"Driver already has {active.Count} shipment(s) from {req.PickupCity}. Batch pickup allowed." });
        }

        if (sameState)
        {
            return ApiResponse<DriverCompatibilityResult>.Success(new DriverCompatibilityResult
            { IsCompatible = true, Reason = $"Driver has shipments from same state ({req.PickupState}). Assignment allowed." });
        }

        // Incompatible — driver is already assigned to a different city/state
        var existing = string.Join(", ", existingCities.Select(c => c.ToUpper()));
        return ApiResponse<DriverCompatibilityResult>.Success(new DriverCompatibilityResult
        {
            IsCompatible = false,
            Reason = $"Driver is already on route from {existing}. New pickup from {req.PickupCity} ({req.PickupState}) is a different location. Assign a free driver instead."
        });
    }
}
