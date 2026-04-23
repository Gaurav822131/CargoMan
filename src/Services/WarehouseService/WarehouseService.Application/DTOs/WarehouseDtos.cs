using System.ComponentModel.DataAnnotations;
using WarehouseService.Domain.Enums;

namespace WarehouseService.Application.DTOs;

public class CreateBinRequest
{
    [Required] public string BinCode { get; set; } = string.Empty;
    [Required] public string Zone { get; set; } = string.Empty;
    [Required] public string Row { get; set; } = string.Empty;
    [Required] public string Level { get; set; } = string.Empty;
    public decimal MaxWeightKg { get; set; } = 1000;
    public decimal MaxVolumeM3 { get; set; } = 10;
    public string Notes { get; set; } = string.Empty;
}

public class ReceiveCargoRequest
{
    [Required] public string TrackingNumber { get; set; } = string.Empty;
    [Required] public Guid BinId { get; set; }
    public CargoCondition Condition { get; set; } = CargoCondition.Good;
    public string Remarks { get; set; } = string.Empty;
}

public class ReleaseCargoRequest
{
    [Required] public string TrackingNumber { get; set; } = string.Empty;
    public string Remarks { get; set; } = string.Empty;
}

public class BinDto
{
    public Guid Id { get; set; }
    public string BinCode { get; set; } = string.Empty;
    public string Zone { get; set; } = string.Empty;
    public string Row { get; set; } = string.Empty;
    public string Level { get; set; } = string.Empty;
    public decimal MaxWeightKg { get; set; }
    public decimal MaxVolumeM3 { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? CurrentTrackingNumber { get; set; }
    public string Notes { get; set; } = string.Empty;
}

public class ReceiptDto
{
    public Guid Id { get; set; }
    public string TrackingNumber { get; set; } = string.Empty;
    public string BinCode { get; set; } = string.Empty;
    public string ReceivedByName { get; set; } = string.Empty;
    public string Condition { get; set; } = string.Empty;
    public string Remarks { get; set; } = string.Empty;
    public bool IsDamageReportCreated { get; set; }
    public DateTime ReceivedAt { get; set; }
    public DateTime? ReleasedAt { get; set; }
}

public class InventoryItemDto
{
    public string BinCode { get; set; } = string.Empty;
    public string Zone { get; set; } = string.Empty;
    public string Row { get; set; } = string.Empty;
    public string Level { get; set; } = string.Empty;
    public string TrackingNumber { get; set; } = string.Empty;
    public string Condition { get; set; } = string.Empty;
    public string ReceivedByName { get; set; } = string.Empty;
    public DateTime ReceivedAt { get; set; }
    public bool IsDamageReportCreated { get; set; }
}
