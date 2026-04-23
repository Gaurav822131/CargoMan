using CustomerService.Application.DTOs;
using MediatR;
using Shared.Common.Wrappers;

namespace CustomerService.Application.Commands;

public record CreateCustomerCommand(CreateCustomerRequest Request) : IRequest<ApiResponse<CustomerDto>>;
public record UpdateCustomerCommand(Guid Id, UpdateCustomerRequest Request) : IRequest<ApiResponse<CustomerDto>>;
public record DeleteCustomerCommand(Guid Id) : IRequest<ApiResponse<string>>;
