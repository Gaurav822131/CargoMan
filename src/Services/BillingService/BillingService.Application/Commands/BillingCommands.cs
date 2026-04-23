using BillingService.Application.DTOs;
using MediatR;
using Shared.Common.Wrappers;

namespace BillingService.Application.Commands;

public record GenerateInvoiceCommand(GenerateInvoiceRequest Request) : IRequest<ApiResponse<InvoiceDto>>;
public record GetInvoiceForPaymentCommand(string TrackingNumber) : IRequest<ApiResponse<RazorpayOrderResponse>>;
public record VerifyRazorpayPaymentCommand(RazorpayVerifyRequest Request, string PaidByName) : IRequest<ApiResponse<InvoiceDto>>;
public record PayByTrackingCommand(PayByTrackingRequest Request, string RecordedByName) : IRequest<ApiResponse<InvoiceDto>>;
public record RecordPaymentCommand(RecordPaymentRequest Request, string RecordedByName) : IRequest<ApiResponse<InvoiceDto>>;
public record CancelInvoiceCommand(Guid InvoiceId, string Reason) : IRequest<ApiResponse<string>>;
