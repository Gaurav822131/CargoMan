using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using WarehouseService.Infrastructure.Persistence;

namespace WarehouseService.Infrastructure;

public class WarehouseDbContextFactory : IDesignTimeDbContextFactory<WarehouseDbContext>
{ public WarehouseDbContext CreateDbContext(string[] args) { var o=new DbContextOptionsBuilder<WarehouseDbContext>(); o.UseSqlServer("Server=localhost\\SQLEXPRESS;Database=CargoCMS_Warehouse;Trusted_Connection=True;TrustServerCertificate=True;"); return new WarehouseDbContext(o.Options); } }
