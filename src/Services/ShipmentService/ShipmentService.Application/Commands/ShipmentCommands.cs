using MediatR;
using ShipmentService.Application.DTOs;
using Shared.Common.Wrappers;

namespace ShipmentService.Application.Commands;

public record CreateShipmentCommand(CreateShipmentRequest Request, Guid CustomerId, string CustomerEmail) : IRequest<ApiResponse<ShipmentDto>>;
public record AssignShipmentCommand(Guid ShipmentId, AssignShipmentRequest Request, string AssignedByName) : IRequest<ApiResponse<ShipmentDto>>;
public record UpdateShipmentStatusCommand(Guid ShipmentId, UpdateShipmentStatusRequest Request, string UpdatedByName) : IRequest<ApiResponse<ShipmentDto>>;
public record CancelShipmentCommand(Guid ShipmentId, string Reason, Guid RequestedById, bool IsStaff) : IRequest<ApiResponse<string>>;
