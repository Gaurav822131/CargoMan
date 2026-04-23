using MassTransit;
using Microsoft.Extensions.Logging;
using NotificationService.Infrastructure.Services;
using Shared.Contracts.Events;

namespace NotificationService.Infrastructure.Consumers;

// This consumer listens for InvoiceGeneratedEvent from BillingService and sends bill email
public class InvoiceGeneratedConsumer : IConsumer<InvoiceGeneratedEvent>
{
    private readonly NotificationEmailService _email;
    private readonly ILogger<InvoiceGeneratedConsumer> _logger;
    public InvoiceGeneratedConsumer(NotificationEmailService email, ILogger<InvoiceGeneratedConsumer> logger) { _email=email; _logger=logger; }

    public async Task Consume(ConsumeContext<InvoiceGeneratedEvent> context)
    {
        var evt=context.Message;
        _logger.LogInformation("🧾 Sending invoice email: {Invoice} to {Email}",evt.InvoiceNumber,evt.CustomerEmail);
        var subject=$"CargoCMS Invoice {evt.InvoiceNumber} — ₹{evt.TotalAmount:F2} due {evt.DueDate:dd-MMM-yyyy}";
        var html=_email.BuildInvoiceEmail(evt.CustomerName,evt.InvoiceNumber,evt.TrackingNumber,evt.TotalAmount,evt.DueDate);
        await _email.SendAsync(evt.CustomerEmail,evt.CustomerName,subject,html);
    }
}
