namespace ValstineStudio.Api.Models;

// A metered usage event for an organization (e.g. query executions, storage bytes,
// API calls). MetricName is a free-form string rather than an enum so new metrics can
// be added without a migration.
public class UsageRecord
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid OrganizationId { get; set; }
    public Organization Organization { get; set; } = null!;

    public Guid? UserId { get; set; }
    public User? User { get; set; }

    public required string MetricName { get; set; }
    public decimal Quantity { get; set; }
    public DateTime RecordedAt { get; set; } = DateTime.UtcNow;
}
