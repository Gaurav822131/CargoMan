using BillingService.Domain.Entities;
using BillingService.Domain.Enums;
using BillingService.Domain.Interfaces;
using MassTransit;
using Microsoft.Extensions.Logging;
using Shared.Contracts.Events;

namespace BillingService.Infrastructure.Consumers;

// SAGA: Automatically triggered when ShipmentService publishes ShipmentDeliveredEvent
public class ShipmentDeliveredConsumer : IConsumer<ShipmentDeliveredEvent>
{
    private readonly IBillingRepository _repo;
    private readonly IPublishEndpoint _bus;
    private readonly ILogger<ShipmentDeliveredConsumer> _logger;
    public ShipmentDeliveredConsumer(IBillingRepository repo, IPublishEndpoint bus, ILogger<ShipmentDeliveredConsumer> logger) { _repo=repo; _bus=bus; _logger=logger; }

    public async Task Consume(ConsumeContext<ShipmentDeliveredEvent> context)
    {
        var evt=context.Message;
        _logger.LogInformation("🧾 Auto-generating invoice for delivered shipment: {Tracking}",evt.TrackingNumber);
        var existing=await _repo.GetInvoiceByTrackingAsync(evt.TrackingNumber);
        if(existing is not null&&existing.Status!=InvoiceStatus.Cancelled) { _logger.LogWarning("Invoice already exists for {Tracking}",evt.TrackingNumber); return; }
        var invoiceNo=await _repo.GenerateInvoiceNumberAsync();
        var invoice=new Invoice { InvoiceNumber=invoiceNo, TrackingNumber=evt.TrackingNumber, CustomerId=evt.CustomerId, CustomerEmail=evt.CustomerEmail, CustomerName=evt.CustomerName, BaseFreight=evt.FreightAmount, TaxAmount=evt.TaxAmount, TotalAmount=evt.TotalAmount, Status=InvoiceStatus.Sent, InvoiceDate=DateTime.UtcNow, DueDate=DateTime.UtcNow.AddDays(30), Notes="Auto-generated on delivery" };
        await _repo.AddInvoiceAsync(invoice);
        _logger.LogInformation("✅ Invoice {InvoiceNo} auto-generated for {Tracking}",invoiceNo,evt.TrackingNumber);
        // Publish InvoiceGeneratedEvent — NotificationService will email the bill
        await _bus.Publish(new InvoiceGeneratedEvent { InvoiceNumber=invoiceNo, TrackingNumber=evt.TrackingNumber, CustomerEmail=evt.CustomerEmail, CustomerName=evt.CustomerName, TotalAmount=evt.TotalAmount, DueDate=invoice.DueDate });
    }
}
