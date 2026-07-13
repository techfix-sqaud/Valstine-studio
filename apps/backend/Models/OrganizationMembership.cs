namespace ValstineStudio.Api.Models;

public enum OrganizationRole
{
    Owner,
    Admin,
    Member
}

public enum MembershipStatus
{
    Invited,
    Active,
    Removed
}

// A user's membership in one organization. A user on a Solo plan may hold several of
// these (one per org they've joined); a user on a Team plan is expected to hold exactly
// one — that constraint is enforced by application logic based on the org's plan tier,
// not by the schema, since the schema has to support both.
public class OrganizationMembership
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid OrganizationId { get; set; }
    public Organization Organization { get; set; } = null!;

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    public OrganizationRole Role { get; set; } = OrganizationRole.Member;
    public MembershipStatus Status { get; set; } = MembershipStatus.Active;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
