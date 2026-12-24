using Microsoft.Extensions.Options;

namespace ReplyDesk.Scheduler;

public sealed class CampaignProcessor(
    ICampaignRepository repo,
    IEmailSender sender,
    IOptions<SchedulerOptions> options,
    ILogger<CampaignProcessor> log)
{
    /// <summary>Runs one pass: claims due campaigns and sends their pending deliveries.</summary>
    public async Task<int> RunOnceAsync(DateTimeOffset now, CancellationToken ct)
    {
        var sent = 0;
        foreach (var campaign in await repo.ClaimDueAsync(now, ct))
        {
            var pending = await repo.PendingDeliveriesAsync(campaign.Id, options.Value.MaxAttempts, ct);
            foreach (var d in pending)
            {
                try
                {
                    await sender.SendAsync(d.Email, campaign.Subject, campaign.BodyHtml, ct);
                    await repo.MarkDeliveryAsync(d.Id, success: true, error: null, ct);
                    sent++;
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    log.LogWarning(ex, "Delivery {Id} failed (attempt {Attempt})", d.Id, d.Attempts + 1);
                    await repo.MarkDeliveryAsync(d.Id, success: false, error: ex.Message, ct);
                }
            }
            await repo.CompleteCampaignAsync(campaign.Id, ct);
        }
        return sent;
    }
}

public sealed class CampaignWorker(CampaignProcessor processor, IOptions<SchedulerOptions> options, ILogger<CampaignWorker> log)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(options.Value.PollSeconds));
        do
        {
            try
            {
                var sent = await processor.RunOnceAsync(DateTimeOffset.UtcNow, stoppingToken);
                if (sent > 0) log.LogInformation("Sent {Count} emails", sent);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                log.LogError(ex, "Scheduler pass failed");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
