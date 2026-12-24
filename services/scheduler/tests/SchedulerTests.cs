using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using ReplyDesk.Scheduler;

namespace ReplyDesk.Scheduler.Tests;

public class RetryPolicyTests
{
    [Theory]
    [InlineData(1, 30)]
    [InlineData(2, 60)]
    [InlineData(3, 120)]
    [InlineData(20, 1800)]
    public void Backoff_doubles_and_caps_at_30_minutes(int attempt, int expectedSeconds) =>
        Assert.Equal(TimeSpan.FromSeconds(expectedSeconds), RetryPolicy.DelayFor(attempt));

    [Fact]
    public void Stops_retrying_at_max_attempts()
    {
        Assert.True(RetryPolicy.ShouldRetry(2, 3));
        Assert.False(RetryPolicy.ShouldRetry(3, 3));
    }
}

public class CampaignProcessorTests
{
    private sealed class FlakySender(string failFor) : IEmailSender
    {
        public List<string> Sent { get; } = [];
        public Task SendAsync(string to, string subject, string html, CancellationToken ct)
        {
            if (to == failFor) throw new InvalidOperationException("mailbox unavailable");
            Sent.Add(to);
            return Task.CompletedTask;
        }
    }

    [Fact]
    public async Task Sends_due_campaigns_and_records_failures()
    {
        var now = DateTimeOffset.UtcNow;
        var repo = new InMemoryCampaignRepository();
        var due = new DueCampaign(Guid.NewGuid(), Guid.NewGuid(), "Hello", "<p>Hi</p>");
        var later = new DueCampaign(Guid.NewGuid(), Guid.NewGuid(), "Later", "<p>Later</p>");
        repo.Campaigns.Add((due, now.AddMinutes(-1), "scheduled"));
        repo.Campaigns.Add((later, now.AddHours(1), "scheduled"));
        repo.Deliveries.Add((due.Id, new Delivery(1, Guid.NewGuid(), "a@example.com", 0), "queued"));
        repo.Deliveries.Add((due.Id, new Delivery(2, Guid.NewGuid(), "bad@example.com", 0), "queued"));

        var sender = new FlakySender(failFor: "bad@example.com");
        var processor = new CampaignProcessor(
            repo, sender, Options.Create(new SchedulerOptions()), NullLogger<CampaignProcessor>.Instance);

        var sent = await processor.RunOnceAsync(now, CancellationToken.None);

        Assert.Equal(1, sent);
        Assert.Equal(["a@example.com"], sender.Sent);
        Assert.Equal("failed", repo.Deliveries.Single(d => d.Delivery.Id == 2).Status);
        Assert.Equal("sent", repo.Campaigns.Single(c => c.Campaign.Id == due.Id).Status);
        Assert.Equal("scheduled", repo.Campaigns.Single(c => c.Campaign.Id == later.Id).Status);
    }
}
