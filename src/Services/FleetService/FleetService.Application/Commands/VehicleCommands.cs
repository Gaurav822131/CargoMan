using FleetService.Application.DTOs;
using MediatR;
using Shared.Common.Wrappers;

namespace FleetService.Application.Commands;

public record RegisterVehicleCommand(RegisterVehicleRequest Request) : IRequest<ApiResponse<VehicleDto>>;
public record UpdateVehicleCommand(Guid Id, UpdateVehicleRequest Request) : IRequest<ApiResponse<VehicleDto>>;
public record DeleteVehicleCommand(Guid Id) : IRequest<ApiResponse<string>>;
public record UpdateGpsLocationCommand(UpdateGpsLocationRequest Request) : IRequest<ApiResponse<string>>;
