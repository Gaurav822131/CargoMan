namespace Shared.Common.Helpers;
public class PaginationHelper
{
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public int Skip => (PageNumber - 1) * PageSize;
    public int Take => PageSize;
    public PaginationHelper() { }
    public PaginationHelper(int pageNumber, int pageSize)
    {
        PageNumber = pageNumber < 1 ? 1 : pageNumber;
        PageSize = pageSize < 1 ? 10 : pageSize > 100 ? 100 : pageSize;
    }
}
