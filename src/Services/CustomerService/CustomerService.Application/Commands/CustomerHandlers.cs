using CustomerService.Application.Commands;
using CustomerService.Application.DTOs;
using CustomerService.Domain.Entities;
using CustomerService.Domain.Interfaces;
using MediatR;
using Shared.Common.Wrappers;

namespace CustomerService.Application.Commands;

public class CreateCustomerHandler : IRequestHandler<CreateCustomerCommand, ApiResponse<CustomerDto>>
{
    private readonly ICustomerRepository _repo;
    public CreateCustomerHandler(ICustomerRepository repo) => _repo = repo;
    public async Task<ApiResponse<CustomerDto>> Handle(CreateCustomerCommand req, CancellationToken ct)
    {
        if (await _repo.ExistsAsync(req.Request.Email))
            return ApiResponse<CustomerDto>.Failure("A customer with this email already exists.");
        var code = await _repo.GenerateCustomerCodeAsync();
        var customer = new Customer
        {
            CustomerCode  = code,
            CompanyName   = req.Request.CompanyName,
            ContactPerson = req.Request.ContactPerson,
            Email         = req.Request.Email.ToLower().Trim(),
            Phone         = req.Request.Phone,
            AlternatePhone= req.Request.AlternatePhone,
            Address       = req.Request.Address,
            City          = req.Request.City,
            State         = req.Request.State,
            Country       = req.Request.Country,
            PostalCode    = req.Request.PostalCode,
            TaxId         = req.Request.TaxId,
            CustomerType  = req.Request.CustomerType,
            CreditLimit   = req.Request.CreditLimit,
            PaymentTerms  = req.Request.PaymentTerms,
            Notes         = req.Request.Notes,
            IsActive      = true
        };
        await _repo.AddAsync(customer);
        return ApiResponse<CustomerDto>.Success(MapToDto(customer), "Customer created successfully.");
    }
    private static CustomerDto MapToDto(Customer c) => new()
    {
        Id=c.Id, CustomerCode=c.CustomerCode, CompanyName=c.CompanyName,
        ContactPerson=c.ContactPerson, Email=c.Email, Phone=c.Phone,
        Address=c.Address, City=c.City, State=c.State, Country=c.Country,
        CustomerType=c.CustomerType, CreditLimit=c.CreditLimit,
        PaymentTerms=c.PaymentTerms, IsActive=c.IsActive,
        TotalShipments=c.TotalShipments, TotalSpent=c.TotalSpent, CreatedAt=c.CreatedAt
    };
}

public class UpdateCustomerHandler : IRequestHandler<UpdateCustomerCommand, ApiResponse<CustomerDto>>
{
    private readonly ICustomerRepository _repo;
    public UpdateCustomerHandler(ICustomerRepository repo) => _repo = repo;
    public async Task<ApiResponse<CustomerDto>> Handle(UpdateCustomerCommand req, CancellationToken ct)
    {
        var customer = await _repo.GetByIdAsync(req.Id);
        if (customer is null) return ApiResponse<CustomerDto>.Failure("Customer not found.");
        if (!string.IsNullOrEmpty(req.Request.CompanyName))   customer.CompanyName   = req.Request.CompanyName;
        if (!string.IsNullOrEmpty(req.Request.ContactPerson)) customer.ContactPerson = req.Request.ContactPerson;
        if (!string.IsNullOrEmpty(req.Request.Phone))         customer.Phone         = req.Request.Phone;
        if (!string.IsNullOrEmpty(req.Request.Address))       customer.Address       = req.Request.Address;
        if (!string.IsNullOrEmpty(req.Request.City))          customer.City          = req.Request.City;
        if (!string.IsNullOrEmpty(req.Request.State))         customer.State         = req.Request.State;
        if (!string.IsNullOrEmpty(req.Request.Country))       customer.Country       = req.Request.Country;
        if (!string.IsNullOrEmpty(req.Request.CustomerType))  customer.CustomerType  = req.Request.CustomerType;
        if (!string.IsNullOrEmpty(req.Request.PaymentTerms))  customer.PaymentTerms  = req.Request.PaymentTerms;
        if (!string.IsNullOrEmpty(req.Request.Notes))         customer.Notes         = req.Request.Notes;
        if (req.Request.CreditLimit > 0) customer.CreditLimit = req.Request.CreditLimit;
        customer.IsActive = req.Request.IsActive;
        await _repo.UpdateAsync(customer);
        return ApiResponse<CustomerDto>.Success(new CustomerDto { Id=customer.Id, CustomerCode=customer.CustomerCode, CompanyName=customer.CompanyName, ContactPerson=customer.ContactPerson, Email=customer.Email, Phone=customer.Phone, Address=customer.Address, City=customer.City, State=customer.State, Country=customer.Country, CustomerType=customer.CustomerType, CreditLimit=customer.CreditLimit, PaymentTerms=customer.PaymentTerms, IsActive=customer.IsActive, TotalShipments=customer.TotalShipments, TotalSpent=customer.TotalSpent, CreatedAt=customer.CreatedAt }, "Customer updated.");
    }
}

public class DeleteCustomerHandler : IRequestHandler<DeleteCustomerCommand, ApiResponse<string>>
{
    private readonly ICustomerRepository _repo;
    public DeleteCustomerHandler(ICustomerRepository repo) => _repo = repo;
    public async Task<ApiResponse<string>> Handle(DeleteCustomerCommand req, CancellationToken ct)
    {
        var customer = await _repo.GetByIdAsync(req.Id);
        if (customer is null) return ApiResponse<string>.Failure("Customer not found.");
        await _repo.DeleteAsync(req.Id);
        return ApiResponse<string>.Success("Customer deleted successfully.");
    }
}
