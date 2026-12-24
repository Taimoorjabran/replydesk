namespace ReplyDesk.Scheduler;

public interface ICampaignRepository
{
    /// <summary>Atomically claims scheduled campaigns whose time has come (status scheduled → sending).</summary>
    Task<IReadOnlyList<DueCampaign>> ClaimDueAsync(DateTimeOffset now, CancellationToken ct);
    Task<IReadOnlyList<Delivery>> PendingDeliveriesAsync(Guid campaignId, int maxAttempts, CancellationToken ct);
    Task MarkDeliveryAsync(long deliveryId, bool success, string? error, CancellationToken ct);
    Task CompleteCampaignAsync(Guid campaignId, CancellationToken ct);
}

public interface IEmailSender
{
    Task SendAsync(string to, string subject, string html, CancellationToken ct);
}

/// <summary>Development sender: logs instead of emailing. Swap for a Resend implementation.</summary>
public sealed class ConsoleEmailSender(ILogger<ConsoleEmailSender> log) : IEmailSender
{
    public Task SendAsync(string to, string subject, string html, CancellationToken ct)
    {
        log.LogInformation("Email to {To}: {Subject}", to, subject);
        return Task.CompletedTask;
    }
}
