using BillingService.Domain.Enums;
using Shared.Common.BaseEntities;

namespace BillingService.Domain.Entities;

public class Payment : AuditableEntity
{
    public Guid InvoiceId { get; set; }
    public string InvoiceNumber { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public PaymentMethod Method { get; set; }
    public string ReferenceNumber { get; set; } = string.Empty;
    public DateTime PaymentDate { get; set; } = DateTime.UtcNow;
    public string RecordedByName { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public Invoice Invoice { get; set; } = null!;
}
