using BillingService.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Shared.Common.BaseEntities;

namespace BillingService.Infrastructure.Persistence;

public class BillingDbContext : DbContext
{
    public BillingDbContext(DbContextOptions<BillingDbContext> options) : base(options) { }
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<Payment> Payments => Set<Payment>();
    protected override void OnModelCreating(ModelBuilder m)
    {
        base.OnModelCreating(m);
        m.Entity<Invoice>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.InvoiceNumber).IsUnique();
            e.Property(x => x.WeightKg).HasColumnType("decimal(10,2)");
            e.Property(x => x.BaseFreight).HasColumnType("decimal(18,2)");
            e.Property(x => x.FuelSurcharge).HasColumnType("decimal(18,2)");
            e.Property(x => x.CargoSurcharge).HasColumnType("decimal(18,2)");
            e.Property(x => x.InsuranceAmount).HasColumnType("decimal(18,2)");
            e.Property(x => x.HandlingFee).HasColumnType("decimal(18,2)");
            e.Property(x => x.TaxAmount).HasColumnType("decimal(18,2)");
            e.Property(x => x.TotalAmount).HasColumnType("decimal(18,2)");
            e.Property(x => x.PaidAmount).HasColumnType("decimal(18,2)");
            e.Ignore(x => x.BalanceAmount);
            e.HasMany(x => x.Payments).WithOne(x => x.Invoice).HasForeignKey(x => x.InvoiceId);
            e.HasQueryFilter(x => !x.IsDeleted);
        });
        m.Entity<Payment>(e => { e.HasKey(x => x.Id); e.Property(x => x.Amount).HasColumnType("decimal(18,2)"); e.HasQueryFilter(x => !x.IsDeleted); });
    }
    public override Task<int> SaveChangesAsync(CancellationToken ct = default)
    { foreach(var e in ChangeTracker.Entries<AuditableEntity>()) { if(e.State==EntityState.Added) e.Entity.CreatedAt=DateTime.UtcNow; if(e.State==EntityState.Modified) e.Entity.UpdatedAt=DateTime.UtcNow; } return base.SaveChangesAsync(ct); }
}
