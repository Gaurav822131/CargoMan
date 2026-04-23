using Shared.Common.BaseEntities;

namespace CustomerService.Domain.Entities;

public class Customer : AuditableEntity
{
    public string CustomerCode { get; set; } = string.Empty;
    public string CompanyName { get; set; } = string.Empty;
    public string ContactPerson { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string AlternatePhone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;
    public string PostalCode { get; set; } = string.Empty;
    public string TaxId { get; set; } = string.Empty;
    public string CustomerType { get; set; } = "Individual";
    public decimal CreditLimit { get; set; } = 0;
    public string PaymentTerms { get; set; } = "Net30";
    public bool IsActive { get; set; } = true;
    public string Notes { get; set; } = string.Empty;
    public int TotalShipments { get; set; } = 0;
    public decimal TotalSpent { get; set; } = 0;
}
