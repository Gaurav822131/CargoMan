using FleetService.Application.Commands;
using FleetService.Application.DTOs;
using FleetService.Domain.Entities;
using FleetService.Domain.Enums;
using FleetService.Domain.Interfaces;
using MediatR;
using Shared.Common.Wrappers;

namespace FleetService.Application.Commands;

public class RegisterVehicleHandler : IRequestHandler<RegisterVehicleCommand, ApiResponse<VehicleDto>>
{
    private readonly IVehicleRepository _repo;
    public RegisterVehicleHandler(IVehicleRepository repo) => _repo = repo;
    public async Task<ApiResponse<VehicleDto>> Handle(RegisterVehicleCommand req, CancellationToken ct)
    {
        if (await _repo.ExistsAsync(req.Request.RegistrationNumber))
            return ApiResponse<VehicleDto>.Failure("Vehicle with this registration number already exists.");
        var gpsConfigured = !string.IsNullOrEmpty(req.Request.GpsDeviceId);
        var vehicle = new Vehicle
        {
            RegistrationNumber=req.Request.RegistrationNumber.ToUpper().Trim(),
            Type=req.Request.Type, Make=req.Request.Make, Model=req.Request.Model,
            Year=req.Request.Year, CapacityKg=req.Request.CapacityKg,
            CapacityM3=req.Request.CapacityM3, FuelType=req.Request.FuelType,
            GpsDeviceId=req.Request.GpsDeviceId, GpsConfigured=gpsConfigured,
            Status=VehicleStatus.Available, NextServiceDate=req.Request.NextServiceDate,
            MileageThreshold=req.Request.MileageThreshold,
            InsuranceNumber=req.Request.InsuranceNumber,
            InsuranceExpiry=req.Request.InsuranceExpiry
        };
        await _repo.AddAsync(vehicle);
        var msg = gpsConfigured ? "Vehicle registered and GPS configured." : "Vehicle registered. GPS tracking not configured.";
        return ApiResponse<VehicleDto>.Success(VehicleMapper.MapToDto(vehicle), msg);
    }
}

public class UpdateVehicleHandler : IRequestHandler<UpdateVehicleCommand, ApiResponse<VehicleDto>>
{
    private readonly IVehicleRepository _repo;
    public UpdateVehicleHandler(IVehicleRepository repo) => _repo = repo;
    public async Task<ApiResponse<VehicleDto>> Handle(UpdateVehicleCommand req, CancellationToken ct)
    {
        var v = await _repo.GetByIdAsync(req.Id);
        if (v is null) return ApiResponse<VehicleDto>.Failure("Vehicle not found.");
        if (!string.IsNullOrEmpty(req.Request.Make)) v.Make=req.Request.Make;
        if (!string.IsNullOrEmpty(req.Request.Model)) v.Model=req.Request.Model;
        if (req.Request.CapacityKg > 0) v.CapacityKg=req.Request.CapacityKg;
        if (req.Request.CapacityM3 > 0) v.CapacityM3=req.Request.CapacityM3;
        if (req.Request.NextServiceDate.HasValue) v.NextServiceDate=req.Request.NextServiceDate;
        if (req.Request.MileageThreshold > 0) v.MileageThreshold=req.Request.MileageThreshold;
        if (!string.IsNullOrEmpty(req.Request.InsuranceNumber)) v.InsuranceNumber=req.Request.InsuranceNumber;
        if (req.Request.InsuranceExpiry.HasValue) v.InsuranceExpiry=req.Request.InsuranceExpiry;
        if (req.Request.CurrentMileage > 0) v.CurrentMileage=req.Request.CurrentMileage;
        v.Status=req.Request.Status;
        await _repo.UpdateAsync(v);
        return ApiResponse<VehicleDto>.Success(VehicleMapper.MapToDto(v), "Vehicle updated.");
    }
}

public class DeleteVehicleHandler : IRequestHandler<DeleteVehicleCommand, ApiResponse<string>>
{
    private readonly IVehicleRepository _repo;
    public DeleteVehicleHandler(IVehicleRepository repo) => _repo = repo;
    public async Task<ApiResponse<string>> Handle(DeleteVehicleCommand req, CancellationToken ct)
    {
        var v = await _repo.GetByIdAsync(req.Id);
        if (v is null) return ApiResponse<string>.Failure("Vehicle not found.");
        if (v.Status == VehicleStatus.InUse) return ApiResponse<string>.Failure("Cannot remove a vehicle that is currently in use.");
        await _repo.DeleteAsync(req.Id);
        return ApiResponse<string>.Success("Vehicle removed from fleet.");
    }
}

public class UpdateGpsLocationHandler : IRequestHandler<UpdateGpsLocationCommand, ApiResponse<string>>
{
    private readonly IVehicleRepository _repo;
    public UpdateGpsLocationHandler(IVehicleRepository repo) => _repo = repo;
    public async Task<ApiResponse<string>> Handle(UpdateGpsLocationCommand req, CancellationToken ct)
    {
        var v = await _repo.GetByIdAsync(req.Request.VehicleId);
        if (v is null) return ApiResponse<string>.Failure("Vehicle not found.");
        v.LastLatitude=req.Request.Latitude; v.LastLongitude=req.Request.Longitude;
        v.CurrentSpeedKmh=req.Request.SpeedKmh; v.LastLocationUpdate=DateTime.UtcNow;
        await _repo.UpdateAsync(v);
        await _repo.AddLocationAsync(new VehicleLocation { VehicleId=v.Id, Latitude=req.Request.Latitude, Longitude=req.Request.Longitude, SpeedKmh=req.Request.SpeedKmh, Address=req.Request.Address, Timestamp=DateTime.UtcNow });
        return ApiResponse<string>.Success("GPS location updated.");
    }
}

public static class VehicleMapper
{
    public static VehicleDto MapToDto(Vehicle v) => new()
    {
        Id=v.Id, RegistrationNumber=v.RegistrationNumber, Type=v.Type.ToString(),
        Make=v.Make, Model=v.Model, Year=v.Year, CapacityKg=v.CapacityKg,
        CapacityM3=v.CapacityM3, FuelType=v.FuelType.ToString(), GpsDeviceId=v.GpsDeviceId,
        Status=v.Status.ToString(), GpsConfigured=v.GpsConfigured,
        NextServiceDate=v.NextServiceDate, InsuranceNumber=v.InsuranceNumber,
        InsuranceExpiry=v.InsuranceExpiry, CurrentMileage=v.CurrentMileage,
        AssignedDriverName=v.AssignedDriverName, LastLatitude=v.LastLatitude,
        LastLongitude=v.LastLongitude, LastLocationUpdate=v.LastLocationUpdate,
        CurrentSpeedKmh=v.CurrentSpeedKmh, CreatedAt=v.CreatedAt
    };
}
