namespace AuthService.Application.Interfaces;

public interface IEmailService
{
    Task SendOtpEmailAsync(string toEmail, string fullName, string otp);
    Task SendWelcomeEmailAsync(string toEmail, string fullName);
    Task SendLockoutEmailAsync(string toEmail, string fullName);
    Task SendPasswordResetOtpAsync(string toEmail, string fullName, string otp);
}
