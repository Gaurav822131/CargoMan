using CustomerService.Application.Commands;
using CustomerService.Application.DTOs;
using CustomerService.Application.Queries;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shared.Common.Wrappers;
using System.Security.Claims;

namespace CustomerService.API.Controllers;

[ApiController]
[Route("api/v1/customers")]
[Authorize]
public class CustomerController : ControllerBase
{
    private readonly IMediator _mediator;
    public CustomerController(IMediator mediator) => _mediator = mediator;

    /// <summary>[STAFF ONLY] Get all customers with pagination and search. Roles: SuperAdmin, OperationsManager, Dispatcher, WarehouseManager, FinanceOfficer, SupportAgent.</summary>
    [HttpGet]
    [Authorize(Roles = "SuperAdmin,OperationsManager,Dispatcher,WarehouseManager,FinanceOfficer,SupportAgent")]
    public async Task<ActionResult<PagedResponse<CustomerDto>>> GetAll([FromQuery] int page=1, [FromQuery] int pageSize=10, [FromQuery] string? search=null)
    { return Ok(await _mediator.Send(new GetAllCustomersQuery(page, pageSize, search))); }

    /// <summary>[STAFF ONLY] Get any customer by ID. Customers use GET /my-profile instead.</summary>
    [HttpGet("{id}")]
    [Authorize(Roles = "SuperAdmin,OperationsManager,Dispatcher,WarehouseManager,FinanceOfficer,SupportAgent")]
    public async Task<ActionResult<ApiResponse<CustomerDto>>> GetById(Guid id)
    { var r = await _mediator.Send(new GetCustomerByIdQuery(id)); return r.Succeeded ? Ok(r) : NotFound(r); }

    /// <summary>[CUSTOMER ONLY] View your own profile. Login first then call this.</summary>
    [HttpGet("my-profile")]
    [Authorize(Roles = "Customer")]
    public async Task<ActionResult<ApiResponse<CustomerDto>>> GetMyProfile()
    {
        var email = User.FindFirst(ClaimTypes.Email)?.Value ?? string.Empty;
        var r = await _mediator.Send(new GetCustomerByEmailQuery(email));
        if (!r.Succeeded)
            return NotFound(ApiResponse<CustomerDto>.Failure("Profile not found. Please create your profile first using POST /api/v1/customers/my-profile."));
        return Ok(r);
    }

    /// <summary>[CUSTOMER ONLY] Create YOUR OWN customer profile. Your email is taken from your login token automatically — you cannot create profiles for others.</summary>
    [HttpPost("my-profile")]
    [Authorize(Roles = "Customer")]
    public async Task<ActionResult<ApiResponse<CustomerDto>>> CreateMyProfile([FromBody] CreateMyProfileRequest request)
    {
        var email = User.FindFirst(ClaimTypes.Email)?.Value ?? string.Empty;
        var fullName = User.FindFirst("fullName")?.Value ?? string.Empty;

        // Build the full request using the logged-in user's email automatically
        var createRequest = new CreateCustomerRequest
        {
            CompanyName   = request.CompanyName,
            ContactPerson = fullName,
            Email         = email,   // Always use their login email — cannot be changed
            Phone         = request.Phone,
            AlternatePhone= request.AlternatePhone,
            Address       = request.Address,
            City          = request.City,
            State         = request.State,
            Country       = request.Country,
            PostalCode    = request.PostalCode,
            TaxId         = request.TaxId,
            CustomerType  = "Individual",  // Default for self-registration
            CreditLimit   = 0,        // Admin sets credit limit later
            PaymentTerms  = "Prepaid",   // Default for new customers
            Notes         = request.Notes
        };

        var r = await _mediator.Send(new CreateCustomerCommand(createRequest));
        return r.Succeeded ? Ok(r) : BadRequest(r);
    }

    /// <summary>[CUSTOMER ONLY] Update YOUR OWN profile details. Cannot change credit limit or payment terms — contact support for that.</summary>
    [HttpPut("my-profile")]
    [Authorize(Roles = "Customer")]
    public async Task<ActionResult<ApiResponse<CustomerDto>>> UpdateMyProfile([FromBody] UpdateMyProfileRequest request)
    {
        var email = User.FindFirst(ClaimTypes.Email)?.Value ?? string.Empty;
        var existing = await _mediator.Send(new GetCustomerByEmailQuery(email));
        if (!existing.Succeeded)
            return NotFound(ApiResponse<CustomerDto>.Failure("Profile not found. Create your profile first."));

        var updateRequest = new UpdateCustomerRequest
        {
            CompanyName   = request.CompanyName,
            ContactPerson = request.ContactPerson,
            Phone         = request.Phone,
            AlternatePhone= request.AlternatePhone,
            Address       = request.Address,
            City          = request.City,
            State         = request.State,
            Country       = request.Country,
            PostalCode    = request.PostalCode,
            TaxId         = request.TaxId,
            Notes         = request.Notes,
            IsActive      = true,
            // Customer CANNOT change these — kept from existing record
            CreditLimit   = existing.Data!.CreditLimit,
            PaymentTerms  = existing.Data!.PaymentTerms,
            CustomerType  = existing.Data!.CustomerType
        };

        var r = await _mediator.Send(new UpdateCustomerCommand(existing.Data!.Id, updateRequest));
        return r.Succeeded ? Ok(r) : BadRequest(r);
    }

    /// <summary>[STAFF ONLY] Update any customer. Roles: SuperAdmin, OperationsManager, SupportAgent. Can change credit limit, payment terms, customer type.</summary>
    [HttpPut("{id}")]
    [Authorize(Roles = "SuperAdmin,OperationsManager,SupportAgent")]
    public async Task<ActionResult<ApiResponse<CustomerDto>>> UpdateById(Guid id, [FromBody] UpdateCustomerRequest request)
    { var r = await _mediator.Send(new UpdateCustomerCommand(id, request)); return r.Succeeded ? Ok(r) : BadRequest(r); }

    /// <summary>[SUPERADMIN ONLY] Soft-delete a customer permanently.</summary>
    [HttpDelete("{id}")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<ActionResult<ApiResponse<string>>> Delete(Guid id)
    { var r = await _mediator.Send(new DeleteCustomerCommand(id)); return r.Succeeded ? Ok(r) : BadRequest(r); }
}

// Simplified request for customer self-registration — email comes from JWT token
public class CreateMyProfileRequest
{
    public string CompanyName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string AlternatePhone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;
    public string PostalCode { get; set; } = string.Empty;
    public string TaxId { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
}

// Simplified update request for customers — they cannot touch financial fields
public class UpdateMyProfileRequest
{
    public string CompanyName { get; set; } = string.Empty;
    public string ContactPerson { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string AlternatePhone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;
    public string PostalCode { get; set; } = string.Empty;
    public string TaxId { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
}
