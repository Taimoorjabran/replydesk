using ReplyDesk.Scheduler;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<SchedulerOptions>(builder.Configuration.GetSection("Scheduler"));
builder.Services.AddSingleton<ICampaignRepository>(sp =>
{
    var cs = builder.Configuration["DATABASE_URL"];
    return string.IsNullOrWhiteSpace(cs)
        ? new InMemoryCampaignRepository()
        : new PostgresCampaignRepository(PostgresCampaignRepository.ToNpgsql(cs));
});
builder.Services.AddSingleton<IEmailSender, ConsoleEmailSender>();
builder.Services.AddSingleton<CampaignProcessor>();
builder.Services.AddHostedService<CampaignWorker>();

var app = builder.Build();

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

app.Run();

public partial class Program;
