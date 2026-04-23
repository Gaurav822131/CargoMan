using Microsoft.EntityFrameworkCore;
using Shared.Common.BaseEntities;
using ShipmentService.Domain.Entities;

namespace ShipmentService.Infrastructure.Persistence;

public class ShipmentDbContext : DbContext
{
    public ShipmentDbContext(DbContextOptions<ShipmentDbContext> options) : base(options) { }
    public DbSet<Shipment> Shipments => Set<Shipment>();
    public DbSet<ShipmentTracking> ShipmentTrackings => Set<ShipmentTracking>();

    protected override void OnModelCreating(ModelBuilder m)
    {
        base.OnModelCreating(m);
        m.Entity<Shipment>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.TrackingNumber).IsUnique();
            e.Property(x => x.TrackingNumber).IsRequired().HasMaxLength(30);
            e.Property(x => x.FreightAmount).HasColumnType("decimal(18,2)");
            e.Property(x => x.TaxAmount).HasColumnType("decimal(18,2)");
            e.Property(x => x.TotalAmount).HasColumnType("decimal(18,2)");
            e.Property(x => x.DeclaredValue).HasColumnType("decimal(18,2)");
            e.Property(x => x.WeightKg).HasColumnType("decimal(10,2)");
            e.Property(x => x.VolumeM3).HasColumnType("decimal(10,2)");
            e.HasMany(x => x.TrackingHistory).WithOne(x => x.Shipment).HasForeignKey(x => x.ShipmentId);
            e.HasQueryFilter(x => !x.IsDeleted);
        });
        m.Entity<ShipmentTracking>(e => { e.HasKey(x => x.Id); });
    }

    public override Task<int> SaveChangesAsync(CancellationToken ct = default)
    {
        foreach (var e in ChangeTracker.Entries<AuditableEntity>())
        {
            if (e.State == EntityState.Added) e.Entity.CreatedAt = DateTime.UtcNow;
            if (e.State == EntityState.Modified) e.Entity.UpdatedAt = DateTime.UtcNow;
        }
        return base.SaveChangesAsync(ct);
    }
}
