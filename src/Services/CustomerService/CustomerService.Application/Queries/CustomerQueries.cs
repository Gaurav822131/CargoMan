using CustomerService.Application.DTOs;
using CustomerService.Domain.Interfaces;
using MediatR;
using Shared.Common.Wrappers;

namespace CustomerService.Application.Queries;

public record GetCustomerByIdQuery(Guid Id) : IRequest<ApiResponse<CustomerDto>>;
public record GetCustomerByEmailQuery(string Email) : IRequest<ApiResponse<CustomerDto>>;
public record GetAllCustomersQuery(int Page, int PageSize, string? Search) : IRequest<PagedResponse<CustomerDto>>;

public class GetCustomerByIdHandler : IRequestHandler<GetCustomerByIdQuery, ApiResponse<CustomerDto>>
{
    private readonly ICustomerRepository _repo;
    public GetCustomerByIdHandler(ICustomerRepository repo) => _repo = repo;
    public async Task<ApiResponse<CustomerDto>> Handle(GetCustomerByIdQuery req, CancellationToken ct)
    {
        var c = await _repo.GetByIdAsync(req.Id);
        if (c is null) return ApiResponse<CustomerDto>.Failure("Customer not found.");
        return ApiResponse<CustomerDto>.Success(CustomerMapper.MapToDto(c));
    }
}

public class GetCustomerByEmailHandler : IRequestHandler<GetCustomerByEmailQuery, ApiResponse<CustomerDto>>
{
    private readonly ICustomerRepository _repo;
    public GetCustomerByEmailHandler(ICustomerRepository repo) => _repo = repo;
    public async Task<ApiResponse<CustomerDto>> Handle(GetCustomerByEmailQuery req, CancellationToken ct)
    {
        var c = await _repo.GetByEmailAsync(req.Email);
        if (c is null) return ApiResponse<CustomerDto>.Failure("Customer profile not found.");
        return ApiResponse<CustomerDto>.Success(CustomerMapper.MapToDto(c));
    }
}

public class GetAllCustomersHandler : IRequestHandler<GetAllCustomersQuery, PagedResponse<CustomerDto>>
{
    private readonly ICustomerRepository _repo;
    public GetAllCustomersHandler(ICustomerRepository repo) => _repo = repo;
    public async Task<PagedResponse<CustomerDto>> Handle(GetAllCustomersQuery req, CancellationToken ct)
    {
        var (items, total) = await _repo.GetAllAsync(req.Page, req.PageSize, req.Search);
        var dtos = items.Select(CustomerMapper.MapToDto).ToList();
        return PagedResponse<CustomerDto>.Create(dtos, req.Page, req.PageSize, total);
    }
}

public static class CustomerMapper
{
    public static CustomerDto MapToDto(CustomerService.Domain.Entities.Customer c) => new()
    {
        Id=c.Id, CustomerCode=c.CustomerCode, CompanyName=c.CompanyName,
        ContactPerson=c.ContactPerson, Email=c.Email, Phone=c.Phone,
        Address=c.Address, City=c.City, State=c.State, Country=c.Country,
        CustomerType=c.CustomerType, CreditLimit=c.CreditLimit,
        PaymentTerms=c.PaymentTerms, IsActive=c.IsActive,
        TotalShipments=c.TotalShipments, TotalSpent=c.TotalSpent, CreatedAt=c.CreatedAt
    };
}
