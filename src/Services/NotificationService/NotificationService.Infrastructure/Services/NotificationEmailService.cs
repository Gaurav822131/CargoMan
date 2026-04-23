using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using MimeKit;

namespace NotificationService.Infrastructure.Services;

public class NotificationEmailService
{
    private readonly IConfiguration _config;
    private readonly ILogger<NotificationEmailService> _logger;
    public NotificationEmailService(IConfiguration config, ILogger<NotificationEmailService> logger) { _config=config; _logger=logger; }

    public async Task SendAsync(string toEmail, string toName, string subject, string htmlBody)
    {
        try {
            var s=_config.GetSection("EmailSettings");
            var msg=new MimeMessage();
            msg.From.Add(new MailboxAddress(s["SenderName"]!,s["SenderEmail"]!));
            msg.To.Add(new MailboxAddress(toName,toEmail));
            msg.Subject=subject;
            msg.Body=new TextPart("html"){Text=htmlBody};
            using var client=new SmtpClient();
            await client.ConnectAsync(s["SmtpHost"]!,int.Parse(s["SmtpPort"]!),SecureSocketOptions.StartTls);
            await client.AuthenticateAsync(s["SenderEmail"]!,s["AppPassword"]!);
            await client.SendAsync(msg);
            await client.DisconnectAsync(true);
            _logger.LogInformation("✅ Notification email sent to {Email}: {Subject}",toEmail,subject);
        } catch(Exception ex) { _logger.LogError(ex,"❌ Failed to send email to {Email}",toEmail); }
    }

    public string BuildStatusEmail(string customerName, string trackingNumber, string status, string location, DateTime? eta)
    {
        var (icon,color,message)=status switch
        {
            "Pending" => ("📦","#3498db","Your shipment has been booked and is awaiting pickup."),
            "Booked" => ("✅","#27ae60","Your shipment has been assigned to a driver and vehicle."),
            "PickedUp" => ("🚚","#e67e22","Your shipment has been picked up from the sender."),
            "InTransit" => ("🛣️","#2980b9","Your shipment is on its way to the destination."),
            "AtWarehouse" => ("🏭","#8e44ad","Your shipment is at our warehouse facility."),
            "OutForDelivery" => ("🏃","#f39c12","Your shipment is out for delivery today!"),
            "Delivered" => ("🎉","#27ae60","Your shipment has been delivered successfully!"),
            "FailedDelivery" => ("❌","#e74c3c","Delivery attempt failed. We will retry soon."),
            "Cancelled" => ("🚫","#e74c3c","Your shipment has been cancelled."),
            _ => ("📋","#7f8c8d","Your shipment status has been updated.")
        };
        var etaHtml = eta.HasValue ? $"<p><strong>Estimated Delivery:</strong> {eta.Value:dd MMM yyyy, HH:mm} UTC</p>" : "";
        var locationHtml = !string.IsNullOrEmpty(location) ? $"<p><strong>Current Location:</strong> {location}</p>" : "";
        return $@"<!DOCTYPE html><html><body style='font-family:Arial,sans-serif;background:#f4f4f4;padding:20px;'><div style='max-width:550px;margin:auto;background:white;border-radius:12px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.1);'><div style='background:{color};padding:25px;text-align:center;'><h1 style='color:white;margin:0;font-size:28px;'>{icon} {status}</h1></div><div style='padding:25px;'><h2 style='color:#2c3e50;'>Hello {customerName},</h2><p style='font-size:16px;color:#555;'>{message}</p><div style='background:#f8f9fa;border-left:4px solid {color};padding:15px;margin:20px 0;border-radius:4px;'><p><strong>Tracking Number:</strong> {trackingNumber}</p>{locationHtml}{etaHtml}</div><div style='text-align:center;margin:20px 0;'><a href='http://localhost:5000/api/v1/shipments/track/{trackingNumber}' style='background:{color};color:white;padding:12px 30px;border-radius:6px;text-decoration:none;font-weight:bold;'>Track Your Shipment</a></div></div><div style='background:#f8f9fa;padding:15px;text-align:center;'><p style='color:#999;font-size:12px;margin:0;'>CargoCMS — Enterprise Cargo Management System</p></div></div></body></html>";
    }

    public string BuildInvoiceEmail(string customerName, string invoiceNumber, string trackingNumber, decimal total, DateTime dueDate)
    {
        return $@"<!DOCTYPE html><html><body style='font-family:Arial,sans-serif;background:#f4f4f4;padding:20px;'><div style='max-width:550px;margin:auto;background:white;border-radius:12px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.1);'><div style='background:#27ae60;padding:25px;text-align:center;'><h1 style='color:white;margin:0;'>🧾 Invoice Generated</h1></div><div style='padding:25px;'><h2>Hello {customerName},</h2><p>Your shipment has been delivered and your invoice is ready.</p><div style='background:#f8f9fa;border-left:4px solid #27ae60;padding:15px;margin:20px 0;border-radius:4px;'><p><strong>Invoice Number:</strong> {invoiceNumber}</p><p><strong>Tracking Number:</strong> {trackingNumber}</p><p><strong>Total Amount:</strong> ₹{total:F2}</p><p><strong>Due Date:</strong> {dueDate:dd MMM yyyy}</p></div><p style='color:#e74c3c;font-size:13px;'>Please make payment before the due date to avoid penalties.</p></div><div style='background:#f8f9fa;padding:15px;text-align:center;'><p style='color:#999;font-size:12px;margin:0;'>CargoCMS — Enterprise Cargo Management System</p></div></div></body></html>";
    }
}
