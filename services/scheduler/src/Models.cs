namespace ReplyDesk.Scheduler;

public sealed record DueCampaign(Guid Id, Guid WorkspaceId, string Subject, string BodyHtml);

public sealed record Delivery(long Id, Guid ContactId, string Email, int Attempts);

public sealed class SchedulerOptions
{
    public int PollSeconds { get; set; } = 15;
    public int MaxAttempts { get; set; } = 3;
}
