using System.ComponentModel.DataAnnotations;

namespace AuthService.Application.DTOs;

public class RegisterRequest
{
    [Required] public string FirstName { get; set; } = string.Empty;
    [Required] public string LastName { get; set; } = string.Empty;
    [Required][EmailAddress] public string Email { get; set; } = string.Empty;
    [Required] public string PhoneNumber { get; set; } = string.Empty;
    [Required][MinLength(8)] public string Password { get; set; } = string.Empty;
}

public class LoginRequest
{
    [Required][EmailAddress] public string Email { get; set; } = string.Empty;
    [Required] public string Password { get; set; } = string.Empty;
}

public class VerifyOtpRequest
{
    [Required][EmailAddress] public string Email { get; set; } = string.Empty;
    [Required][StringLength(6, MinimumLength = 6)] public string Otp { get; set; } = string.Empty;
}

public class ResendOtpRequest
{
    [Required][EmailAddress] public string Email { get; set; } = string.Empty;
}

public class ForgotPasswordRequest
{
    [Required][EmailAddress] public string Email { get; set; } = string.Empty;
}

public class ResetPasswordRequest
{
    [Required][EmailAddress] public string Email { get; set; } = string.Empty;
    [Required][StringLength(6, MinimumLength = 6)] public string Otp { get; set; } = string.Empty;
    [Required][MinLength(8)] public string NewPassword { get; set; } = string.Empty;
}

public class RefreshTokenRequest
{
    [Required] public string RefreshToken { get; set; } = string.Empty;
}

public class AuthResponse
{
    public string AccessToken { get; set; } = string.Empty;
    public string RefreshToken { get; set; } = string.Empty;
    public DateTime AccessTokenExpiry { get; set; }
    public UserProfileDto User { get; set; } = new();
}

public class UserProfileDto
{
    public Guid Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public bool IsEmailVerified { get; set; }
}
