using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shared.Common.Wrappers;
using ShipmentService.Application.Commands;
using ShipmentService.Application.DTOs;
using ShipmentService.Application.Queries;
using ShipmentService.Domain.Enums;
using System.Security.Claims;

namespace ShipmentService.API.Controllers;

[ApiController][Route("api/v1/shipments")][Authorize]
public class ShipmentController : ControllerBase
{
    private readonly IMediator _mediator;
    public ShipmentController(IMediator mediator) => _mediator = mediator;

    /// <summary>[PUBLIC] Track any shipment by tracking number. No login required.</summary>
    [HttpGet("track/{trackingNumber}")][AllowAnonymous]
    public async Task<IActionResult> Track(string trackingNumber)
    { var r=await _mediator.Send(new TrackShipmentQuery(trackingNumber)); return r.Succeeded?Ok(r):NotFound(r); }

    /// <summary>[STAFF] Get all shipments. Filter by status: 0=Pending 1=Booked 2=PickedUp 3=InTransit 4=AtWarehouse 5=OutForDelivery 6=Delivered 7=FailedDelivery 8=Cancelled 9=Returned</summary>
    [HttpGet][Authorize(Roles="SuperAdmin,OperationsManager,Dispatcher,WarehouseManager,FinanceOfficer,SupportAgent")]
    public async Task<IActionResult> GetAll([FromQuery]int page=1,[FromQuery]int pageSize=10,[FromQuery]string? search=null,[FromQuery]ShipmentStatus? status=null)
    { return Ok(await _mediator.Send(new GetAllShipmentsQuery(page,pageSize,search,status))); }

    /// <summary>[CUSTOMER] View your own shipments with full tracking history.</summary>
    [HttpGet("my-shipments")][Authorize(Roles="Customer")]
    public async Task<IActionResult> GetMyShipments([FromQuery]int page=1,[FromQuery]int pageSize=10)
    { var uid=Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value); return Ok(await _mediator.Send(new GetMyShipmentsQuery(uid,page,pageSize))); }

    /// <summary>[DRIVER] View shipments assigned to me.</summary>
    [HttpGet("my-deliveries")][Authorize(Roles="Driver")]
    public async Task<IActionResult> GetMyDeliveries([FromQuery]int page=1,[FromQuery]int pageSize=10)
    { var uid=Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value); return Ok(await _mediator.Send(new GetDriverShipmentsQuery(uid,page,pageSize))); }

    /// <summary>Get shipment by ID. Customers can only see their own.</summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var role=User.FindFirst(ClaimTypes.Role)?.Value??string.Empty;
        var r=await _mediator.Send(new GetShipmentByIdQuery(id));
        if(!r.Succeeded) return NotFound(r);
        if(role=="Customer"&&r.Data!.CustomerEmail!=User.FindFirst(ClaimTypes.Email)?.Value)
            return StatusCode(403,ApiResponse<ShipmentDto>.Failure("You can only view your own shipments."));
        return Ok(r);
    }

    /// <summary>[CUSTOMER+STAFF] Create shipment. CargoType: 0=Standard 1=Fragile 2=Perishable 3=Hazardous 4=Valuable 5=Oversized. ServiceType: 0=Standard 1=Express 2=SameDay 3=International 4=Economy. PaymentMode: 0=Prepaid 1=CashOnDelivery 2=ThirdParty</summary>
    [HttpPost][Authorize(Roles="Customer,SuperAdmin,OperationsManager,Dispatcher,SupportAgent")]
    public async Task<IActionResult> Create([FromBody]CreateShipmentRequest request)
    {
        var uid=Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var email=User.FindFirst(ClaimTypes.Email)?.Value??string.Empty;
        var r=await _mediator.Send(new CreateShipmentCommand(request,uid,email));
        return r.Succeeded?Ok(r):BadRequest(r);
    }

    /// <summary>[DISPATCHER+STAFF] Assign shipment to driver and vehicle. Status auto-changes to Booked.</summary>
    [HttpPatch("{id}/assign")][Authorize(Roles="Dispatcher,SuperAdmin,OperationsManager")]
    public async Task<IActionResult> Assign(Guid id,[FromBody]AssignShipmentRequest request)
    {
        var name=User.FindFirst("fullName")?.Value??User.FindFirst(ClaimTypes.Email)?.Value??"Dispatcher";
        var r=await _mediator.Send(new AssignShipmentCommand(id,request,name));
        return r.Succeeded?Ok(r):BadRequest(r);
    }

    /// <summary>[DRIVER+STAFF] Update status. 0=Pending 1=Booked 2=PickedUp 3=InTransit 4=AtWarehouse 5=OutForDelivery 6=Delivered 7=FailedDelivery(needs failureReason) 8=Cancelled 9=Returned</summary>
    [HttpPatch("{id}/status")][Authorize(Roles="Driver,SuperAdmin,OperationsManager,Dispatcher,WarehouseManager")]
    public async Task<IActionResult> UpdateStatus(Guid id,[FromBody]UpdateShipmentStatusRequest request)
    {
        var name=User.FindFirst("fullName")?.Value??User.FindFirst(ClaimTypes.Email)?.Value??"System";
        var r=await _mediator.Send(new UpdateShipmentStatusCommand(id,request,name));
        return r.Succeeded?Ok(r):BadRequest(r);
    }

    /// <summary>[ALL] Cancel shipment. Customers can only cancel own. InTransit cancellation requires staff.</summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> Cancel(Guid id,[FromBody]CancelShipmentRequest request)
    {
        var role=User.FindFirst(ClaimTypes.Role)?.Value??string.Empty;
        var uid=Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var shipment=await _mediator.Send(new GetShipmentByIdQuery(id));
        if(!shipment.Succeeded) return NotFound(shipment);
        if(role=="Customer"&&shipment.Data!.CustomerEmail!=User.FindFirst(ClaimTypes.Email)?.Value)
            return StatusCode(403,ApiResponse<string>.Failure("You can only cancel your own shipments."));
        var isStaff = role is "SuperAdmin" or "OperationsManager" or "Dispatcher";
        var r=await _mediator.Send(new CancelShipmentCommand(id,request.Reason,uid,isStaff));
        return r.Succeeded?Ok(r):BadRequest(r);
    }

    // ═══════════════════════════════════════════════════
    // DRIVER AVAILABILITY ENDPOINTS
    // RBAC: Dispatcher, OperationsManager, SuperAdmin only
    // ═══════════════════════════════════════════════════

    /// <summary>
    /// [DISPATCHER] Get all available drivers with their current shipment load.
    /// Shows: free drivers, drivers on route, their active cities.
    /// Rule: A driver can take multiple shipments ONLY from same city OR same state.
    /// Optional filter: filterCity=Ludhiana will return only drivers compatible with Ludhiana pickups.
    /// </summary>
    [HttpGet("available-drivers")][Authorize(Roles="Dispatcher,OperationsManager,SuperAdmin")]
    public async Task<IActionResult> GetAvailableDrivers([FromQuery] string? filterCity = null, [FromQuery] string? filterState = null)
    {
        var r = await _mediator.Send(new GetAvailableDriversQuery(filterCity, filterState));
        return Ok(r);
    }

    /// <summary>
    /// [DISPATCHER] Check if a specific driver is compatible with a new shipment pickup location.
    /// Returns: IsCompatible=true/false + reason explaining the same-location rule.
    /// </summary>
    [HttpGet("check-driver/{driverId}")][Authorize(Roles="Dispatcher,OperationsManager,SuperAdmin")]
    public async Task<IActionResult> CheckDriverCompatibility(Guid driverId, [FromQuery] string pickupCity, [FromQuery] string pickupState)
    {
        if (string.IsNullOrEmpty(pickupCity) || string.IsNullOrEmpty(pickupState))
            return BadRequest(new { succeeded = false, message = "pickupCity and pickupState are required query parameters." });
        var r = await _mediator.Send(new CheckDriverCompatibilityQuery(driverId, pickupCity, pickupState));
        return Ok(r);
    }

    /// <summary>
    /// [DISPATCHER] Get all pending unassigned shipments from a specific city — to batch-assign to one driver.
    /// </summary>
    [HttpGet("pending-by-city")][Authorize(Roles="Dispatcher,OperationsManager,SuperAdmin")]
    public async Task<IActionResult> GetPendingByCity([FromQuery] string city)
    {
        if (string.IsNullOrEmpty(city)) return BadRequest(new { message = "city is required." });
        var r = await _mediator.Send(new GetAllShipmentsQuery(1, 100, city, ShipmentStatus.Pending));
        return Ok(r);
    }
}
