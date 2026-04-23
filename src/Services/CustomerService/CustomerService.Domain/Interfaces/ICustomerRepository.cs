using CustomerService.Domain.Entities;

namespace CustomerService.Domain.Interfaces;

public interface ICustomerRepository
{
    Task<Customer?> GetByIdAsync(Guid id);
    Task<Customer?> GetByEmailAsync(string email);
    Task<Customer?> GetByCodeAsync(string code);
    Task<(IEnumerable<Customer> Items, int Total)> GetAllAsync(int page, int pageSize, string? search);
    Task<Customer> AddAsync(Customer customer);
    Task UpdateAsync(Customer customer);
    Task DeleteAsync(Guid id);
    Task<bool> ExistsAsync(string email);
    Task<string> GenerateCustomerCodeAsync();
}
