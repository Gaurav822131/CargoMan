using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using MimeKit;

namespace BillingService.Infrastructure.Services;

public class BillingEmailService
{
    private readonly IConfiguration _config;
    private readonly ILogger<BillingEmailService> _logger;
    public BillingEmailService(IConfiguration config, ILogger<BillingEmailService> logger) { _config=config; _logger=logger; }

    public async Task SendInvoiceEmailAsync(string toEmail, string toName, string invoiceNumber, string trackingNumber, decimal total, DateTime dueDate, byte[] pdfBytes)
    {
        try
        {
            var s=_config.GetSection("EmailSettings");
            var msg=new MimeMessage();
            msg.From.Add(new MailboxAddress("CargoCMS Billing",s["SenderEmail"]!));
            msg.To.Add(new MailboxAddress(toName,toEmail));
            msg.Subject=$"Invoice {invoiceNumber} — ₹{total:F2} due {dueDate:dd-MMM-yyyy}";
            var body=new BodyBuilder();
            body.HtmlBody=$@"<!DOCTYPE html><html><body style='font-family:Arial,sans-serif;background:#f4f4f4;padding:20px;'><div style='max-width:580px;margin:auto;background:white;border-radius:12px;overflow:hidden;box-shadow:0 2px 15px rgba(0,0,0,0.1);'><div style='background:#1a5276;padding:30px;text-align:center;'><h1 style='color:white;margin:0;font-size:26px;'>🧾 Invoice Ready</h1><p style='color:#aed6f1;margin:8px 0 0 0;'>Your shipment invoice is attached</p></div><div style='padding:30px;'><h2 style='color:#2c3e50;margin-top:0;'>Hello {toName},</h2><p>Your shipment has been delivered and your invoice is now ready.</p><div style='background:#eaf2ff;border-left:5px solid #1a5276;padding:20px;border-radius:4px;margin:20px 0;'><table style='width:100%;border-collapse:collapse;'><tr><td style='padding:6px 0;color:#555;'>Invoice Number</td><td style='padding:6px 0;font-weight:bold;text-align:right;'>{invoiceNumber}</td></tr><tr><td style='padding:6px 0;color:#555;'>Tracking Number</td><td style='padding:6px 0;font-weight:bold;text-align:right;'>{trackingNumber}</td></tr><tr style='border-top:1px solid #dce8f8;'><td style='padding:10px 0;font-size:16px;font-weight:bold;'>Total Amount</td><td style='padding:10px 0;font-size:18px;font-weight:bold;text-align:right;color:#1a5276;'>₹{total:F2}</td></tr><tr><td style='padding:6px 0;color:#e74c3c;'>Payment Due</td><td style='padding:6px 0;color:#e74c3c;font-weight:bold;text-align:right;'>{dueDate:dd MMM yyyy}</td></tr></table></div><p>📎 Your PDF invoice is attached to this email.</p><p style='color:#7f8c8d;font-size:12px;margin-top:20px;'>If you have any questions, please contact our support team.</p></div><div style='background:#f8f9fa;padding:15px;text-align:center;border-top:1px solid #eee;'><p style='color:#999;font-size:12px;margin:0;'>CargoCMS — Enterprise Cargo Management</p></div></div></body></html>";
            body.Attachments.Add($"{invoiceNumber}.pdf",pdfBytes,new MimeKit.ContentType("application","pdf"));
            msg.Body=body.ToMessageBody();
            using var client=new SmtpClient();
            await client.ConnectAsync(s["SmtpHost"]!,int.Parse(s["SmtpPort"]!),SecureSocketOptions.StartTls);
            await client.AuthenticateAsync(s["SenderEmail"]!,s["AppPassword"]!);
            await client.SendAsync(msg);
            await client.DisconnectAsync(true);
            _logger.LogInformation("✅ Invoice PDF emailed to {Email}",toEmail);
        } catch(Exception ex) { _logger.LogError(ex,"❌ Failed to email invoice to {Email}",toEmail); }
    }
}
