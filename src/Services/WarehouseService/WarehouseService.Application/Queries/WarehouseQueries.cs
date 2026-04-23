using MediatR;
using Shared.Common.Wrappers;
using WarehouseService.Application.Commands;
using WarehouseService.Application.DTOs;
using WarehouseService.Domain.Enums;
using WarehouseService.Domain.Interfaces;

namespace WarehouseService.Application.Queries;

public record GetAllBinsQuery(int Page, int PageSize, BinStatus? Status) : IRequest<PagedResponse<BinDto>>;
public record GetAvailableBinsQuery() : IRequest<ApiResponse<List<BinDto>>>;
public record GetReceiptByTrackingQuery(string TrackingNumber) : IRequest<ApiResponse<ReceiptDto>>;
public record GetAllReceiptsQuery(int Page, int PageSize) : IRequest<PagedResponse<ReceiptDto>>;
public record GetCurrentInventoryQuery() : IRequest<ApiResponse<List<InventoryItemDto>>>;

public class GetAllBinsHandler : IRequestHandler<GetAllBinsQuery, PagedResponse<BinDto>>
{ private readonly IWarehouseRepository _repo; public GetAllBinsHandler(IWarehouseRepository repo) => _repo=repo; public async Task<PagedResponse<BinDto>> Handle(GetAllBinsQuery req, CancellationToken ct) { var (items,total)=await _repo.GetAllBinsAsync(req.Page,req.PageSize,req.Status); return PagedResponse<BinDto>.Create(items.Select(WarehouseMapper.MapBinToDto).ToList(),req.Page,req.PageSize,total); } }
public class GetAvailableBinsHandler : IRequestHandler<GetAvailableBinsQuery, ApiResponse<List<BinDto>>>
{ private readonly IWarehouseRepository _repo; public GetAvailableBinsHandler(IWarehouseRepository repo) => _repo=repo; public async Task<ApiResponse<List<BinDto>>> Handle(GetAvailableBinsQuery req, CancellationToken ct) { var items=await _repo.GetAvailableBinsAsync(); return ApiResponse<List<BinDto>>.Success(items.Select(WarehouseMapper.MapBinToDto).ToList(),$"{items.Count()} bins available."); } }
public class GetReceiptByTrackingHandler : IRequestHandler<GetReceiptByTrackingQuery, ApiResponse<ReceiptDto>>
{ private readonly IWarehouseRepository _repo; public GetReceiptByTrackingHandler(IWarehouseRepository repo) => _repo=repo; public async Task<ApiResponse<ReceiptDto>> Handle(GetReceiptByTrackingQuery req, CancellationToken ct) { var r=await _repo.GetReceiptByTrackingAsync(req.TrackingNumber); return r is null?ApiResponse<ReceiptDto>.Failure("No receipt found."):ApiResponse<ReceiptDto>.Success(WarehouseMapper.MapReceiptToDto(r)); } }
public class GetAllReceiptsHandler : IRequestHandler<GetAllReceiptsQuery, PagedResponse<ReceiptDto>>
{ private readonly IWarehouseRepository _repo; public GetAllReceiptsHandler(IWarehouseRepository repo) => _repo=repo; public async Task<PagedResponse<ReceiptDto>> Handle(GetAllReceiptsQuery req, CancellationToken ct) { var (items,total)=await _repo.GetAllReceiptsAsync(req.Page,req.PageSize); return PagedResponse<ReceiptDto>.Create(items.Select(WarehouseMapper.MapReceiptToDto).ToList(),req.Page,req.PageSize,total); } }

public class GetCurrentInventoryHandler : IRequestHandler<GetCurrentInventoryQuery, ApiResponse<List<InventoryItemDto>>>
{
    private readonly IWarehouseRepository _repo;
    public GetCurrentInventoryHandler(IWarehouseRepository repo) => _repo=repo;
    public async Task<ApiResponse<List<InventoryItemDto>>> Handle(GetCurrentInventoryQuery req, CancellationToken ct)
    {
        var items = await _repo.GetCurrentInventoryAsync();
        var dtos = items.Select(i => new InventoryItemDto { BinCode=i.BinCode, Zone=i.Zone, Row=i.Row, Level=i.Level, TrackingNumber=i.TrackingNumber, Condition=i.Condition, ReceivedByName=i.ReceivedByName, ReceivedAt=i.ReceivedAt, IsDamageReportCreated=i.IsDamageReportCreated }).ToList();
        return ApiResponse<List<InventoryItemDto>>.Success(dtos, $"{dtos.Count} items currently in warehouse.");
    }
}
