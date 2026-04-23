using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using ShipmentService.Infrastructure.Persistence;

namespace ShipmentService.Infrastructure;

public class ShipmentDbContextFactory : IDesignTimeDbContextFactory<ShipmentDbContext>
{
    public ShipmentDbContext CreateDbContext(string[] args)
    {
        var o = new DbContextOptionsBuilder<ShipmentDbContext>();
        o.UseSqlServer("Server=localhost\\SQLEXPRESS;Database=CargoCMS_Shipment;Trusted_Connection=True;TrustServerCertificate=True;");
        return new ShipmentDbContext(o.Options);
    }
}
