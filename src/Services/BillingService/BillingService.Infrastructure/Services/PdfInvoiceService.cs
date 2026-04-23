using BillingService.Domain.Entities;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace BillingService.Infrastructure.Services;

public class PdfInvoiceService
{
    public byte[] GenerateInvoicePdf(Invoice invoice)
    {
        QuestPDF.Settings.License = LicenseType.Community;
        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(40);
                page.DefaultTextStyle(x => x.FontSize(10));

                page.Header().Column(col =>
                {
                    col.Item().Row(row =>
                    {
                        row.RelativeItem().Column(c =>
                        {
                            c.Item().Text("CargoCMS").FontSize(24).Bold().FontColor("#1a5276");
                            c.Item().Text("Enterprise Cargo Management System").FontSize(10).FontColor("#666666");
                        });
                        row.ConstantItem(150).Column(c =>
                        {
                            c.Item().AlignRight().Text("TAX INVOICE").FontSize(18).Bold().FontColor("#1a5276");
                            c.Item().AlignRight().Text($"# {invoice.InvoiceNumber}").FontSize(11).Bold();
                        });
                    });
                    col.Item().PaddingTop(5).LineHorizontal(2).LineColor("#1a5276");
                });

                page.Content().PaddingTop(15).Column(col =>
                {
                    // Bill to
                    col.Item().Row(row =>
                    {
                        row.RelativeItem().Column(c =>
                        {
                            c.Item().Text("BILL TO").FontSize(9).Bold().FontColor("#888888");
                            c.Item().Text(invoice.CustomerName).FontSize(13).Bold();
                            c.Item().Text(invoice.CustomerEmail).FontColor("#555555");
                        });
                        row.ConstantItem(200).Column(c =>
                        {
                            c.Item().Text("INVOICE DETAILS").FontSize(9).Bold().FontColor("#888888");
                            c.Item().Text($"Tracking: {invoice.TrackingNumber}");
                            c.Item().Text($"Date: {invoice.InvoiceDate:dd MMM yyyy}");
                            c.Item().Text($"Due: {invoice.DueDate:dd MMM yyyy}").FontColor("#c0392b");
                            c.Item().Text($"Status: {invoice.Status}").Bold();
                        });
                    });

                    col.Item().PaddingTop(20).Table(table =>
                    {
                        table.ColumnsDefinition(cols => { cols.RelativeColumn(3); cols.RelativeColumn(1); cols.RelativeColumn(1); });
                        // Header
                        table.Header(h =>
                        {
                            h.Cell().Background("#1a5276").Padding(8).Text("Description").FontColor(Colors.White).Bold();
                            h.Cell().Background("#1a5276").Padding(8).AlignRight().Text("Details").FontColor(Colors.White).Bold();
                            h.Cell().Background("#1a5276").Padding(8).AlignRight().Text("Amount (₹)").FontColor(Colors.White).Bold();
                        });
                        // Rows
                        AddRow(table, "Base Freight", $"{invoice.ServiceType} Service", invoice.BaseFreight);
                        AddRow(table, "Fuel Surcharge", $"{invoice.WeightKg}kg", invoice.FuelSurcharge);
                        AddRow(table, "Cargo Surcharge", invoice.CargoType, invoice.CargoSurcharge);
                        AddRow(table, "Insurance", "0.5% of cargo value", invoice.InsuranceAmount);
                        AddRow(table, "Handling Fee", "Flat rate", invoice.HandlingFee);
                        // Subtotal
                        var subtotal=invoice.BaseFreight+invoice.FuelSurcharge+invoice.CargoSurcharge+invoice.InsuranceAmount+invoice.HandlingFee;
                        table.Cell().ColumnSpan(2).Background("#f2f3f4").Padding(8).AlignRight().Text("Subtotal").Bold();
                        table.Cell().Background("#f2f3f4").Padding(8).AlignRight().Text($"{subtotal:F2}").Bold();
                        table.Cell().ColumnSpan(2).Padding(8).AlignRight().Text("GST @ 18%");
                        table.Cell().Padding(8).AlignRight().Text($"{invoice.TaxAmount:F2}");
                    });

                    // Total box
                    col.Item().PaddingTop(5).AlignRight().Container().Width(250).Background("#1a5276").Padding(12).Row(row =>
                    {
                        row.RelativeItem().Text("TOTAL AMOUNT").FontColor(Colors.White).Bold().FontSize(13);
                        row.ConstantItem(100).AlignRight().Text($"₹{invoice.TotalAmount:F2}").FontColor(Colors.White).Bold().FontSize(13);
                    });

                    if(invoice.PaidAmount>0)
                    {
                        col.Item().PaddingTop(3).AlignRight().Container().Width(250).Background("#27ae60").Padding(8).Row(row =>
                        {
                            row.RelativeItem().Text("PAID").FontColor(Colors.White).Bold();
                            row.ConstantItem(100).AlignRight().Text($"₹{invoice.PaidAmount:F2}").FontColor(Colors.White).Bold();
                        });
                        if(invoice.BalanceAmount>0)
                        {
                            col.Item().PaddingTop(3).AlignRight().Container().Width(250).Background("#e74c3c").Padding(8).Row(row =>
                            {
                                row.RelativeItem().Text("BALANCE DUE").FontColor(Colors.White).Bold();
                                row.ConstantItem(100).AlignRight().Text($"₹{invoice.BalanceAmount:F2}").FontColor(Colors.White).Bold();
                            });
                        }
                    }

                    col.Item().PaddingTop(20).Text("Thank you for choosing CargoCMS!").FontColor("#555555").Italic();
                });

                page.Footer().AlignCenter().Text($"CargoCMS Invoice {invoice.InvoiceNumber} | Generated {DateTime.UtcNow:dd MMM yyyy HH:mm} UTC | This is a computer generated invoice").FontSize(8).FontColor("#999999");
            });
        });
        return document.GeneratePdf();
    }

    private static void AddRow(QuestPDF.Fluent.TableDescriptor table, string desc, string detail, decimal amount)
    {
        table.Cell().Padding(8).Text(desc);
        table.Cell().Padding(8).AlignRight().Text(detail).FontColor("#555555");
        table.Cell().Padding(8).AlignRight().Text(amount==0?"-":$"{amount:F2}");
    }
}
