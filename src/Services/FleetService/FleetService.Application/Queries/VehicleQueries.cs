using FleetService.Application.Commands;
using FleetService.Application.DTOs;
using FleetService.Domain.Enums;
using FleetService.Domain.Interfaces;
using MediatR;
using Shared.Common.Wrappers;

namespace FleetService.Application.Queries;

public record GetVehicleByIdQuery(Guid Id) : IRequest<ApiResponse<VehicleDto>>;
public record GetAllVehiclesQuery(int Page, int PageSize, VehicleStatus? Status, VehicleType? Type) : IRequest<PagedResponse<VehicleDto>>;
public record GetAvailableVehiclesQuery() : IRequest<ApiResponse<List<VehicleDto>>>;
public record GetLiveLocationsQuery() : IRequest<ApiResponse<List<LiveLocationDto>>>;

public class GetVehicleByIdHandler : IRequestHandler<GetVehicleByIdQuery, ApiResponse<VehicleDto>>
{
    private readonly IVehicleRepository _repo;
    public GetVehicleByIdHandler(IVehicleRepository repo) => _repo = repo;
    public async Task<ApiResponse<VehicleDto>> Handle(GetVehicleByIdQuery req, CancellationToken ct)
    { var v=await _repo.GetByIdAsync(req.Id); return v is null ? ApiResponse<VehicleDto>.Failure("Vehicle not found.") : ApiResponse<VehicleDto>.Success(VehicleMapper.MapToDto(v)); }
}

public class GetAllVehiclesHandler : IRequestHandler<GetAllVehiclesQuery, PagedResponse<VehicleDto>>
{
    private readonly IVehicleRepository _repo;
    public GetAllVehiclesHandler(IVehicleRepository repo) => _repo = repo;
    public async Task<PagedResponse<VehicleDto>> Handle(GetAllVehiclesQuery req, CancellationToken ct)
    { var (items,total)=await _repo.GetAllAsync(req.Page,req.PageSize,req.Status,req.Type); return PagedResponse<VehicleDto>.Create(items.Select(VehicleMapper.MapToDto).ToList(),req.Page,req.PageSize,total); }
}

public class GetAvailableVehiclesHandler : IRequestHandler<GetAvailableVehiclesQuery, ApiResponse<List<VehicleDto>>>
{
    private readonly IVehicleRepository _repo;
    public GetAvailableVehiclesHandler(IVehicleRepository repo) => _repo = repo;
    public async Task<ApiResponse<List<VehicleDto>>> Handle(GetAvailableVehiclesQuery req, CancellationToken ct)
    { var items=await _repo.GetAvailableVehiclesAsync(); return ApiResponse<List<VehicleDto>>.Success(items.Select(VehicleMapper.MapToDto).ToList(), "Available vehicles retrieved."); }
}

public class GetLiveLocationsHandler : IRequestHandler<GetLiveLocationsQuery, ApiResponse<List<LiveLocationDto>>>
{
    private readonly IVehicleRepository _repo;
    public GetLiveLocationsHandler(IVehicleRepository repo) => _repo = repo;
    public async Task<ApiResponse<List<LiveLocationDto>>> Handle(GetLiveLocationsQuery req, CancellationToken ct)
    {
        var vehicles = await _repo.GetLiveLocationsAsync();
        var dtos = vehicles.Select(v => new LiveLocationDto
        {
            VehicleId=v.Id, RegistrationNumber=v.RegistrationNumber,
            DriverName=v.AssignedDriverName??string.Empty, VehicleType=v.Type.ToString(),
            Latitude=v.LastLatitude, Longitude=v.LastLongitude,
            SpeedKmh=v.CurrentSpeedKmh, Status=v.Status.ToString(),
            LastUpdate=v.LastLocationUpdate
        }).ToList();
        return ApiResponse<List<LiveLocationDto>>.Success(dtos, $"{dtos.Count} vehicles on live map.");
    }
}
