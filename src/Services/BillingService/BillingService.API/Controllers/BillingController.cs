using BillingService.Application.Commands;
using BillingService.Application.DTOs;
using BillingService.Application.Queries;
using BillingService.Domain.Enums;
using BillingService.Infrastructure.Services;
using BillingService.Domain.Interfaces;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shared.Common.Wrappers;
using System.Security.Claims;

namespace BillingService.API.Controllers;

[ApiController][Route("api/v1/billing")][Authorize]
public class BillingController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly PdfInvoiceService _pdf;
    private readonly BillingEmailService _emailSvc;
    private readonly IBillingRepository _repo;
    public BillingController(IMediator mediator, PdfInvoiceService pdf, BillingEmailService emailSvc, IBillingRepository repo)
    { _mediator=mediator; _pdf=pdf; _emailSvc=emailSvc; _repo=repo; }

    /// <summary>[FINANCE] All invoices. Status: 0=Draft 1=Sent 2=PartiallyPaid 3=Paid 4=Overdue 5=Cancelled</summary>
    [HttpGet("invoices")][Authorize(Roles="SuperAdmin,FinanceOfficer,OperationsManager")]
    public async Task<IActionResult> GetAll([FromQuery]int page=1,[FromQuery]int pageSize=10,[FromQuery]InvoiceStatus? status=null,[FromQuery]Guid? customerId=null)
    { return Ok(await _mediator.Send(new GetAllInvoicesQuery(page,pageSize,status,customerId))); }

    /// <summary>[CUSTOMER] My invoices only.</summary>
    [HttpGet("my-invoices")][Authorize(Roles="Customer")]
    public async Task<IActionResult> GetMyInvoices([FromQuery]int page=1,[FromQuery]int pageSize=10)
    { var cid=Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value); return Ok(await _mediator.Send(new GetAllInvoicesQuery(page,pageSize,null,cid))); }

    /// <summary>Get invoice by tracking number.</summary>
    [HttpGet("invoices/tracking/{trackingNumber}")]
    public async Task<IActionResult> GetByTracking(string trackingNumber)
    { var r=await _mediator.Send(new GetInvoiceByTrackingQuery(trackingNumber)); return r.Succeeded?Ok(r):NotFound(r); }

    /// <summary>[FINANCE] Generate invoice — enter ONLY tracking number. All details auto-fetched from ShipmentDB.</summary>
    [HttpPost("invoices")][Authorize(Roles="SuperAdmin,FinanceOfficer,OperationsManager")]
    public async Task<IActionResult> Generate([FromBody]GenerateInvoiceRequest request) { var r=await _mediator.Send(new GenerateInvoiceCommand(request)); return r.Succeeded?Ok(r):BadRequest(r); }

    /// <summary>[ALL] RAZORPAY STEP 1 — Enter tracking number. Returns invoice with balance amount + Razorpay order. No manual amount entry.</summary>
    [HttpGet("pay/initiate/{trackingNumber}")]
    public async Task<IActionResult> InitiatePayment(string trackingNumber)
    { var r=await _mediator.Send(new GetInvoiceForPaymentCommand(trackingNumber)); return r.Succeeded?Ok(r):BadRequest(r); }

    /// <summary>[ALL] RAZORPAY STEP 2 — Frontend sends back Razorpay signature for verification. Payment auto-recorded.</summary>
    [HttpPost("pay/verify-razorpay")]
    public async Task<IActionResult> VerifyRazorpay([FromBody]RazorpayVerifyRequest request)
    {
        var name=User.FindFirst("fullName")?.Value??User.FindFirst(ClaimTypes.Email)?.Value??"Customer";
        var r=await _mediator.Send(new VerifyRazorpayPaymentCommand(request,name));
        if(r.Succeeded)
        {
            // Send PDF invoice email on successful payment
            var invoice=await _repo.GetInvoiceByTrackingAsync(request.TrackingNumber);
            if(invoice is not null) { var pdfBytes=_pdf.GenerateInvoicePdf(invoice); await _emailSvc.SendInvoiceEmailAsync(invoice.CustomerEmail,invoice.CustomerName,invoice.InvoiceNumber,invoice.TrackingNumber,invoice.TotalAmount,invoice.DueDate,pdfBytes); }
        }
        return r.Succeeded?Ok(r):BadRequest(r);
    }

    /// <summary>[ALL] Pay offline (Cash/UPI/etc.) — Enter tracking number + method only. Amount auto-fetched.</summary>
    [HttpPost("pay")]
    public async Task<IActionResult> Pay([FromBody]PayByTrackingRequest request)
    {
        var name=User.FindFirst("fullName")?.Value??User.FindFirst(ClaimTypes.Email)?.Value??"Customer";
        var r=await _mediator.Send(new PayByTrackingCommand(request,name));
        if(r.Succeeded)
        {
            var invoice=await _repo.GetInvoiceByTrackingAsync(request.TrackingNumber);
            if(invoice is not null) { var pdfBytes=_pdf.GenerateInvoicePdf(invoice); await _emailSvc.SendInvoiceEmailAsync(invoice.CustomerEmail,invoice.CustomerName,invoice.InvoiceNumber,invoice.TrackingNumber,invoice.TotalAmount,invoice.DueDate,pdfBytes); }
        }
        return r.Succeeded?Ok(r):BadRequest(r);
    }

    /// <summary>[ALL] Download invoice as PDF.</summary>
    [HttpGet("invoices/{id}/pdf")]
    public async Task<IActionResult> DownloadPdf(Guid id)
    {
        var invoice=await _repo.GetInvoiceByIdAsync(id);
        if(invoice is null) return NotFound("Invoice not found.");
        var pdfBytes=_pdf.GenerateInvoicePdf(invoice);
        return File(pdfBytes,"application/pdf",$"{invoice.InvoiceNumber}.pdf");
    }

    /// <summary>[FINANCE] Record manual payment by invoice ID.</summary>
    [HttpPost("payments")][Authorize(Roles="SuperAdmin,FinanceOfficer")]
    public async Task<IActionResult> RecordPayment([FromBody]RecordPaymentRequest request)
    { var name=User.FindFirst("fullName")?.Value??User.FindFirst(ClaimTypes.Email)?.Value??"Finance Staff"; var r=await _mediator.Send(new RecordPaymentCommand(request,name)); return r.Succeeded?Ok(r):BadRequest(r); }

    /// <summary>[FINANCE] Cancel unpaid invoice.</summary>
    [HttpDelete("invoices/{id}")][Authorize(Roles="SuperAdmin,FinanceOfficer")]
    public async Task<IActionResult> Cancel(Guid id,[FromBody]string reason) { var r=await _mediator.Send(new CancelInvoiceCommand(id,reason)); return r.Succeeded?Ok(r):BadRequest(r); }
}
