namespace Shared.Common.BaseEntities;
public abstract class BaseEntity
{
    public Guid Id { get; protected set; } = Guid.NewGuid();
}
