using System.Security.Cryptography;
using System.Text;
using BillingService.Application.Commands;
using BillingService.Application.DTOs;
using BillingService.Domain.Entities;
using BillingService.Domain.Enums;
using BillingService.Domain.Interfaces;
using MassTransit;
using MediatR;
using Microsoft.Extensions.Configuration;
using Shared.Common.Wrappers;
using Shared.Contracts.Events;

namespace BillingService.Application.Commands;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GENERATE INVOICE — Biller enters ONLY tracking no.
// All customer/shipment info auto-fetched from ShipmentDB
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
public class GenerateInvoiceHandler : IRequestHandler<GenerateInvoiceCommand, ApiResponse<InvoiceDto>>
{
    private readonly IBillingRepository _repo;
    private readonly IPublishEndpoint _bus;
    public GenerateInvoiceHandler(IBillingRepository repo, IPublishEndpoint bus) { _repo=repo; _bus=bus; }
    public async Task<ApiResponse<InvoiceDto>> Handle(GenerateInvoiceCommand req, CancellationToken ct)
    {
        var existing=await _repo.GetInvoiceByTrackingAsync(req.Request.TrackingNumber);
        if(existing is not null && existing.Status!=InvoiceStatus.Cancelled)
            return ApiResponse<InvoiceDto>.Failure("Invoice already exists for this shipment.");
        // AUTO-FETCH shipment info from ShipmentDB
        var shipment=await _repo.GetShipmentInfoAsync(req.Request.TrackingNumber);
        if(shipment is null)
            return ApiResponse<InvoiceDto>.Failure($"No shipment found with tracking number {req.Request.TrackingNumber}.");
        // Map cargo type and service type from shipment
        var cargoType=(CargoTypeForBilling)shipment.CargoType;
        var serviceType=(ServiceTypeForBilling)shipment.ServiceType;
        // AUTO-CALCULATE all amounts
        var calc=BillingCalculator.Calculate(cargoType,shipment.WeightKg,serviceType,false);
        var invoiceNo=await _repo.GenerateInvoiceNumberAsync();
        var invoice=new Invoice
        {
            InvoiceNumber=invoiceNo,
            TrackingNumber=req.Request.TrackingNumber,
            CustomerId=shipment.CustomerId,
            CustomerEmail=shipment.CustomerEmail,
            CustomerName=shipment.CustomerEmail, // fetched from shipment
            CargoType=cargoType.ToString(),
            ServiceType=serviceType.ToString(),
            WeightKg=shipment.WeightKg,
            BaseFreight=calc.BaseFreight,
            FuelSurcharge=calc.FuelSurcharge,
            CargoSurcharge=calc.CargoSurcharge,
            InsuranceAmount=calc.InsuranceAmount,
            HandlingFee=calc.HandlingFee,
            TaxAmount=calc.TaxAmount,
            TotalAmount=calc.TotalAmount,
            Status=InvoiceStatus.Sent,
            InvoiceDate=DateTime.UtcNow,
            DueDate=DateTime.UtcNow.AddDays(req.Request.PaymentTermsDays),
            Notes=req.Request.Notes
        };
        await _repo.AddInvoiceAsync(invoice);
        await _bus.Publish(new InvoiceGeneratedEvent{InvoiceNumber=invoiceNo,TrackingNumber=req.Request.TrackingNumber,CustomerEmail=shipment.CustomerEmail,CustomerName=shipment.CustomerEmail,TotalAmount=calc.TotalAmount,DueDate=invoice.DueDate},ct);
        return ApiResponse<InvoiceDto>.Success(BillingMapper.MapToDto(invoice),$"Invoice {invoiceNo} generated. Total: ₹{calc.TotalAmount:F2}. Formula: {calc.Formula}");
    }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// RAZORPAY: Step 1 — Customer enters tracking number
// Returns Razorpay order with amount auto-fetched
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
public class GetInvoiceForPaymentHandler : IRequestHandler<GetInvoiceForPaymentCommand, ApiResponse<RazorpayOrderResponse>>
{
    private readonly IBillingRepository _repo;
    private readonly IConfiguration _config;
    public GetInvoiceForPaymentHandler(IBillingRepository repo, IConfiguration config) { _repo=repo; _config=config; }
    public async Task<ApiResponse<RazorpayOrderResponse>> Handle(GetInvoiceForPaymentCommand req, CancellationToken ct)
    {
        var invoice=await _repo.GetInvoiceByTrackingAsync(req.TrackingNumber);
        if(invoice is null) return ApiResponse<RazorpayOrderResponse>.Failure($"No invoice found for {req.TrackingNumber}.");
        if(invoice.Status==InvoiceStatus.Paid) return ApiResponse<RazorpayOrderResponse>.Failure("This invoice is already paid.");
        if(invoice.Status==InvoiceStatus.Cancelled) return ApiResponse<RazorpayOrderResponse>.Failure("Invoice is cancelled.");
        // Create Razorpay-compatible order response
        var razorpayOrderId=$"order_{Guid.NewGuid():N}";
        var response=new RazorpayOrderResponse
        {
            RazorpayOrderId=razorpayOrderId,
            InvoiceNumber=invoice.InvoiceNumber,
            TrackingNumber=invoice.TrackingNumber,
            CustomerName=invoice.CustomerName,
            CustomerEmail=invoice.CustomerEmail,
            Amount=invoice.BalanceAmount, // AUTO-FETCHED — no manual entry
            Currency="INR",
            RazorpayKeyId=_config["Razorpay:KeyId"]??string.Empty,
            Description=$"CargoCMS Invoice {invoice.InvoiceNumber} for shipment {invoice.TrackingNumber}"
        };
        return ApiResponse<RazorpayOrderResponse>.Success(response,$"Invoice fetched. Balance due: ₹{invoice.BalanceAmount:F2}. Choose payment method.");
    }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// RAZORPAY: Step 2 — Verify signature + record payment
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
public class VerifyRazorpayPaymentHandler : IRequestHandler<VerifyRazorpayPaymentCommand, ApiResponse<InvoiceDto>>
{
    private readonly IBillingRepository _repo;
    private readonly IConfiguration _config;
    private readonly IPublishEndpoint _bus;
    public VerifyRazorpayPaymentHandler(IBillingRepository repo, IConfiguration config, IPublishEndpoint bus) { _repo=repo; _config=config; _bus=bus; }
    public async Task<ApiResponse<InvoiceDto>> Handle(VerifyRazorpayPaymentCommand req, CancellationToken ct)
    {
        // Verify Razorpay signature HMAC-SHA256
        var secret=_config["Razorpay:KeySecret"]??string.Empty;
        var payload=$"{req.Request.RazorpayOrderId}|{req.Request.RazorpayPaymentId}";
        var expectedSig=ComputeHmacSha256(payload,secret);
        if(expectedSig!=req.Request.RazorpaySignature)
            return ApiResponse<InvoiceDto>.Failure("Payment verification failed. Invalid signature.");
        var invoice=await _repo.GetInvoiceByTrackingAsync(req.Request.TrackingNumber);
        if(invoice is null) return ApiResponse<InvoiceDto>.Failure("Invoice not found.");
        var payment=new Payment{InvoiceId=invoice.Id,InvoiceNumber=invoice.InvoiceNumber,Amount=invoice.BalanceAmount,Method=PaymentMethod.Online,ReferenceNumber=req.Request.RazorpayPaymentId,PaymentDate=DateTime.UtcNow,RecordedByName=req.PaidByName,Notes=$"Razorpay: {req.Request.RazorpayPaymentId}"};
        await _repo.AddPaymentAsync(payment);
        invoice.PaidAmount+=invoice.BalanceAmount; invoice.Status=InvoiceStatus.Paid;
        await _repo.UpdateInvoiceAsync(invoice);
        return ApiResponse<InvoiceDto>.Success(BillingMapper.MapToDto(invoice),"✅ Razorpay payment verified and recorded!");
    }
    private static string ComputeHmacSha256(string payload, string secret)
    { using var hmac=new HMACSHA256(Encoding.UTF8.GetBytes(secret)); var hash=hmac.ComputeHash(Encoding.UTF8.GetBytes(payload)); return BitConverter.ToString(hash).Replace("-",string.Empty).ToLower(); }
}

// Non-Razorpay: simple pay by tracking (Cash/UPI offline)
public class PayByTrackingHandler : IRequestHandler<PayByTrackingCommand, ApiResponse<InvoiceDto>>
{ private readonly IBillingRepository _repo; public PayByTrackingHandler(IBillingRepository repo)=>_repo=repo; public async Task<ApiResponse<InvoiceDto>> Handle(PayByTrackingCommand req,CancellationToken ct) { var invoice=await _repo.GetInvoiceByTrackingAsync(req.Request.TrackingNumber); if(invoice is null) return ApiResponse<InvoiceDto>.Failure($"No invoice for {req.Request.TrackingNumber}."); if(invoice.Status==InvoiceStatus.Paid) return ApiResponse<InvoiceDto>.Failure("Already paid."); if(invoice.Status==InvoiceStatus.Cancelled) return ApiResponse<InvoiceDto>.Failure("Cancelled."); var p=new Payment{InvoiceId=invoice.Id,InvoiceNumber=invoice.InvoiceNumber,Amount=invoice.BalanceAmount,Method=req.Request.Method,ReferenceNumber=req.Request.ReferenceNumber,PaymentDate=DateTime.UtcNow,RecordedByName=req.RecordedByName,Notes=req.Request.Notes}; await _repo.AddPaymentAsync(p); invoice.PaidAmount+=invoice.BalanceAmount; invoice.Status=InvoiceStatus.Paid; await _repo.UpdateInvoiceAsync(invoice); return ApiResponse<InvoiceDto>.Success(BillingMapper.MapToDto(invoice),$"✅ ₹{p.Amount:F2} received via {req.Request.Method}. Invoice {invoice.InvoiceNumber} fully paid!"); } }

public class RecordPaymentHandler : IRequestHandler<RecordPaymentCommand, ApiResponse<InvoiceDto>>
{ private readonly IBillingRepository _repo; public RecordPaymentHandler(IBillingRepository repo)=>_repo=repo; public async Task<ApiResponse<InvoiceDto>> Handle(RecordPaymentCommand req,CancellationToken ct) { var i=await _repo.GetInvoiceByIdAsync(req.Request.InvoiceId); if(i is null) return ApiResponse<InvoiceDto>.Failure("Not found."); if(i.Status==InvoiceStatus.Paid) return ApiResponse<InvoiceDto>.Failure("Already paid."); if(i.Status==InvoiceStatus.Cancelled) return ApiResponse<InvoiceDto>.Failure("Cancelled."); if(req.Request.Amount>i.BalanceAmount) return ApiResponse<InvoiceDto>.Failure($"Amount exceeds balance ₹{i.BalanceAmount}."); var p=new Payment{InvoiceId=i.Id,InvoiceNumber=i.InvoiceNumber,Amount=req.Request.Amount,Method=req.Request.Method,ReferenceNumber=req.Request.ReferenceNumber,PaymentDate=req.Request.PaymentDate,RecordedByName=req.RecordedByName,Notes=req.Request.Notes}; await _repo.AddPaymentAsync(p); i.PaidAmount+=req.Request.Amount; i.Status=i.PaidAmount>=i.TotalAmount?InvoiceStatus.Paid:InvoiceStatus.PartiallyPaid; await _repo.UpdateInvoiceAsync(i); return ApiResponse<InvoiceDto>.Success(BillingMapper.MapToDto(i),i.Status==InvoiceStatus.Paid?"Fully paid!":$"Partial. Balance: ₹{i.BalanceAmount:F2}"); } }

public class CancelInvoiceHandler : IRequestHandler<CancelInvoiceCommand, ApiResponse<string>>
{ private readonly IBillingRepository _repo; public CancelInvoiceHandler(IBillingRepository repo)=>_repo=repo; public async Task<ApiResponse<string>> Handle(CancelInvoiceCommand req,CancellationToken ct) { var i=await _repo.GetInvoiceByIdAsync(req.InvoiceId); if(i is null) return ApiResponse<string>.Failure("Not found."); if(i.Status==InvoiceStatus.Paid) return ApiResponse<string>.Failure("Cannot cancel paid invoice."); i.Status=InvoiceStatus.Cancelled; i.Notes+=$" | Cancelled: {req.Reason}"; await _repo.UpdateInvoiceAsync(i); return ApiResponse<string>.Success($"Invoice {i.InvoiceNumber} cancelled."); } }

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// BILLING FORMULA CALCULATOR
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
public static class BillingCalculator
{
    public static BillingResult Calculate(CargoTypeForBilling cargoType,decimal weightKg,ServiceTypeForBilling serviceType,bool hasInsurance)
    {
        decimal baseFreight=serviceType switch{ServiceTypeForBilling.Economy=>50m,ServiceTypeForBilling.Standard=>100m,ServiceTypeForBilling.Express=>200m,ServiceTypeForBilling.SameDay=>350m,ServiceTypeForBilling.International=>500m,_=>100m};
        decimal ratePerKg=serviceType switch{ServiceTypeForBilling.Economy=>20m,ServiceTypeForBilling.Standard=>25m,ServiceTypeForBilling.Express=>35m,ServiceTypeForBilling.SameDay=>50m,ServiceTypeForBilling.International=>60m,_=>25m};
        decimal fuelSurcharge=Math.Round(weightKg*ratePerKg,2);
        decimal cargoSurcharge=cargoType switch{CargoTypeForBilling.Standard=>0m,CargoTypeForBilling.Fragile=>200m,CargoTypeForBilling.Perishable=>300m,CargoTypeForBilling.Hazardous=>500m,CargoTypeForBilling.Valuable=>400m,CargoTypeForBilling.Oversized=>600m,_=>0m};
        decimal insuranceAmount=hasInsurance?Math.Round(weightKg*1000m*0.005m,2):0m;
        decimal handlingFee=50m;
        decimal subtotal=baseFreight+fuelSurcharge+cargoSurcharge+insuranceAmount+handlingFee;
        decimal tax=Math.Round(subtotal*0.18m,2);
        decimal total=subtotal+tax;
        return new BillingResult{BaseFreight=baseFreight,FuelSurcharge=fuelSurcharge,CargoSurcharge=cargoSurcharge,InsuranceAmount=insuranceAmount,HandlingFee=handlingFee,Subtotal=subtotal,TaxAmount=tax,TotalAmount=total,Formula=$"Base ₹{baseFreight} + Fuel ₹{fuelSurcharge} + Cargo ₹{cargoSurcharge} + Insurance ₹{insuranceAmount} + Handling ₹{handlingFee} + GST18% ₹{tax} = ₹{total}"};
    }
}
public class BillingResult{public decimal BaseFreight{get;set;}public decimal FuelSurcharge{get;set;}public decimal CargoSurcharge{get;set;}public decimal InsuranceAmount{get;set;}public decimal HandlingFee{get;set;}public decimal Subtotal{get;set;}public decimal TaxAmount{get;set;}public decimal TotalAmount{get;set;}public string Formula{get;set;}=string.Empty;}

public static class BillingMapper
{
    public static InvoiceDto MapToDto(Invoice i)=>new(){Id=i.Id,InvoiceNumber=i.InvoiceNumber,TrackingNumber=i.TrackingNumber,CustomerName=i.CustomerName,CustomerEmail=i.CustomerEmail,CargoType=i.CargoType,ServiceType=i.ServiceType,WeightKg=i.WeightKg,BaseFreight=i.BaseFreight,FuelSurcharge=i.FuelSurcharge,CargoSurcharge=i.CargoSurcharge,InsuranceAmount=i.InsuranceAmount,HandlingFee=i.HandlingFee,TaxAmount=i.TaxAmount,TotalAmount=i.TotalAmount,PaidAmount=i.PaidAmount,BalanceAmount=i.BalanceAmount,Status=i.Status.ToString(),InvoiceDate=i.InvoiceDate,DueDate=i.DueDate,Notes=i.Notes,Payments=i.Payments.Select(p=>new PaymentDto{Id=p.Id,Amount=p.Amount,Method=p.Method.ToString(),ReferenceNumber=p.ReferenceNumber,PaymentDate=p.PaymentDate,RecordedByName=p.RecordedByName}).ToList(),Breakdown=new InvoiceBreakdownDto{BaseFreight=i.BaseFreight,FuelSurcharge=i.FuelSurcharge,CargoSurcharge=i.CargoSurcharge,InsuranceAmount=i.InsuranceAmount,HandlingFee=i.HandlingFee,Subtotal=i.BaseFreight+i.FuelSurcharge+i.CargoSurcharge+i.InsuranceAmount+i.HandlingFee,TaxRate=18,TaxAmount=i.TaxAmount,TotalAmount=i.TotalAmount,Formula=$"Base ₹{i.BaseFreight}+Fuel ₹{i.FuelSurcharge}+Cargo ₹{i.CargoSurcharge}+Insurance ₹{i.InsuranceAmount}+Handling ₹{i.HandlingFee}+GST18% ₹{i.TaxAmount}=₹{i.TotalAmount}"}};
}
