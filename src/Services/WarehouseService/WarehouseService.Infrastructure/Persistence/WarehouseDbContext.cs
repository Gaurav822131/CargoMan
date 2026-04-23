using Microsoft.EntityFrameworkCore;
using Shared.Common.BaseEntities;
using WarehouseService.Domain.Entities;

namespace WarehouseService.Infrastructure.Persistence;

public class WarehouseDbContext : DbContext
{
    public WarehouseDbContext(DbContextOptions<WarehouseDbContext> options) : base(options) { }
    public DbSet<WarehouseBin> Bins => Set<WarehouseBin>();
    public DbSet<WarehouseReceipt> Receipts => Set<WarehouseReceipt>();
    protected override void OnModelCreating(ModelBuilder m)
    {
        base.OnModelCreating(m);
        m.Entity<WarehouseBin>(e => { e.HasKey(x=>x.Id); e.HasIndex(x=>x.BinCode).IsUnique(); e.Property(x=>x.MaxWeightKg).HasColumnType("decimal(10,2)"); e.Property(x=>x.MaxVolumeM3).HasColumnType("decimal(10,2)"); e.HasQueryFilter(x=>!x.IsDeleted); });
        m.Entity<WarehouseReceipt>(e => { e.HasKey(x=>x.Id); e.HasQueryFilter(x=>!x.IsDeleted); });
    }
    public override Task<int> SaveChangesAsync(CancellationToken ct=default) { foreach(var e in ChangeTracker.Entries<AuditableEntity>()) { if(e.State==EntityState.Added) e.Entity.CreatedAt=DateTime.UtcNow; if(e.State==EntityState.Modified) e.Entity.UpdatedAt=DateTime.UtcNow; } return base.SaveChangesAsync(ct); }
}
