namespace ValstineStudio.Api.Models;

// OrganizationId/ActorUserId are nullable so platform-level events (e.g. an anonymous
// signup) can be recorded, and so the row survives org/user deletion for the audit
// trail rather than being cascaded away.
public class AuditLog
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid? OrganizationId { get; set; }
    public Organization? Organization { get; set; }

    public Guid? ActorUserId { get; set; }
    public User? ActorUser { get; set; }

    public required string Action { get; set; }
    public string? EntityType { get; set; }
    public Guid? EntityId { get; set; }
    public string? Metadata { get; set; }
    public string? IpAddress { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
