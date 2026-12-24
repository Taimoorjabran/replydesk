namespace ReplyDesk.Scheduler;

/// <summary>Exponential backoff with a cap: 30s, 60s, 120s ... up to 30 minutes.</summary>
public static class RetryPolicy
{
    private static readonly TimeSpan Base = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan Max = TimeSpan.FromMinutes(30);

    public static TimeSpan DelayFor(int attempt)
    {
        if (attempt < 1) throw new ArgumentOutOfRangeException(nameof(attempt));
        var seconds = Base.TotalSeconds * Math.Pow(2, attempt - 1);
        return seconds >= Max.TotalSeconds ? Max : TimeSpan.FromSeconds(seconds);
    }

    public static bool ShouldRetry(int attempts, int maxAttempts) => attempts < maxAttempts;
}
