using MediatR;
using Shared.Common.Wrappers;
using WarehouseService.Application.DTOs;

namespace WarehouseService.Application.Commands;

public record CreateBinCommand(CreateBinRequest Request) : IRequest<ApiResponse<BinDto>>;
public record ReceiveCargoCommand(ReceiveCargoRequest Request, string ReceivedByName) : IRequest<ApiResponse<ReceiptDto>>;
public record ReleaseCargoCommand(ReleaseCargoRequest Request, string ReleasedByName) : IRequest<ApiResponse<string>>;
