using AuthService.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shared.Common.Wrappers;

namespace AuthService.API.Controllers;

[ApiController]
[Route("api/v1/users")]
[Authorize]
public class UserManagementController : ControllerBase
{
    private readonly IUserRepository _users;
    public UserManagementController(IUserRepository users) => _users = users;

    /// <summary>ADMIN ONLY - Get all users.</summary>
    [HttpGet][Authorize(Roles = "SuperAdmin,OperationsManager")]
    public async Task<IActionResult> GetAllUsers()
    {
        var users = await _users.GetAllAsync();
        var result = users.Select(u => new { u.Id, u.FullName, u.Email, u.Role, u.Department, u.IsActive, u.IsEmailVerified, u.CreatedAt });
        return Ok(ApiResponse<object>.Success(result, "Users retrieved."));
    }

    /// <summary>ADMIN ONLY - Change user role. Valid roles: SuperAdmin, OperationsManager, WarehouseManager, Driver, Customer, FinanceOfficer, Dispatcher, SupportAgent</summary>
    [HttpPut("{userId}/role")][Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> ChangeRole(Guid userId, [FromBody] ChangeRoleRequest request)
    {
        var validRoles = new[] { "SuperAdmin","OperationsManager","WarehouseManager","Driver","Customer","FinanceOfficer","Dispatcher","SupportAgent" };
        if (!validRoles.Contains(request.Role)) return BadRequest(ApiResponse<string>.Failure("Invalid role."));
        var user = await _users.GetByIdAsync(userId);
        if (user is null) return NotFound(ApiResponse<string>.Failure("User not found."));
        var oldRole = user.Role;
        user.Role = request.Role;
        await _users.UpdateAsync(user);
        return Ok(ApiResponse<string>.Success("Role changed from " + oldRole + " to " + request.Role, "Role updated."));
    }

    /// <summary>ADMIN ONLY - Activate or deactivate user account.</summary>
    [HttpPut("{userId}/status")][Authorize(Roles = "SuperAdmin,OperationsManager")]
    public async Task<IActionResult> ChangeStatus(Guid userId, [FromBody] ChangeStatusRequest request)
    {
        var user = await _users.GetByIdAsync(userId);
        if (user is null) return NotFound(ApiResponse<string>.Failure("User not found."));
        user.IsActive = request.IsActive;
        await _users.UpdateAsync(user);
        return Ok(ApiResponse<string>.Success(request.IsActive ? "Account activated." : "Account deactivated.", "Status updated."));
    }

    /// <summary>ADMIN ONLY - Unlock a locked account.</summary>
    [HttpPut("{userId}/unlock")][Authorize(Roles = "SuperAdmin,OperationsManager")]
    public async Task<IActionResult> UnlockAccount(Guid userId)
    {
        var user = await _users.GetByIdAsync(userId);
        if (user is null) return NotFound(ApiResponse<string>.Failure("User not found."));
        user.LockoutEnd=null; user.FailedLoginAttempts=0;
        await _users.UpdateAsync(user);
        return Ok(ApiResponse<string>.Success("Account unlocked successfully."));
    }

    /// <summary>Get your own profile.</summary>
    [HttpGet("me")]
    public async Task<IActionResult> GetMyProfile()
    {
        var claim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier) ?? User.FindFirst("sub");
        if (claim is null || !Guid.TryParse(claim.Value, out var userId)) return Unauthorized();
        var user = await _users.GetByIdAsync(userId);
        if (user is null) return NotFound();
        return Ok(ApiResponse<object>.Success(new { user.Id, user.FullName, user.Email, user.Role, user.Department, user.PhoneNumber, user.IsEmailVerified, user.CreatedAt }, "Profile retrieved."));
    }
}

public class ChangeRoleRequest { public string Role { get; set; } = string.Empty; public string Reason { get; set; } = string.Empty; }
public class ChangeStatusRequest { public bool IsActive { get; set; } }
