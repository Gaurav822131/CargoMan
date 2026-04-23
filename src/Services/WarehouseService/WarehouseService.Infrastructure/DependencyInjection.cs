using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using WarehouseService.Domain.Interfaces;
using WarehouseService.Infrastructure.Persistence;
using WarehouseService.Infrastructure.Repositories;

namespace WarehouseService.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    { services.AddDbContext<WarehouseDbContext>(o=>o.UseSqlServer(config.GetConnectionString("WarehouseDb"),b=>b.MigrationsAssembly(typeof(WarehouseDbContext).Assembly.FullName))); services.AddScoped<IWarehouseRepository,WarehouseRepository>(); return services; }
}
