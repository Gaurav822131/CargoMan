using AuthService.Application.Commands;
using AuthService.Application.DTOs;
using AuthService.Application.Interfaces;
using AuthService.Domain.Entities;
using AuthService.Domain.Interfaces;
using MediatR;
using Shared.Common.Wrappers;

namespace AuthService.Application.Commands;

public class RegisterHandler : IRequestHandler<RegisterCommand, ApiResponse<string>>
{
    private readonly IUserRepository _users;
    private readonly IPasswordService _password;
    private readonly IEmailService _email;
    public RegisterHandler(IUserRepository u, IPasswordService p, IEmailService e) { _users=u; _password=p; _email=e; }
    public async Task<ApiResponse<string>> Handle(RegisterCommand req, CancellationToken ct)
    {
        if (await _users.ExistsAsync(req.Request.Email)) return ApiResponse<string>.Failure("Email already registered.");
        var otp = _password.GenerateOtp();
        var user = new ApplicationUser { FirstName=req.Request.FirstName, LastName=req.Request.LastName, Email=req.Request.Email, PhoneNumber=req.Request.PhoneNumber, PasswordHash=_password.HashPassword(req.Request.Password), Role="Customer", Department=string.Empty, EmailOtp=otp, OtpExpiresAt=DateTime.UtcNow.AddMinutes(10), IsEmailVerified=false, IsActive=true };
        await _users.AddAsync(user);
        await _email.SendOtpEmailAsync(user.Email, user.FullName, otp);
        return ApiResponse<string>.Success(req.Request.Email, "OTP sent to your email. Please verify to activate your account.");
    }
}

// OTP verify = ONLY confirms email is valid. No JWT here.
public class VerifyOtpHandler : IRequestHandler<VerifyOtpCommand, ApiResponse<string>>
{
    private readonly IUserRepository _users;
    private readonly IEmailService _email;
    public VerifyOtpHandler(IUserRepository u, IEmailService e) { _users=u; _email=e; }
    public async Task<ApiResponse<string>> Handle(VerifyOtpCommand req, CancellationToken ct)
    {
        var user = await _users.GetByEmailAsync(req.Request.Email);
        if (user is null) return ApiResponse<string>.Failure("User not found.");
        if (user.IsEmailVerified) return ApiResponse<string>.Failure("Email already verified. Please log in.");
        if (user.EmailOtp != req.Request.Otp) return ApiResponse<string>.Failure("Invalid OTP. Please check your email.");
        if (user.OtpExpiresAt < DateTime.UtcNow) return ApiResponse<string>.Failure("OTP expired. Please request a new one.");
        user.IsEmailVerified=true; user.EmailOtp=null; user.OtpExpiresAt=null;
        await _users.UpdateAsync(user);
        await _email.SendWelcomeEmailAsync(user.Email, user.FullName);
        return ApiResponse<string>.Success("Email verified successfully! You can now log in.");
    }
}

public class ResendOtpHandler : IRequestHandler<ResendOtpCommand, ApiResponse<string>>
{
    private readonly IUserRepository _users; private readonly IPasswordService _password; private readonly IEmailService _email;
    public ResendOtpHandler(IUserRepository u, IPasswordService p, IEmailService e) { _users=u; _password=p; _email=e; }
    public async Task<ApiResponse<string>> Handle(ResendOtpCommand req, CancellationToken ct)
    {
        var user = await _users.GetByEmailAsync(req.Email);
        if (user is null) return ApiResponse<string>.Failure("User not found.");
        if (user.IsEmailVerified) return ApiResponse<string>.Failure("Email already verified.");
        var otp = _password.GenerateOtp();
        user.EmailOtp=otp; user.OtpExpiresAt=DateTime.UtcNow.AddMinutes(10);
        await _users.UpdateAsync(user); await _email.SendOtpEmailAsync(user.Email, user.FullName, otp);
        return ApiResponse<string>.Success("OTP resent. Check your email.");
    }
}

public class LoginHandler : IRequestHandler<LoginCommand, ApiResponse<AuthResponse>>
{
    private readonly IUserRepository _users; private readonly IPasswordService _password; private readonly IJwtService _jwt; private readonly IEmailService _email;
    public LoginHandler(IUserRepository u, IPasswordService p, IJwtService j, IEmailService e) { _users=u; _password=p; _jwt=j; _email=e; }
    public async Task<ApiResponse<AuthResponse>> Handle(LoginCommand req, CancellationToken ct)
    {
        var user = await _users.GetByEmailAsync(req.Request.Email);
        if (user is null) return ApiResponse<AuthResponse>.Failure("Invalid email or password.");
        if (!user.IsActive) return ApiResponse<AuthResponse>.Failure("Account disabled. Contact support.");
        if (user.IsLockedOut) return ApiResponse<AuthResponse>.Failure("Account locked. Try again in 15 minutes.");
        if (!_password.VerifyPassword(req.Request.Password, user.PasswordHash)) {
            user.FailedLoginAttempts++;
            if (user.FailedLoginAttempts >= 5) { user.LockoutEnd=DateTime.UtcNow.AddMinutes(15); await _email.SendLockoutEmailAsync(user.Email, user.FullName); await _users.UpdateAsync(user); return ApiResponse<AuthResponse>.Failure("Account locked for 15 minutes."); }
            await _users.UpdateAsync(user); return ApiResponse<AuthResponse>.Failure("Invalid email or password. " + (5-user.FailedLoginAttempts) + " attempts remaining.");
        }
        if (!user.IsEmailVerified) return ApiResponse<AuthResponse>.Failure("Please verify your email first.");
        user.FailedLoginAttempts=0; user.LockoutEnd=null; user.RefreshToken=_jwt.GenerateRefreshToken(); user.RefreshTokenExpiresAt=DateTime.UtcNow.AddDays(7);
        await _users.UpdateAsync(user);
        return ApiResponse<AuthResponse>.Success(new AuthResponse { AccessToken=_jwt.GenerateAccessToken(user), RefreshToken=user.RefreshToken!, AccessTokenExpiry=DateTime.UtcNow.AddMinutes(15), User=new UserProfileDto { Id=user.Id, FullName=user.FullName, Email=user.Email, Role=user.Role, IsEmailVerified=user.IsEmailVerified } }, "Login successful.");
    }
}

public class ForgotPasswordHandler : IRequestHandler<ForgotPasswordCommand, ApiResponse<string>>
{
    private readonly IUserRepository _users; private readonly IPasswordService _password; private readonly IEmailService _email;
    public ForgotPasswordHandler(IUserRepository u, IPasswordService p, IEmailService e) { _users=u; _password=p; _email=e; }
    public async Task<ApiResponse<string>> Handle(ForgotPasswordCommand req, CancellationToken ct)
    {
        var user = await _users.GetByEmailAsync(req.Email);
        if (user is null) return ApiResponse<string>.Success("If this email exists, an OTP has been sent.");
        var otp = _password.GenerateOtp();
        user.EmailOtp=otp; user.OtpExpiresAt=DateTime.UtcNow.AddMinutes(10);
        await _users.UpdateAsync(user); await _email.SendPasswordResetOtpAsync(user.Email, user.FullName, otp);
        return ApiResponse<string>.Success("If this email exists, an OTP has been sent.");
    }
}

public class ResetPasswordHandler : IRequestHandler<ResetPasswordCommand, ApiResponse<string>>
{
    private readonly IUserRepository _users; private readonly IPasswordService _password;
    public ResetPasswordHandler(IUserRepository u, IPasswordService p) { _users=u; _password=p; }
    public async Task<ApiResponse<string>> Handle(ResetPasswordCommand req, CancellationToken ct)
    {
        var user = await _users.GetByEmailAsync(req.Request.Email);
        if (user is null) return ApiResponse<string>.Failure("User not found.");
        if (user.EmailOtp != req.Request.Otp) return ApiResponse<string>.Failure("Invalid OTP.");
        if (user.OtpExpiresAt < DateTime.UtcNow) return ApiResponse<string>.Failure("OTP expired.");
        user.PasswordHash=_password.HashPassword(req.Request.NewPassword); user.EmailOtp=null; user.OtpExpiresAt=null; user.RefreshToken=null; user.FailedLoginAttempts=0; user.LockoutEnd=null;
        await _users.UpdateAsync(user);
        return ApiResponse<string>.Success("Password reset successful. Please log in with your new password.");
    }
}

public class RefreshTokenHandler : IRequestHandler<RefreshTokenCommand, ApiResponse<AuthResponse>>
{
    private readonly IUserRepository _users; private readonly IJwtService _jwt;
    public RefreshTokenHandler(IUserRepository u, IJwtService j) { _users=u; _jwt=j; }
    public async Task<ApiResponse<AuthResponse>> Handle(RefreshTokenCommand req, CancellationToken ct)
    {
        var user = (await _users.GetAllAsync()).FirstOrDefault(u => u.RefreshToken == req.RefreshToken);
        if (user is null) return ApiResponse<AuthResponse>.Failure("Invalid refresh token.");
        if (user.RefreshTokenExpiresAt < DateTime.UtcNow) return ApiResponse<AuthResponse>.Failure("Refresh token expired. Please log in again.");
        user.RefreshToken=_jwt.GenerateRefreshToken(); user.RefreshTokenExpiresAt=DateTime.UtcNow.AddDays(7);
        await _users.UpdateAsync(user);
        return ApiResponse<AuthResponse>.Success(new AuthResponse { AccessToken=_jwt.GenerateAccessToken(user), RefreshToken=user.RefreshToken, AccessTokenExpiry=DateTime.UtcNow.AddMinutes(15), User=new UserProfileDto { Id=user.Id, FullName=user.FullName, Email=user.Email, Role=user.Role, IsEmailVerified=user.IsEmailVerified } }, "Token refreshed.");
    }
}

public class LogoutHandler : IRequestHandler<LogoutCommand, ApiResponse<string>>
{
    private readonly IUserRepository _users;
    public LogoutHandler(IUserRepository u) => _users=u;
    public async Task<ApiResponse<string>> Handle(LogoutCommand req, CancellationToken ct)
    {
        var user = await _users.GetByIdAsync(req.UserId);
        if (user is null) return ApiResponse<string>.Failure("User not found.");
        user.RefreshToken=null; user.RefreshTokenExpiresAt=null;
        await _users.UpdateAsync(user);
        return ApiResponse<string>.Success("Logged out successfully.");
    }
}
