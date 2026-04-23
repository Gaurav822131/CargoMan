using BillingService.Domain.Entities;
using BillingService.Domain.Enums;

namespace BillingService.Domain.Interfaces;

public interface IBillingRepository
{
    Task<Invoice?> GetInvoiceByIdAsync(Guid id);
    Task<Invoice?> GetInvoiceByNumberAsync(string invoiceNumber);
    Task<Invoice?> GetInvoiceByTrackingAsync(string trackingNumber);
    Task<(IEnumerable<Invoice> Items, int Total)> GetAllInvoicesAsync(int page, int pageSize, InvoiceStatus? status, Guid? customerId);
    Task<Invoice> AddInvoiceAsync(Invoice invoice);
    Task UpdateInvoiceAsync(Invoice invoice);
    Task<Payment> AddPaymentAsync(Payment payment);
    Task<string> GenerateInvoiceNumberAsync();
    // Cross-service: fetch shipment details from ShipmentDB
    Task<ShipmentInfoDto?> GetShipmentInfoAsync(string trackingNumber);
}

public class ShipmentInfoDto
{
    public Guid ShipmentId { get; set; }
    public Guid CustomerId { get; set; }
    public string CustomerEmail { get; set; } = string.Empty;
    public decimal FreightAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal WeightKg { get; set; }
    public int ServiceType { get; set; }
    public int CargoType { get; set; }
    public string Status { get; set; } = string.Empty;
}
