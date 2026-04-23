using BillingService.Domain.Enums;
using Shared.Common.BaseEntities;

namespace BillingService.Domain.Entities;

public class Invoice : AuditableEntity
{
    public string InvoiceNumber { get; set; } = string.Empty;
    public string TrackingNumber { get; set; } = string.Empty;
    public Guid CustomerId { get; set; }
    public string CustomerEmail { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    // Cargo & service info (for formula transparency)
    public string CargoType { get; set; } = string.Empty;
    public string ServiceType { get; set; } = string.Empty;
    public decimal WeightKg { get; set; }
    // Auto-calculated breakdown
    public decimal BaseFreight { get; set; }
    public decimal FuelSurcharge { get; set; }
    public decimal CargoSurcharge { get; set; }
    public decimal InsuranceAmount { get; set; }
    public decimal HandlingFee { get; set; } = 50m;
    public decimal TaxAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; } = 0;
    public decimal BalanceAmount => TotalAmount - PaidAmount;
    public InvoiceStatus Status { get; set; } = InvoiceStatus.Draft;
    public DateTime InvoiceDate { get; set; } = DateTime.UtcNow;
    public DateTime DueDate { get; set; }
    public string Notes { get; set; } = string.Empty;
    public List<Payment> Payments { get; set; } = new();
}
