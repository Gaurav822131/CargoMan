using AuthService.Application.DTOs;
using MediatR;
using Shared.Common.Wrappers;

namespace AuthService.Application.Commands;

public record RegisterCommand(RegisterRequest Request) : IRequest<ApiResponse<string>>;
public record VerifyOtpCommand(VerifyOtpRequest Request) : IRequest<ApiResponse<string>>;
public record ResendOtpCommand(string Email) : IRequest<ApiResponse<string>>;
public record LoginCommand(LoginRequest Request) : IRequest<ApiResponse<AuthResponse>>;
public record ForgotPasswordCommand(string Email) : IRequest<ApiResponse<string>>;
public record ResetPasswordCommand(ResetPasswordRequest Request) : IRequest<ApiResponse<string>>;
public record RefreshTokenCommand(string RefreshToken) : IRequest<ApiResponse<AuthResponse>>;
public record LogoutCommand(Guid UserId) : IRequest<ApiResponse<string>>;
