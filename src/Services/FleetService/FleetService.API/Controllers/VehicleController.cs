using FleetService.Application.Commands;
using FleetService.Application.DTOs;
using FleetService.Application.Queries;
using FleetService.Domain.Enums;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shared.Common.Wrappers;

namespace FleetService.API.Controllers;

[ApiController][Route("api/v1/vehicles")][Authorize]
public class VehicleController : ControllerBase
{
    private readonly IMediator _mediator;
    public VehicleController(IMediator mediator) => _mediator = mediator;

    /// <summary>[STAFF] Get all vehicles. Filter by status: 0=Available 1=InUse 2=UnderMaintenance 3=OutOfService. Filter by type: 0=Truck 1=Van 2=Motorcycle 3=Container 4=Pickup</summary>
    [HttpGet][Authorize(Roles="SuperAdmin,OperationsManager,Dispatcher,WarehouseManager")]
    public async Task<IActionResult> GetAll([FromQuery]int page=1,[FromQuery]int pageSize=10,[FromQuery]VehicleStatus? status=null,[FromQuery]VehicleType? type=null)
    { return Ok(await _mediator.Send(new GetAllVehiclesQuery(page,pageSize,status,type))); }

    /// <summary>[DISPATCHER] Get only available vehicles for assignment.</summary>
    [HttpGet("available")][Authorize(Roles="SuperAdmin,OperationsManager,Dispatcher")]
    public async Task<IActionResult> GetAvailable()
    { return Ok(await _mediator.Send(new GetAvailableVehiclesQuery())); }

    /// <summary>[STAFF] Live map — GPS locations of all active vehicles. Auto-refresh every 30 seconds on frontend. Shows SignalLost=true if no update in 5 mins. Shows IsStationary=true if parked for 30+ mins during active assignment.</summary>
    [HttpGet("live-locations")][Authorize(Roles="SuperAdmin,OperationsManager,Dispatcher")]
    public async Task<IActionResult> GetLiveLocations()
    { return Ok(await _mediator.Send(new GetLiveLocationsQuery())); }

    /// <summary>Get vehicle by ID with last 10 GPS location history.</summary>
    [HttpGet("{id}")][Authorize(Roles="SuperAdmin,OperationsManager,Dispatcher,WarehouseManager")]
    public async Task<IActionResult> GetById(Guid id)
    { var r=await _mediator.Send(new GetVehicleByIdQuery(id)); return r.Succeeded?Ok(r):NotFound(r); }

    /// <summary>[OPS MANAGER] Register new vehicle to fleet. VehicleType: 0=Truck 1=Van 2=Motorcycle 3=Container 4=Pickup. FuelType: 0=Petrol 1=Diesel 2=Electric 3=CNG 4=Hybrid</summary>
    [HttpPost][Authorize(Roles="SuperAdmin,OperationsManager")]
    public async Task<IActionResult> Register([FromBody]RegisterVehicleRequest request)
    { var r=await _mediator.Send(new RegisterVehicleCommand(request)); return r.Succeeded?Ok(r):BadRequest(r); }

    /// <summary>[OPS MANAGER] Update vehicle details or status. Status: 0=Available 1=InUse 2=UnderMaintenance 3=OutOfService</summary>
    [HttpPut("{id}")][Authorize(Roles="SuperAdmin,OperationsManager")]
    public async Task<IActionResult> Update(Guid id,[FromBody]UpdateVehicleRequest request)
    { var r=await _mediator.Send(new UpdateVehicleCommand(id,request)); return r.Succeeded?Ok(r):BadRequest(r); }

    /// <summary>[SUPERADMIN] Remove vehicle from fleet. Cannot remove a vehicle currently in use.</summary>
    [HttpDelete("{id}")][Authorize(Roles="SuperAdmin")]
    public async Task<IActionResult> Delete(Guid id)
    { var r=await _mediator.Send(new DeleteVehicleCommand(id)); return r.Succeeded?Ok(r):BadRequest(r); }

    /// <summary>[DRIVER+SYSTEM] Update GPS location. Called by GPS device or driver app every 30 seconds.</summary>
    [HttpPost("gps-update")][Authorize(Roles="Driver,SuperAdmin,OperationsManager")]
    public async Task<IActionResult> UpdateGps([FromBody]UpdateGpsLocationRequest request)
    { var r=await _mediator.Send(new UpdateGpsLocationCommand(request)); return r.Succeeded?Ok(r):BadRequest(r); }
}
