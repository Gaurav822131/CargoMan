namespace Shared.Common.Wrappers;
public class ApiResponse<T>
{
    public bool Succeeded { get; set; }
    public string Message { get; set; } = string.Empty;
    public T? Data { get; set; }
    public List<string> Errors { get; set; } = new();
    public static ApiResponse<T> Success(T data, string message = "")
        => new() { Succeeded = true, Data = data, Message = message };
    public static ApiResponse<T> Failure(string message, List<string>? errors = null)
        => new() { Succeeded = false, Message = message, Errors = errors ?? new() };
}
public class PagedResponse<T> : ApiResponse<List<T>>
{
    public int PageNumber { get; set; }
    public int PageSize { get; set; }
    public int TotalPages { get; set; }
    public int TotalRecords { get; set; }
    public bool HasNextPage => PageNumber < TotalPages;
    public bool HasPreviousPage => PageNumber > 1;
    public static PagedResponse<T> Create(List<T> data, int pageNumber, int pageSize, int totalRecords)
    {
        return new PagedResponse<T>
        {
            Succeeded = true, Data = data, PageNumber = pageNumber,
            PageSize = pageSize, TotalRecords = totalRecords,
            TotalPages = (int)Math.Ceiling(totalRecords / (double)pageSize)
        };
    }
}
