using FleetService.Domain.Interfaces;
using FleetService.Infrastructure.Persistence;
using FleetService.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace FleetService.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<FleetDbContext>(o=>o.UseSqlServer(configuration.GetConnectionString("FleetDb"),b=>b.MigrationsAssembly(typeof(FleetDbContext).Assembly.FullName)));
        services.AddScoped<IVehicleRepository, VehicleRepository>();
        return services;
    }
}
