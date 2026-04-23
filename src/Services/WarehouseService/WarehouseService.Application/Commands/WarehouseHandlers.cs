using MediatR;
using Shared.Common.Wrappers;
using WarehouseService.Application.Commands;
using WarehouseService.Application.DTOs;
using WarehouseService.Domain.Entities;
using WarehouseService.Domain.Enums;
using WarehouseService.Domain.Interfaces;

namespace WarehouseService.Application.Commands;

public class CreateBinHandler : IRequestHandler<CreateBinCommand, ApiResponse<BinDto>>
{
    private readonly IWarehouseRepository _repo;
    public CreateBinHandler(IWarehouseRepository repo) => _repo = repo;
    public async Task<ApiResponse<BinDto>> Handle(CreateBinCommand req, CancellationToken ct)
    {
        var existing = await _repo.GetBinByCodeAsync(req.Request.BinCode);
        if (existing is not null) return ApiResponse<BinDto>.Failure("Bin with this code already exists.");
        var bin = new WarehouseBin { BinCode=req.Request.BinCode.ToUpper(), Zone=req.Request.Zone, Row=req.Request.Row, Level=req.Request.Level, MaxWeightKg=req.Request.MaxWeightKg, MaxVolumeM3=req.Request.MaxVolumeM3, Notes=req.Request.Notes, Status=BinStatus.Available };
        await _repo.AddBinAsync(bin);
        return ApiResponse<BinDto>.Success(WarehouseMapper.MapBinToDto(bin), "Bin created successfully.");
    }
}

public class ReceiveCargoHandler : IRequestHandler<ReceiveCargoCommand, ApiResponse<ReceiptDto>>
{
    private readonly IWarehouseRepository _repo;
    public ReceiveCargoHandler(IWarehouseRepository repo) => _repo = repo;
    public async Task<ApiResponse<ReceiptDto>> Handle(ReceiveCargoCommand req, CancellationToken ct)
    {
        // FIXED: Validate tracking number exists in ShipmentDB
        var shipmentExists = await _repo.ShipmentExistsAsync(req.Request.TrackingNumber);
        if (!shipmentExists) return ApiResponse<ReceiptDto>.Failure($"No shipment found with tracking number {req.Request.TrackingNumber}. Please verify the tracking number.");
        var bin = await _repo.GetBinByIdAsync(req.Request.BinId);
        if (bin is null) return ApiResponse<ReceiptDto>.Failure("Bin not found.");
        if (bin.Status != BinStatus.Available) return ApiResponse<ReceiptDto>.Failure($"Bin {bin.BinCode} is not available. Status: {bin.Status}");
        var existing = await _repo.GetReceiptByTrackingAsync(req.Request.TrackingNumber);
        if (existing is not null && existing.ReleasedAt is null) return ApiResponse<ReceiptDto>.Failure("This cargo is already in the warehouse.");
        bin.Status=BinStatus.Occupied; bin.CurrentTrackingNumber=req.Request.TrackingNumber;
        await _repo.UpdateBinAsync(bin);
        var isDamaged = req.Request.Condition != CargoCondition.Good;
        var receipt = new WarehouseReceipt { TrackingNumber=req.Request.TrackingNumber, BinId=bin.Id, BinCode=bin.BinCode, ReceivedByName=req.ReceivedByName, Condition=req.Request.Condition, Remarks=req.Request.Remarks, ReceivedAt=DateTime.UtcNow, IsDamageReportCreated=isDamaged };
        await _repo.AddReceiptAsync(receipt);
        var msg = isDamaged ? $"Cargo received with damage report. Condition: {req.Request.Condition}" : "Cargo received and stored successfully.";
        return ApiResponse<ReceiptDto>.Success(WarehouseMapper.MapReceiptToDto(receipt), msg);
    }
}

public class ReleaseCargoHandler : IRequestHandler<ReleaseCargoCommand, ApiResponse<string>>
{
    private readonly IWarehouseRepository _repo;
    public ReleaseCargoHandler(IWarehouseRepository repo) => _repo = repo;
    public async Task<ApiResponse<string>> Handle(ReleaseCargoCommand req, CancellationToken ct)
    {
        var receipt = await _repo.GetReceiptByTrackingAsync(req.Request.TrackingNumber);
        if (receipt is null) return ApiResponse<string>.Failure("No warehouse receipt found for this tracking number.");
        if (receipt.ReleasedAt.HasValue) return ApiResponse<string>.Failure("Cargo already released.");
        receipt.ReleasedAt=DateTime.UtcNow; receipt.Remarks+=$" | Released by {req.ReleasedByName}";
        await _repo.UpdateReceiptAsync(receipt);
        var bin = await _repo.GetBinByIdAsync(receipt.BinId);
        if (bin is not null) { bin.Status=BinStatus.Available; bin.CurrentTrackingNumber=null; await _repo.UpdateBinAsync(bin); }
        return ApiResponse<string>.Success($"Cargo {req.Request.TrackingNumber} released from bin {receipt.BinCode}.");
    }
}

public static class WarehouseMapper
{
    public static BinDto MapBinToDto(WarehouseBin b) => new() { Id=b.Id, BinCode=b.BinCode, Zone=b.Zone, Row=b.Row, Level=b.Level, MaxWeightKg=b.MaxWeightKg, MaxVolumeM3=b.MaxVolumeM3, Status=b.Status.ToString(), CurrentTrackingNumber=b.CurrentTrackingNumber, Notes=b.Notes };
    public static ReceiptDto MapReceiptToDto(WarehouseReceipt r) => new() { Id=r.Id, TrackingNumber=r.TrackingNumber, BinCode=r.BinCode, ReceivedByName=r.ReceivedByName, Condition=r.Condition.ToString(), Remarks=r.Remarks, IsDamageReportCreated=r.IsDamageReportCreated, ReceivedAt=r.ReceivedAt, ReleasedAt=r.ReleasedAt };
}
