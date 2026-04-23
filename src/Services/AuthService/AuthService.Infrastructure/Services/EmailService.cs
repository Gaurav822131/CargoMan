using AuthService.Application.Interfaces;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using MimeKit;

namespace AuthService.Infrastructure.Services;

public class EmailService : IEmailService
{
    private readonly IConfiguration _config;
    private readonly ILogger<EmailService> _logger;
    public EmailService(IConfiguration config, ILogger<EmailService> logger)
    { _config = config; _logger = logger; }

    private async Task SendEmailAsync(string toEmail, string toName, string subject, string htmlBody)
    {
        var s = _config.GetSection("EmailSettings");
        var from = s["SenderEmail"]!;
        var name = s["SenderName"]!;
        var pass = s["AppPassword"]!;
        var host = s["SmtpHost"]!;
        var port = int.Parse(s["SmtpPort"]!);
        var msg = new MimeMessage();
        msg.From.Add(new MailboxAddress(name, from));
        msg.To.Add(new MailboxAddress(toName, toEmail));
        msg.Subject = subject;
        msg.Body = new TextPart("html") { Text = htmlBody };
        using var client = new SmtpClient();
        await client.ConnectAsync(host, port, SecureSocketOptions.StartTls);
        await client.AuthenticateAsync(from, pass);
        await client.SendAsync(msg);
        await client.DisconnectAsync(true);
        _logger.LogInformation("Email sent to {Email}", toEmail);
    }

    public async Task SendOtpEmailAsync(string toEmail, string fullName, string otp)
    {
        var html = "<div style='font-family:Arial;padding:20px;max-width:500px;margin:auto;background:white;border-radius:10px;'>" +
                   "<h2 style='color:#2c3e50;'>CargoCMS - Email Verification</h2>" +
                   "<p>Hello " + fullName + ",</p>" +
                   "<p>Your OTP verification code is:</p>" +
                   "<div style='text-align:center;margin:25px 0;'>" +
                   "<span style='font-size:42px;font-weight:bold;color:#3498db;letter-spacing:10px;border:2px dashed #3498db;padding:15px 25px;border-radius:8px;'>" + otp +
                   "</span></div>" +
                   "<p>This code expires in <strong>10 minutes</strong>.</p>" +
                   "<p style='color:#e74c3c;font-size:12px;'>If you did not register, ignore this email.</p>" +
                   "</div>";
        await SendEmailAsync(toEmail, fullName, "CargoCMS - Your Verification Code", html);
    }

    public async Task SendWelcomeEmailAsync(string toEmail, string fullName)
    {
        var html = "<div style='font-family:Arial;padding:20px;max-width:500px;margin:auto;background:white;border-radius:10px;'>" +
                   "<h2 style='color:#27ae60;'>Welcome to CargoCMS!</h2>" +
                   "<p>Hello " + fullName + ", your email is verified and account is active.</p>" +
                   "<p>You can now log in and manage your shipments.</p>" +
                   "</div>";
        await SendEmailAsync(toEmail, fullName, "Welcome to CargoCMS!", html);
    }

    public async Task SendLockoutEmailAsync(string toEmail, string fullName)
    {
        var html = "<div style='font-family:Arial;padding:20px;max-width:500px;margin:auto;background:white;border-radius:10px;'>" +
                   "<h2 style='color:#e74c3c;'>Account Temporarily Locked</h2>" +
                   "<p>Hello " + fullName + ", your account is locked for 15 minutes due to 5 failed login attempts.</p>" +
                   "<p style='color:#e74c3c;'>If this was not you, contact support immediately.</p>" +
                   "</div>";
        await SendEmailAsync(toEmail, fullName, "CargoCMS Account Locked", html);
    }

    public async Task SendPasswordResetOtpAsync(string toEmail, string fullName, string otp)
    {
        var html = "<div style='font-family:Arial;padding:20px;max-width:500px;margin:auto;background:white;border-radius:10px;'>" +
                   "<h2 style='color:#e67e22;'>Password Reset Request</h2>" +
                   "<p>Hello " + fullName + ",</p>" +
                   "<p>We received a request to reset your password. Your OTP is:</p>" +
                   "<div style='text-align:center;margin:25px 0;'>" +
                   "<span style='font-size:42px;font-weight:bold;color:#e67e22;letter-spacing:10px;border:2px dashed #e67e22;padding:15px 25px;border-radius:8px;'>" + otp +
                   "</span></div>" +
                   "<p>This code expires in <strong>10 minutes</strong>.</p>" +
                   "<p style='color:#e74c3c;font-size:12px;'>If you did not request this, please ignore this email. Your password will not change.</p>" +
                   "</div>";
        await SendEmailAsync(toEmail, fullName, "CargoCMS - Password Reset OTP", html);
    }
}
