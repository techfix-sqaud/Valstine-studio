namespace ValstineStudio.Api.Models;

public enum LicenseStatus
{
    Unassigned,
    Active,
    Revoked
}

// One row per paid seat on a Subscription. SeatsTotal on the Subscription is the seat
// count purchased; the count of non-Revoked Licenses is the seat count issued.
public class License
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid SubscriptionId { get; set; }
    public Subscription Subscription { get; set; } = null!;

    public Guid? AssignedUserId { get; set; }
    public User? AssignedUser { get; set; }

    public LicenseStatus Status { get; set; } = LicenseStatus.Unassigned;
    public DateTime? AssignedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
