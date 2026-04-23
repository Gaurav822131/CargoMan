using MassTransit;
using MediatR;
using Shared.Common.Wrappers;
using Shared.Contracts.Events;
using ShipmentService.Application.Commands;
using ShipmentService.Application.DTOs;
using ShipmentService.Domain.Entities;
using ShipmentService.Domain.Enums;
using ShipmentService.Domain.Interfaces;

namespace ShipmentService.Application.Commands;

// ═══════════════════════════════════════════════════════════════
// REAL-LIFE WORKFLOW:
// Pending → Booked → PickedUp → InTransit → AtWarehouse → OutForDelivery → Delivered
//                                          ↗ (direct without warehouse)
// OutForDelivery → FailedDelivery → OutForDelivery (retry)
// Delivered → FINAL (no state can go back, resources auto-freed)
// ═══════════════════════════════════════════════════════════════
public class CreateShipmentHandler : IRequestHandler<CreateShipmentCommand, ApiResponse<ShipmentDto>>
{
    private readonly IShipmentRepository _repo; private readonly IPublishEndpoint _bus;
    public CreateShipmentHandler(IShipmentRepository repo, IPublishEndpoint bus){_repo=repo;_bus=bus;}
    public async Task<ApiResponse<ShipmentDto>> Handle(CreateShipmentCommand req, CancellationToken ct)
    {
        var tn=await _repo.GenerateTrackingNumberAsync();
        var freight=CalcFreight(req.Request); var tax=Math.Round(freight*0.18m,2);
        var s=new Shipment{TrackingNumber=tn,CustomerId=req.CustomerId,CustomerEmail=req.CustomerEmail,SenderName=req.Request.SenderName,SenderPhone=req.Request.SenderPhone,SenderAddress=req.Request.SenderAddress,SenderCity=req.Request.SenderCity,SenderState=req.Request.SenderState,SenderCountry=req.Request.SenderCountry,SenderPostalCode=req.Request.SenderPostalCode,RecipientName=req.Request.RecipientName,RecipientPhone=req.Request.RecipientPhone,RecipientAddress=req.Request.RecipientAddress,RecipientCity=req.Request.RecipientCity,RecipientState=req.Request.RecipientState,RecipientCountry=req.Request.RecipientCountry,RecipientPostalCode=req.Request.RecipientPostalCode,CargoDescription=req.Request.CargoDescription,WeightKg=req.Request.WeightKg,VolumeM3=req.Request.VolumeM3,Quantity=req.Request.Quantity,CargoType=req.Request.CargoType,DeclaredValue=req.Request.DeclaredValue,ServiceType=req.Request.ServiceType,PaymentMode=req.Request.PaymentMode,FreightAmount=freight,TaxAmount=tax,TotalAmount=freight+tax,Status=ShipmentStatus.Pending,EstimatedDelivery=CalcETA(req.Request.ServiceType)};
        await _repo.AddAsync(s);
        await _repo.AddTrackingAsync(new ShipmentTracking{ShipmentId=s.Id,Status=ShipmentStatus.Pending,Location=req.Request.SenderCity,Remarks="Shipment booked. Awaiting pickup.",UpdatedByName=req.CustomerEmail,Timestamp=DateTime.UtcNow});
        await _bus.Publish(new ShipmentStatusChangedEvent{ShipmentId=s.Id,TrackingNumber=tn,CustomerEmail=req.CustomerEmail,CustomerName=req.CustomerEmail,OldStatus="New",NewStatus="Pending",Location=req.Request.SenderCity,EstimatedDelivery=s.EstimatedDelivery},ct);
        return ApiResponse<ShipmentDto>.Success(ShipmentMapper.MapToDto(s),$"Shipment created! Tracking: {tn}");
    }
    static decimal CalcFreight(CreateShipmentRequest r){decimal b=r.ServiceType switch{ServiceType.Economy=>50m,ServiceType.Standard=>100m,ServiceType.Express=>200m,ServiceType.SameDay=>350m,ServiceType.International=>500m,_=>100m};decimal w=r.WeightKg*10m;decimal s=r.CargoType switch{CargoType.Fragile=>200m,CargoType.Hazardous=>500m,CargoType.Perishable=>300m,CargoType.Valuable=>400m,CargoType.Oversized=>600m,_=>0m};return b+w+s;}
    static DateTime CalcETA(ServiceType t)=>t switch{ServiceType.SameDay=>DateTime.UtcNow.AddHours(8),ServiceType.Express=>DateTime.UtcNow.AddDays(1),ServiceType.Standard=>DateTime.UtcNow.AddDays(3),ServiceType.Economy=>DateTime.UtcNow.AddDays(7),ServiceType.International=>DateTime.UtcNow.AddDays(14),_=>DateTime.UtcNow.AddDays(3)};
}

public class AssignShipmentHandler : IRequestHandler<AssignShipmentCommand, ApiResponse<ShipmentDto>>
{
    private readonly IShipmentRepository _repo; private readonly IPublishEndpoint _bus;
    public AssignShipmentHandler(IShipmentRepository repo, IPublishEndpoint bus){_repo=repo;_bus=bus;}
    public async Task<ApiResponse<ShipmentDto>> Handle(AssignShipmentCommand req, CancellationToken ct)
    {
        var s=await _repo.GetByIdAsync(req.ShipmentId);
        if(s is null) return ApiResponse<ShipmentDto>.Failure("Shipment not found.");
        if(s.Status!=ShipmentStatus.Pending) return ApiResponse<ShipmentDto>.Failure($"Can only assign Pending shipments. Current: {s.Status}");
        // SAME-LOCATION RULE: Driver can carry multiple shipments only from same city OR same state
        var driverActive=(await _repo.GetActiveShipmentsByDriverAsync(req.Request.DriverId)).ToList();
        if(driverActive.Any())
        {
            var existingCities=driverActive.Select(x=>x.SenderCity.ToLower()).Distinct().ToList();
            var existingStates=driverActive.Select(x=>x.SenderState.ToLower()).Distinct().ToList();
            bool sameCity=existingCities.Contains(s.SenderCity.ToLower());
            bool sameState=existingStates.Contains(s.SenderState.ToLower());
            if(!sameCity&&!sameState)
            {
                var existing=string.Join(", ",existingCities.Select(c=>c.ToUpper()));
                return ApiResponse<ShipmentDto>.Failure($"Driver '{req.Request.DriverName}' is on route from [{existing}]. New pickup from {s.SenderCity},{s.SenderState} is a different location. Use a free driver or one already assigned to {s.SenderCity}.");
            }
        }
        s.AssignedDriverId=req.Request.DriverId; s.AssignedDriverName=req.Request.DriverName;
        s.AssignedVehicleId=req.Request.VehicleId; s.VehicleNumber=req.Request.VehicleNumber; s.Status=ShipmentStatus.Booked;
        await _repo.UpdateAsync(s);
        await _repo.AddTrackingAsync(new ShipmentTracking{ShipmentId=s.Id,Status=ShipmentStatus.Booked,Location=s.SenderCity,Remarks=$"Assigned to {req.Request.DriverName} | Vehicle: {req.Request.VehicleNumber} | Batch {driverActive.Count+1} from {s.SenderCity}",UpdatedByName=req.AssignedByName,Timestamp=DateTime.UtcNow});
        await _bus.Publish(new ShipmentStatusChangedEvent{ShipmentId=s.Id,TrackingNumber=s.TrackingNumber,CustomerEmail=s.CustomerEmail,CustomerName=s.CustomerEmail,OldStatus="Pending",NewStatus="Booked",Location=s.SenderCity,UpdatedByName=req.AssignedByName},ct);
        return ApiResponse<ShipmentDto>.Success(ShipmentMapper.MapToDto(s),$"Assigned to {req.Request.DriverName}. Batch: {driverActive.Count+1} shipment(s) from {s.SenderCity}.");
}
}

public class UpdateShipmentStatusHandler : IRequestHandler<UpdateShipmentStatusCommand, ApiResponse<ShipmentDto>>
{
    private readonly IShipmentRepository _repo; private readonly IPublishEndpoint _bus;
    public UpdateShipmentStatusHandler(IShipmentRepository repo,IPublishEndpoint bus){_repo=repo;_bus=bus;}
    public async Task<ApiResponse<ShipmentDto>> Handle(UpdateShipmentStatusCommand req,CancellationToken ct)
    {
        var s=await _repo.GetByIdAsync(req.ShipmentId);
        if(s is null) return ApiResponse<ShipmentDto>.Failure("Shipment not found.");
        // HARD RULE: Delivered is FINAL — no state change allowed ever
        if(s.Status==ShipmentStatus.Delivered) return ApiResponse<ShipmentDto>.Failure("Shipment is delivered. No further status changes allowed.");
        if(s.Status==ShipmentStatus.Cancelled) return ApiResponse<ShipmentDto>.Failure("Shipment is cancelled.");
        // REAL-LIFE WORKFLOW TRANSITIONS
        var valid=new Dictionary<ShipmentStatus,List<ShipmentStatus>>{
            {ShipmentStatus.Pending,      new(){ShipmentStatus.Booked,ShipmentStatus.Cancelled}},
            {ShipmentStatus.Booked,       new(){ShipmentStatus.PickedUp,ShipmentStatus.Cancelled}},
            {ShipmentStatus.PickedUp,     new(){ShipmentStatus.InTransit,ShipmentStatus.AtWarehouse}},
            {ShipmentStatus.InTransit,    new(){ShipmentStatus.AtWarehouse,ShipmentStatus.OutForDelivery}},
            {ShipmentStatus.AtWarehouse,  new(){ShipmentStatus.OutForDelivery}},
            {ShipmentStatus.OutForDelivery,new(){ShipmentStatus.Delivered,ShipmentStatus.FailedDelivery}},
            {ShipmentStatus.FailedDelivery,new(){ShipmentStatus.OutForDelivery,ShipmentStatus.Returned}}};
        if(valid.TryGetValue(s.Status,out var allowed)&&!allowed.Contains(req.Request.Status))
            return ApiResponse<ShipmentDto>.Failure($"Cannot go from {s.Status} → {req.Request.Status}. Allowed: {string.Join(", ",allowed)}");
        if(req.Request.Status==ShipmentStatus.FailedDelivery&&string.IsNullOrEmpty(req.Request.FailureReason)) return ApiResponse<ShipmentDto>.Failure("Failure reason is required for FailedDelivery.");
        var old=s.Status.ToString();
        s.Status=req.Request.Status;
        if(req.Request.Status==ShipmentStatus.Delivered)
        {
            s.ActualDelivery=DateTime.UtcNow;
            // FREE ALL RESOURCES on delivery
            s.AssignedDriverId=null; s.AssignedDriverName=null;
            s.AssignedVehicleId=null; s.VehicleNumber=null;
        }
        if(!string.IsNullOrEmpty(req.Request.FailureReason)) s.FailureReason=req.Request.FailureReason;
        await _repo.UpdateAsync(s);
        await _repo.AddTrackingAsync(new ShipmentTracking{ShipmentId=s.Id,Status=req.Request.Status,Location=req.Request.Location,Remarks=req.Request.Remarks,UpdatedByName=req.UpdatedByName,Latitude=req.Request.Latitude,Longitude=req.Request.Longitude,Timestamp=DateTime.UtcNow});
        await _bus.Publish(new ShipmentStatusChangedEvent{ShipmentId=s.Id,TrackingNumber=s.TrackingNumber,CustomerEmail=s.CustomerEmail,CustomerName=s.CustomerEmail,OldStatus=old,NewStatus=req.Request.Status.ToString(),Location=req.Request.Location,UpdatedByName=req.UpdatedByName,EstimatedDelivery=s.EstimatedDelivery},ct);
        if(req.Request.Status==ShipmentStatus.Delivered)
            await _bus.Publish(new ShipmentDeliveredEvent{ShipmentId=s.Id,TrackingNumber=s.TrackingNumber,CustomerId=s.CustomerId,CustomerEmail=s.CustomerEmail,CustomerName=s.CustomerEmail,FreightAmount=s.FreightAmount,TaxAmount=s.TaxAmount,TotalAmount=s.TotalAmount},ct);
        return ApiResponse<ShipmentDto>.Success(ShipmentMapper.MapToDto(s),$"Status updated to {req.Request.Status}.");
    }
}

public class CancelShipmentHandler : IRequestHandler<CancelShipmentCommand, ApiResponse<string>>
{ private readonly IShipmentRepository _repo; public CancelShipmentHandler(IShipmentRepository repo)=>_repo=repo; public async Task<ApiResponse<string>> Handle(CancelShipmentCommand req,CancellationToken ct){var s=await _repo.GetByIdAsync(req.ShipmentId);if(s is null)return ApiResponse<string>.Failure("Not found.");if(s.Status==ShipmentStatus.Delivered)return ApiResponse<string>.Failure("Delivered shipments cannot be cancelled.");if(s.Status==ShipmentStatus.Cancelled)return ApiResponse<string>.Failure("Already cancelled.");if((s.Status==ShipmentStatus.InTransit||s.Status==ShipmentStatus.OutForDelivery)&&!req.IsStaff)return ApiResponse<string>.Failure("In-transit cancellation requires Operations Manager.");s.Status=ShipmentStatus.Cancelled;s.CancellationReason=req.Reason;s.AssignedDriverId=null;s.AssignedDriverName=null;s.AssignedVehicleId=null;s.VehicleNumber=null;await _repo.UpdateAsync(s);await _repo.AddTrackingAsync(new ShipmentTracking{ShipmentId=s.Id,Status=ShipmentStatus.Cancelled,Remarks="Cancelled: "+req.Reason,UpdatedByName=req.RequestedById.ToString(),Timestamp=DateTime.UtcNow});return ApiResponse<string>.Success("Shipment "+s.TrackingNumber+" cancelled. Resources freed.");} }

public static class ShipmentMapper
{public static ShipmentDto MapToDto(Shipment s)=>new(){Id=s.Id,TrackingNumber=s.TrackingNumber,CustomerEmail=s.CustomerEmail,SenderName=s.SenderName,SenderCity=s.SenderCity,SenderCountry=s.SenderCountry,RecipientName=s.RecipientName,RecipientCity=s.RecipientCity,RecipientCountry=s.RecipientCountry,CargoDescription=s.CargoDescription,WeightKg=s.WeightKg,Quantity=s.Quantity,CargoType=s.CargoType.ToString(),ServiceType=s.ServiceType.ToString(),PaymentMode=s.PaymentMode.ToString(),FreightAmount=s.FreightAmount,TotalAmount=s.TotalAmount,Status=s.Status.ToString(),EstimatedDelivery=s.EstimatedDelivery,ActualDelivery=s.ActualDelivery,AssignedDriverName=s.AssignedDriverName,VehicleNumber=s.VehicleNumber,CreatedAt=s.CreatedAt,TrackingHistory=s.TrackingHistory.OrderByDescending(t=>t.Timestamp).Select(t=>new TrackingEventDto{Status=t.Status.ToString(),Location=t.Location,Remarks=t.Remarks,UpdatedByName=t.UpdatedByName,Timestamp=t.Timestamp}).ToList()};}
