using AuthService.Application.Commands;
using AuthService.Application.DTOs;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shared.Common.Wrappers;

namespace AuthService.API.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController : ControllerBase
{
    private readonly IMediator _mediator;
    public AuthController(IMediator mediator) => _mediator = mediator;

    /// <summary>STEP 1 - Register. OTP will be sent to your email.</summary>
    [HttpPost("register")][AllowAnonymous]
    public async Task<ActionResult<ApiResponse<string>>> Register([FromBody] RegisterRequest request)
    { var r = await _mediator.Send(new RegisterCommand(request)); return r.Succeeded ? Ok(r) : BadRequest(r); }

    /// <summary>STEP 2 - Enter OTP from email to verify. Then use /login to get JWT.</summary>
    [HttpPost("verify-otp")][AllowAnonymous]
    public async Task<ActionResult<ApiResponse<string>>> VerifyOtp([FromBody] VerifyOtpRequest request)
    { var r = await _mediator.Send(new VerifyOtpCommand(request)); return r.Succeeded ? Ok(r) : BadRequest(r); }

    /// <summary>Resend OTP if not received or expired.</summary>
    [HttpPost("resend-otp")][AllowAnonymous]
    public async Task<ActionResult<ApiResponse<string>>> ResendOtp([FromBody] ResendOtpRequest request)
    { var r = await _mediator.Send(new ResendOtpCommand(request.Email)); return r.Succeeded ? Ok(r) : BadRequest(r); }

    /// <summary>STEP 3 - Login with email and password. Returns JWT token.</summary>
    [HttpPost("login")][AllowAnonymous]
    public async Task<ActionResult<ApiResponse<AuthResponse>>> Login([FromBody] LoginRequest request)
    { var r = await _mediator.Send(new LoginCommand(request)); return r.Succeeded ? Ok(r) : Unauthorized(r); }

    /// <summary>FORGOT PASSWORD STEP 1 - Enter email. OTP will be sent.</summary>
    [HttpPost("forgot-password")][AllowAnonymous]
    public async Task<ActionResult<ApiResponse<string>>> ForgotPassword([FromBody] ForgotPasswordRequest request)
    { var r = await _mediator.Send(new ForgotPasswordCommand(request.Email)); return Ok(r); }

    /// <summary>FORGOT PASSWORD STEP 2 - Enter OTP from email and set new password.</summary>
    [HttpPost("reset-password")][AllowAnonymous]
    public async Task<ActionResult<ApiResponse<string>>> ResetPassword([FromBody] ResetPasswordRequest request)
    { var r = await _mediator.Send(new ResetPasswordCommand(request)); return r.Succeeded ? Ok(r) : BadRequest(r); }

    /// <summary>Refresh expired access token using refresh token.</summary>
    [HttpPost("refresh")][AllowAnonymous]
    public async Task<ActionResult<ApiResponse<AuthResponse>>> Refresh([FromBody] RefreshTokenRequest request)
    { var r = await _mediator.Send(new RefreshTokenCommand(request.RefreshToken)); return r.Succeeded ? Ok(r) : Unauthorized(r); }

    /// <summary>Logout - invalidates your session token.</summary>
    [HttpPost("logout")][Authorize]
    public async Task<ActionResult<ApiResponse<string>>> Logout()
    {
        var claim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier) ?? User.FindFirst("sub");
        if (claim is null || !Guid.TryParse(claim.Value, out var userId)) return Unauthorized();
        var r = await _mediator.Send(new LogoutCommand(userId));
        return r.Succeeded ? Ok(r) : BadRequest(r);
    }
}
