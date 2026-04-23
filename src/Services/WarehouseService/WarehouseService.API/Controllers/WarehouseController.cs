using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shared.Common.Wrappers;
using System.Security.Claims;
using WarehouseService.Application.Commands;
using WarehouseService.Application.DTOs;
using WarehouseService.Application.Queries;
using WarehouseService.Domain.Enums;

namespace WarehouseService.API.Controllers;

[ApiController][Route("api/v1/warehouse")][Authorize]
public class WarehouseController : ControllerBase
{
    private readonly IMediator _mediator;
    public WarehouseController(IMediator mediator) => _mediator = mediator;

    /// <summary>[WAREHOUSE] Current inventory — all cargo currently in warehouse with bin location and tracking number.</summary>
    [HttpGet("inventory")][Authorize(Roles="SuperAdmin,OperationsManager,WarehouseManager,Dispatcher")]
    public async Task<IActionResult> GetInventory() { return Ok(await _mediator.Send(new GetCurrentInventoryQuery())); }

    /// <summary>[WAREHOUSE] Get all bins. Status: 0=Available 1=Occupied 2=Reserved 3=Damaged</summary>
    [HttpGet("bins")][Authorize(Roles="SuperAdmin,OperationsManager,WarehouseManager")]
    public async Task<IActionResult> GetAllBins([FromQuery]int page=1,[FromQuery]int pageSize=20,[FromQuery]BinStatus? status=null) { return Ok(await _mediator.Send(new GetAllBinsQuery(page,pageSize,status))); }

    /// <summary>[WAREHOUSE] Get available bins for cargo placement.</summary>
    [HttpGet("bins/available")][Authorize(Roles="SuperAdmin,OperationsManager,WarehouseManager")]
    public async Task<IActionResult> GetAvailableBins() { return Ok(await _mediator.Send(new GetAvailableBinsQuery())); }

    /// <summary>[WAREHOUSE MANAGER] Create new bin/slot.</summary>
    [HttpPost("bins")][Authorize(Roles="SuperAdmin,OperationsManager,WarehouseManager")]
    public async Task<IActionResult> CreateBin([FromBody]CreateBinRequest request) { var r=await _mediator.Send(new CreateBinCommand(request)); return r.Succeeded?Ok(r):BadRequest(r); }

    /// <summary>[WAREHOUSE] Receive cargo. Validates tracking number exists in ShipmentService. Condition: 0=Good 1=Damaged 2=PartiallyDamaged 3=Missing</summary>
    [HttpPost("receive")][Authorize(Roles="SuperAdmin,OperationsManager,WarehouseManager")]
    public async Task<IActionResult> ReceiveCargo([FromBody]ReceiveCargoRequest request)
    { var name=User.FindFirst("fullName")?.Value??User.FindFirst(ClaimTypes.Email)?.Value??"Warehouse Staff"; var r=await _mediator.Send(new ReceiveCargoCommand(request,name)); return r.Succeeded?Ok(r):BadRequest(r); }

    /// <summary>[WAREHOUSE] Release cargo from warehouse for delivery.</summary>
    [HttpPost("release")][Authorize(Roles="SuperAdmin,OperationsManager,WarehouseManager,Dispatcher")]
    public async Task<IActionResult> ReleaseCargo([FromBody]ReleaseCargoRequest request)
    { var name=User.FindFirst("fullName")?.Value??User.FindFirst(ClaimTypes.Email)?.Value??"Staff"; var r=await _mediator.Send(new ReleaseCargoCommand(request,name)); return r.Succeeded?Ok(r):BadRequest(r); }

    /// <summary>Get warehouse receipt by tracking number.</summary>
    [HttpGet("receipt/{trackingNumber}")][Authorize(Roles="SuperAdmin,OperationsManager,WarehouseManager,Dispatcher,SupportAgent")]
    public async Task<IActionResult> GetReceipt(string trackingNumber) { var r=await _mediator.Send(new GetReceiptByTrackingQuery(trackingNumber)); return r.Succeeded?Ok(r):NotFound(r); }

    /// <summary>[STAFF] All warehouse receipts.</summary>
    [HttpGet("receipts")][Authorize(Roles="SuperAdmin,OperationsManager,WarehouseManager")]
    public async Task<IActionResult> GetAllReceipts([FromQuery]int page=1,[FromQuery]int pageSize=20) { return Ok(await _mediator.Send(new GetAllReceiptsQuery(page,pageSize))); }
}
