using CustomerService.Domain.Interfaces;
using CustomerService.Infrastructure.Persistence;
using CustomerService.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace CustomerService.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<CustomerDbContext>(options =>
            options.UseSqlServer(configuration.GetConnectionString("CustomerDb"),
                b => b.MigrationsAssembly(typeof(CustomerDbContext).Assembly.FullName)));
        services.AddScoped<ICustomerRepository, CustomerRepository>();
        return services;
    }
}
