using HrmsConnector.Service.Cloud;
using HrmsConnector.Service.Storage;

namespace HrmsConnector.Service;

/// <summary>
/// Sends a heartbeat to HRMS on a fixed interval. It keeps running with no user logged in.
/// A revoked credential stops the heartbeats and is logged; the service keeps running and
/// checks again later, so a re-registration takes effect without a restart.
/// </summary>
public sealed class Worker(ILogger<Worker> logger, ConnectorStore store, HrmsClient client, IConfiguration config) : BackgroundService
{
    private static readonly TimeSpan NotRegisteredCheck = TimeSpan.FromMinutes(1);
    private static readonly TimeSpan RevokedCheck = TimeSpan.FromMinutes(10);
    private static readonly TimeSpan MaxBackoff = TimeSpan.FromMinutes(5);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var machine = Environment.MachineName;
        var version = Version();
        var backoff = TimeSpan.Zero;

        while (!stoppingToken.IsCancellationRequested)
        {
            var state = store.LoadState();
            var credential = store.LoadCredential();
            if (state is null || credential is null)
            {
                logger.LogWarning("Not registered yet. Run: open PeopleOS Connector and choose Register");
                await Delay(NotRegisteredCheck, stoppingToken);
                continue;
            }

            try
            {
                var baseUrl = HrmsClient.ValidateBaseUrl(state.HrmsBaseUrl, allowHttp: AllowHttp());
                var result = await client.HeartbeatAsync(baseUrl, credential, machine, version, stoppingToken);
                if (!result.Accepted)
                {
                    store.SaveStatus(new(DateTime.UtcNow, false, "HRMS refused this connector. It may have been revoked; register again."));
                    logger.LogError("HRMS refused this connector (revoked or unknown). Heartbeats stopped. Register again with a new token. Checking again in {Minutes} minutes.", RevokedCheck.TotalMinutes);
                    await Delay(RevokedCheck, stoppingToken);
                    continue;
                }
                backoff = TimeSpan.Zero;
                store.SaveStatus(new(DateTime.UtcNow, true, "Connected to HRMS."));
                logger.LogDebug("Heartbeat accepted by HRMS.");
                await Delay(IntervalFrom(result.HeartbeatIntervalSeconds), stoppingToken);
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or ArgumentException or InvalidOperationException)
            {
                if (stoppingToken.IsCancellationRequested) break;
                backoff = backoff == TimeSpan.Zero ? TimeSpan.FromSeconds(15) : Min(backoff * 2, MaxBackoff);
                store.SaveStatus(new(DateTime.UtcNow, false, "Could not reach HRMS. Retrying."));
                logger.LogWarning(ex, "Could not reach HRMS. Retrying in {Seconds} seconds.", backoff.TotalSeconds);
                await Delay(backoff, stoppingToken);
            }
        }
    }

    private bool AllowHttp() => config.GetValue("Connector:AllowHttpForTesting", false);

    private static string Version() =>
        typeof(Worker).Assembly.GetName().Version?.ToString(3) ?? "0.0.0";

    private static TimeSpan IntervalFrom(int seconds) => seconds > 0 ? TimeSpan.FromSeconds(seconds) : TimeSpan.FromSeconds(60);

    private static TimeSpan Min(TimeSpan a, TimeSpan b) => a < b ? a : b;

    private static async Task Delay(TimeSpan delay, CancellationToken ct)
    {
        try { await Task.Delay(delay, ct); }
        catch (OperationCanceledException) { }
    }
}
