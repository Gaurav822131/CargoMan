using BillingService.Application.Commands;
using BillingService.Application.DTOs;
using BillingService.Domain.Enums;
using BillingService.Domain.Interfaces;
using MediatR;
using Shared.Common.Wrappers;

namespace BillingService.Application.Queries;

public record GetInvoiceByIdQuery(Guid Id) : IRequest<ApiResponse<InvoiceDto>>;
public record GetInvoiceByTrackingQuery(string TrackingNumber) : IRequest<ApiResponse<InvoiceDto>>;
public record GetAllInvoicesQuery(int Page, int PageSize, InvoiceStatus? Status, Guid? CustomerId) : IRequest<PagedResponse<InvoiceDto>>;

public class GetInvoiceByIdHandler : IRequestHandler<GetInvoiceByIdQuery, ApiResponse<InvoiceDto>>
{ private readonly IBillingRepository _repo; public GetInvoiceByIdHandler(IBillingRepository repo) => _repo=repo; public async Task<ApiResponse<InvoiceDto>> Handle(GetInvoiceByIdQuery req, CancellationToken ct) { var i=await _repo.GetInvoiceByIdAsync(req.Id); return i is null?ApiResponse<InvoiceDto>.Failure("Invoice not found."):ApiResponse<InvoiceDto>.Success(BillingMapper.MapToDto(i)); } }

public class GetInvoiceByTrackingHandler : IRequestHandler<GetInvoiceByTrackingQuery, ApiResponse<InvoiceDto>>
{ private readonly IBillingRepository _repo; public GetInvoiceByTrackingHandler(IBillingRepository repo) => _repo=repo; public async Task<ApiResponse<InvoiceDto>> Handle(GetInvoiceByTrackingQuery req, CancellationToken ct) { var i=await _repo.GetInvoiceByTrackingAsync(req.TrackingNumber); return i is null?ApiResponse<InvoiceDto>.Failure("No invoice found for this tracking number."):ApiResponse<InvoiceDto>.Success(BillingMapper.MapToDto(i)); } }

public class GetAllInvoicesHandler : IRequestHandler<GetAllInvoicesQuery, PagedResponse<InvoiceDto>>
{ private readonly IBillingRepository _repo; public GetAllInvoicesHandler(IBillingRepository repo) => _repo=repo; public async Task<PagedResponse<InvoiceDto>> Handle(GetAllInvoicesQuery req, CancellationToken ct) { var (items,total)=await _repo.GetAllInvoicesAsync(req.Page,req.PageSize,req.Status,req.CustomerId); return PagedResponse<InvoiceDto>.Create(items.Select(BillingMapper.MapToDto).ToList(),req.Page,req.PageSize,total); } }
