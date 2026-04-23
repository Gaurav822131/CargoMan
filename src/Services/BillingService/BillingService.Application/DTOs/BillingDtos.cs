using System.ComponentModel.DataAnnotations;
using BillingService.Domain.Enums;

namespace BillingService.Application.DTOs;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GENERATE INVOICE — Biller enters ONLY tracking number
// Customer name/email/amounts auto-fetched from ShipmentDB
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
public class GenerateInvoiceRequest
{
    [Required] public string TrackingNumber { get; set; } = string.Empty;
    public int PaymentTermsDays { get; set; } = 30;
    public string Notes { get; set; } = string.Empty;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// PAY — Customer enters ONLY tracking number + payment method
// Amount auto-fetched. Razorpay order created server-side.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
public class PayByTrackingRequest
{
    [Required] public string TrackingNumber { get; set; } = string.Empty;
    [Required] public PaymentMethod Method { get; set; }
    public string ReferenceNumber { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
}

// Razorpay order creation response
public class RazorpayOrderResponse
{
    public string RazorpayOrderId { get; set; } = string.Empty;
    public string InvoiceNumber { get; set; } = string.Empty;
    public string TrackingNumber { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "INR";
    public string RazorpayKeyId { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
}

// Razorpay payment verification (frontend sends this after payment)
public class RazorpayVerifyRequest
{
    [Required] public string TrackingNumber { get; set; } = string.Empty;
    [Required] public string RazorpayOrderId { get; set; } = string.Empty;
    [Required] public string RazorpayPaymentId { get; set; } = string.Empty;
    [Required] public string RazorpaySignature { get; set; } = string.Empty;
}

public class RecordPaymentRequest
{
    [Required] public Guid InvoiceId { get; set; }
    [Required][Range(0.01,double.MaxValue)] public decimal Amount { get; set; }
    [Required] public PaymentMethod Method { get; set; }
    public string ReferenceNumber { get; set; } = string.Empty;
    public DateTime PaymentDate { get; set; } = DateTime.UtcNow;
    public string Notes { get; set; } = string.Empty;
}

public class InvoiceDto
{
    public Guid Id { get; set; }
    public string InvoiceNumber { get; set; } = string.Empty;
    public string TrackingNumber { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public string CargoType { get; set; } = string.Empty;
    public string ServiceType { get; set; } = string.Empty;
    public decimal WeightKg { get; set; }
    public decimal BaseFreight { get; set; }
    public decimal FuelSurcharge { get; set; }
    public decimal CargoSurcharge { get; set; }
    public decimal InsuranceAmount { get; set; }
    public decimal HandlingFee { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal BalanceAmount { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime InvoiceDate { get; set; }
    public DateTime DueDate { get; set; }
    public string Notes { get; set; } = string.Empty;
    public List<PaymentDto> Payments { get; set; } = new();
    public InvoiceBreakdownDto Breakdown { get; set; } = new();
}

public class InvoiceBreakdownDto
{
    public decimal BaseFreight { get; set; }
    public decimal FuelSurcharge { get; set; }
    public decimal CargoSurcharge { get; set; }
    public decimal InsuranceAmount { get; set; }
    public decimal HandlingFee { get; set; }
    public decimal Subtotal { get; set; }
    public decimal TaxRate { get; set; } = 18;
    public decimal TaxAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public string Formula { get; set; } = string.Empty;
}

public class PaymentDto
{
    public Guid Id { get; set; }
    public decimal Amount { get; set; }
    public string Method { get; set; } = string.Empty;
    public string ReferenceNumber { get; set; } = string.Empty;
    public DateTime PaymentDate { get; set; }
    public string RecordedByName { get; set; } = string.Empty;
}

// Enums for billing calculation
public enum CargoTypeForBilling { Standard=0, Fragile=1, Perishable=2, Hazardous=3, Valuable=4, Oversized=5 }
public enum ServiceTypeForBilling { Economy=0, Standard=1, Express=2, SameDay=3, International=4 }
