using FleetService.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace FleetService.Infrastructure;

public class FleetDbContextFactory : IDesignTimeDbContextFactory<FleetDbContext>
{
    public FleetDbContext CreateDbContext(string[] args)
    {
        var o = new DbContextOptionsBuilder<FleetDbContext>();
        o.UseSqlServer("Server=localhost\\SQLEXPRESS;Database=CargoCMS_Fleet;Trusted_Connection=True;TrustServerCertificate=True;");
        return new FleetDbContext(o.Options);
    }
}
