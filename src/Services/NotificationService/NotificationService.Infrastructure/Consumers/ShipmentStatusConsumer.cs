using MassTransit;
using Microsoft.Extensions.Logging;
using NotificationService.Infrastructure.Services;
using Shared.Contracts.Events;

namespace NotificationService.Infrastructure.Consumers;

public class ShipmentStatusConsumer : IConsumer<ShipmentStatusChangedEvent>
{
    private readonly NotificationEmailService _email;
    private readonly ILogger<ShipmentStatusConsumer> _logger;
    public ShipmentStatusConsumer(NotificationEmailService email, ILogger<ShipmentStatusConsumer> logger) { _email=email; _logger=logger; }

    public async Task Consume(ConsumeContext<ShipmentStatusChangedEvent> context)
    {
        var evt=context.Message;
        _logger.LogInformation("📧 Sending status notification: {Tracking} → {Status}",evt.TrackingNumber,evt.NewStatus);
        var subject=$"CargoCMS: Your shipment {evt.TrackingNumber} is {evt.NewStatus}";
        var html=_email.BuildStatusEmail(evt.CustomerName,evt.TrackingNumber,evt.NewStatus,evt.Location,evt.EstimatedDelivery);
        await _email.SendAsync(evt.CustomerEmail,evt.CustomerName,subject,html);
    }
}
