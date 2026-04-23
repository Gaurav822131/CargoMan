using CustomerService.Domain.Entities;
using CustomerService.Domain.Interfaces;
using CustomerService.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CustomerService.Infrastructure.Repositories;

public class CustomerRepository : ICustomerRepository
{
    private readonly CustomerDbContext _db;
    public CustomerRepository(CustomerDbContext db) => _db = db;

    public async Task<Customer?> GetByIdAsync(Guid id) => await _db.Customers.FirstOrDefaultAsync(c => c.Id == id);
    public async Task<Customer?> GetByEmailAsync(string email) => await _db.Customers.FirstOrDefaultAsync(c => c.Email == email.ToLower());
    public async Task<Customer?> GetByCodeAsync(string code) => await _db.Customers.FirstOrDefaultAsync(c => c.CustomerCode == code);
    public async Task<bool> ExistsAsync(string email) => await _db.Customers.AnyAsync(c => c.Email == email.ToLower());

    public async Task<(IEnumerable<Customer> Items, int Total)> GetAllAsync(int page, int pageSize, string? search)
    {
        var query = _db.Customers.AsQueryable();
        if (!string.IsNullOrEmpty(search))
            query = query.Where(c => c.CompanyName.Contains(search) || c.Email.Contains(search) || c.CustomerCode.Contains(search) || c.ContactPerson.Contains(search));
        var total = await query.CountAsync();
        var items = await query.OrderByDescending(c => c.CreatedAt).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();
        return (items, total);
    }

    public async Task<Customer> AddAsync(Customer customer)
    { await _db.Customers.AddAsync(customer); await _db.SaveChangesAsync(); return customer; }

    public async Task UpdateAsync(Customer customer)
    { _db.Customers.Update(customer); await _db.SaveChangesAsync(); }

    public async Task DeleteAsync(Guid id)
    {
        var c = await GetByIdAsync(id);
        if (c is null) return;
        c.IsDeleted = true; c.DeletedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
    }

    public async Task<string> GenerateCustomerCodeAsync()
    {
        var count = await _db.Customers.IgnoreQueryFilters().CountAsync();
        return "CUST-" + DateTime.UtcNow.Year + "-" + (count + 1).ToString("D4");
    }
}
