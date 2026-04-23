using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using ShipmentService.Domain.Interfaces;
using ShipmentService.Infrastructure.Persistence;
using ShipmentService.Infrastructure.Repositories;

namespace ShipmentService.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<ShipmentDbContext>(o => o.UseSqlServer(configuration.GetConnectionString("ShipmentDb"), b => b.MigrationsAssembly(typeof(ShipmentDbContext).Assembly.FullName)));
        services.AddScoped<IShipmentRepository, ShipmentRepository>();
        return services;
    }
}
