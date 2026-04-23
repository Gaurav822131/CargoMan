using MediatR;
using ShipmentService.Application.Commands;
using ShipmentService.Application.DTOs;
using ShipmentService.Domain.Enums;
using ShipmentService.Domain.Interfaces;
using Shared.Common.Wrappers;

namespace ShipmentService.Application.Queries;

public record GetShipmentByIdQuery(Guid Id) : IRequest<ApiResponse<ShipmentDto>>;
public record TrackShipmentQuery(string TrackingNumber) : IRequest<ApiResponse<ShipmentDto>>;
public record GetAllShipmentsQuery(int Page, int PageSize, string? Search, ShipmentStatus? Status) : IRequest<PagedResponse<ShipmentDto>>;
public record GetMyShipmentsQuery(Guid CustomerId, int Page, int PageSize) : IRequest<PagedResponse<ShipmentDto>>;
public record GetDriverShipmentsQuery(Guid DriverId, int Page, int PageSize) : IRequest<PagedResponse<ShipmentDto>>;

public class GetShipmentByIdHandler : IRequestHandler<GetShipmentByIdQuery, ApiResponse<ShipmentDto>>
{
    private readonly IShipmentRepository _repo;
    public GetShipmentByIdHandler(IShipmentRepository repo) => _repo = repo;
    public async Task<ApiResponse<ShipmentDto>> Handle(GetShipmentByIdQuery req, CancellationToken ct)
    { var s = await _repo.GetByIdAsync(req.Id); return s is null ? ApiResponse<ShipmentDto>.Failure("Shipment not found.") : ApiResponse<ShipmentDto>.Success(ShipmentMapper.MapToDto(s)); }
}

public class TrackShipmentHandler : IRequestHandler<TrackShipmentQuery, ApiResponse<ShipmentDto>>
{
    private readonly IShipmentRepository _repo;
    public TrackShipmentHandler(IShipmentRepository repo) => _repo = repo;
    public async Task<ApiResponse<ShipmentDto>> Handle(TrackShipmentQuery req, CancellationToken ct)
    { var s = await _repo.GetByTrackingNumberAsync(req.TrackingNumber); return s is null ? ApiResponse<ShipmentDto>.Failure("No shipment found for: "+req.TrackingNumber) : ApiResponse<ShipmentDto>.Success(ShipmentMapper.MapToDto(s)); }
}

public class GetAllShipmentsHandler : IRequestHandler<GetAllShipmentsQuery, PagedResponse<ShipmentDto>>
{
    private readonly IShipmentRepository _repo;
    public GetAllShipmentsHandler(IShipmentRepository repo) => _repo = repo;
    public async Task<PagedResponse<ShipmentDto>> Handle(GetAllShipmentsQuery req, CancellationToken ct)
    { var (items,total)=await _repo.GetAllAsync(req.Page,req.PageSize,req.Search,req.Status); return PagedResponse<ShipmentDto>.Create(items.Select(ShipmentMapper.MapToDto).ToList(),req.Page,req.PageSize,total); }
}

public class GetMyShipmentsHandler : IRequestHandler<GetMyShipmentsQuery, PagedResponse<ShipmentDto>>
{
    private readonly IShipmentRepository _repo;
    public GetMyShipmentsHandler(IShipmentRepository repo) => _repo = repo;
    public async Task<PagedResponse<ShipmentDto>> Handle(GetMyShipmentsQuery req, CancellationToken ct)
    { var (items,total)=await _repo.GetByCustomerAsync(req.CustomerId,req.Page,req.PageSize); return PagedResponse<ShipmentDto>.Create(items.Select(ShipmentMapper.MapToDto).ToList(),req.Page,req.PageSize,total); }
}

public class GetDriverShipmentsHandler : IRequestHandler<GetDriverShipmentsQuery, PagedResponse<ShipmentDto>>
{
    private readonly IShipmentRepository _repo;
    public GetDriverShipmentsHandler(IShipmentRepository repo) => _repo = repo;
    public async Task<PagedResponse<ShipmentDto>> Handle(GetDriverShipmentsQuery req, CancellationToken ct)
    { var (items,total)=await _repo.GetByDriverAsync(req.DriverId,req.Page,req.PageSize); return PagedResponse<ShipmentDto>.Create(items.Select(ShipmentMapper.MapToDto).ToList(),req.Page,req.PageSize,total); }
}
