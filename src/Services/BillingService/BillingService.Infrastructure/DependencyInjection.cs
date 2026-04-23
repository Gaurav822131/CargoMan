using BillingService.Domain.Interfaces;
using BillingService.Infrastructure.Persistence;
using BillingService.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
namespace BillingService.Infrastructure;
public static class DependencyInjection { public static IServiceCollection AddInfrastructure(this IServiceCollection s, IConfiguration c) { s.AddDbContext<BillingDbContext>(o=>o.UseSqlServer(c.GetConnectionString("BillingDb"),b=>b.MigrationsAssembly(typeof(BillingDbContext).Assembly.FullName))); s.AddScoped<IBillingRepository,BillingRepository>(); return s; } }
