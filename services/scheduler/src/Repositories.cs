using Npgsql;

namespace ReplyDesk.Scheduler;

public sealed class PostgresCampaignRepository(string connectionString) : ICampaignRepository
{
    /// <summary>Converts a postgresql:// URL into an Npgsql connection string.</summary>
    public static string ToNpgsql(string url)
    {
        if (!url.StartsWith("postgres", StringComparison.OrdinalIgnoreCase)) return url;
        var uri = new Uri(url);
        var userInfo = uri.UserInfo.Split(':', 2);
        return new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.Port > 0 ? uri.Port : 5432,
            Username = Uri.UnescapeDataString(userInfo[0]),
            Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : null,
            Database = uri.AbsolutePath.TrimStart('/'),
        }.ConnectionString;
    }

    public async Task<IReadOnlyList<DueCampaign>> ClaimDueAsync(DateTimeOffset now, CancellationToken ct)
    {
        const string sql = """
            update public.campaigns set status = 'sending'
            where id in (
              select id from public.campaigns
              where status = 'scheduled' and scheduled_at <= @now
              for update skip locked
            )
            returning id, workspace_id, subject, body_html
            """;
        await using var conn = new NpgsqlConnection(connectionString);
        await conn.OpenAsync(ct);
        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("now", now);
        var list = new List<DueCampaign>();
        await using var r = await cmd.ExecuteReaderAsync(ct);
        while (await r.ReadAsync(ct))
            list.Add(new DueCampaign(r.GetGuid(0), r.GetGuid(1), r.GetString(2), r.GetString(3)));
        return list;
    }

    public async Task<IReadOnlyList<Delivery>> PendingDeliveriesAsync(Guid campaignId, int maxAttempts, CancellationToken ct)
    {
        const string sql = """
            select d.id, d.contact_id, c.email, d.attempts
            from public.campaign_deliveries d
            join public.contacts c on c.id = d.contact_id
            where d.campaign_id = @id and d.status in ('queued', 'failed')
              and d.attempts < @max and c.email is not null
            """;
        await using var conn = new NpgsqlConnection(connectionString);
        await conn.OpenAsync(ct);
        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("id", campaignId);
        cmd.Parameters.AddWithValue("max", maxAttempts);
        var list = new List<Delivery>();
        await using var r = await cmd.ExecuteReaderAsync(ct);
        while (await r.ReadAsync(ct))
            list.Add(new Delivery(r.GetInt64(0), r.GetGuid(1), r.GetString(2), r.GetInt32(3)));
        return list;
    }

    public async Task MarkDeliveryAsync(long deliveryId, bool success, string? error, CancellationToken ct)
    {
        const string sql = """
            update public.campaign_deliveries
            set status = @status, attempts = attempts + 1, error = @error, updated_at = now()
            where id = @id
            """;
        await using var conn = new NpgsqlConnection(connectionString);
        await conn.OpenAsync(ct);
        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("status", success ? "sent" : "failed");
        cmd.Parameters.AddWithValue("error", (object?)error ?? DBNull.Value);
        cmd.Parameters.AddWithValue("id", deliveryId);
        await cmd.ExecuteNonQueryAsync(ct);
    }

    public async Task CompleteCampaignAsync(Guid campaignId, CancellationToken ct)
    {
        const string sql = "update public.campaigns set status = 'sent', sent_at = now() where id = @id";
        await using var conn = new NpgsqlConnection(connectionString);
        await conn.OpenAsync(ct);
        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("id", campaignId);
        await cmd.ExecuteNonQueryAsync(ct);
    }
}

/// <summary>Used when DATABASE_URL is not set, and in tests.</summary>
public sealed class InMemoryCampaignRepository : ICampaignRepository
{
    public List<(DueCampaign Campaign, DateTimeOffset ScheduledAt, string Status)> Campaigns { get; } = [];
    public List<(Guid CampaignId, Delivery Delivery, string Status)> Deliveries { get; } = [];

    public Task<IReadOnlyList<DueCampaign>> ClaimDueAsync(DateTimeOffset now, CancellationToken ct)
    {
        var due = new List<DueCampaign>();
        for (var i = 0; i < Campaigns.Count; i++)
        {
            var c = Campaigns[i];
            if (c.Status == "scheduled" && c.ScheduledAt <= now)
            {
                Campaigns[i] = c with { Status = "sending" };
                due.Add(c.Campaign);
            }
        }
        return Task.FromResult<IReadOnlyList<DueCampaign>>(due);
    }

    public Task<IReadOnlyList<Delivery>> PendingDeliveriesAsync(Guid campaignId, int maxAttempts, CancellationToken ct) =>
        Task.FromResult<IReadOnlyList<Delivery>>(Deliveries
            .Where(d => d.CampaignId == campaignId && d.Status is "queued" or "failed" && d.Delivery.Attempts < maxAttempts)
            .Select(d => d.Delivery).ToList());

    public Task MarkDeliveryAsync(long deliveryId, bool success, string? error, CancellationToken ct)
    {
        var i = Deliveries.FindIndex(d => d.Delivery.Id == deliveryId);
        var d = Deliveries[i];
        Deliveries[i] = (d.CampaignId, d.Delivery with { Attempts = d.Delivery.Attempts + 1 }, success ? "sent" : "failed");
        return Task.CompletedTask;
    }

    public Task CompleteCampaignAsync(Guid campaignId, CancellationToken ct)
    {
        var i = Campaigns.FindIndex(c => c.Campaign.Id == campaignId);
        Campaigns[i] = Campaigns[i] with { Status = "sent" };
        return Task.CompletedTask;
    }
}
