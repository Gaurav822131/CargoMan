using FleetService.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Shared.Common.BaseEntities;

namespace FleetService.Infrastructure.Persistence;

public class FleetDbContext : DbContext
{
    public FleetDbContext(DbContextOptions<FleetDbContext> options) : base(options) { }
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<VehicleLocation> VehicleLocations => Set<VehicleLocation>();

    protected override void OnModelCreating(ModelBuilder m)
    {
        base.OnModelCreating(m);
        m.Entity<Vehicle>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.RegistrationNumber).IsUnique();
            e.Property(x => x.RegistrationNumber).IsRequired().HasMaxLength(20);
            e.Property(x => x.Make).IsRequired().HasMaxLength(50);
            e.Property(x => x.Model).IsRequired().HasMaxLength(50);
            e.Property(x => x.CapacityKg).HasColumnType("decimal(10,2)");
            e.Property(x => x.CapacityM3).HasColumnType("decimal(10,2)");
            e.Property(x => x.LastLatitude).HasColumnType("decimal(10,6)");
            e.Property(x => x.LastLongitude).HasColumnType("decimal(10,6)");
            e.Property(x => x.CurrentSpeedKmh).HasColumnType("decimal(6,2)");
            e.HasMany(x => x.LocationHistory).WithOne(x => x.Vehicle).HasForeignKey(x => x.VehicleId);
            e.HasQueryFilter(x => !x.IsDeleted);
        });
        m.Entity<VehicleLocation>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Latitude).HasColumnType("decimal(10,6)");
            e.Property(x => x.Longitude).HasColumnType("decimal(10,6)");
            e.Property(x => x.SpeedKmh).HasColumnType("decimal(6,2)");
        });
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
