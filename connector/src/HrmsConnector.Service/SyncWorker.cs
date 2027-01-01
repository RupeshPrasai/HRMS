using HrmsConnector.Service.Cloud;
using HrmsConnector.Service.Devices;
using HrmsConnector.Service.Devices.Zk;
using HrmsConnector.Service.Storage;

namespace HrmsConnector.Service;

/// <summary>
/// Reads the devices HRMS lists for this connector and uploads punches HRMS does not have yet.
/// The device keeps its own log, so while HRMS is unreachable nothing is lost: the same records
/// are sent on a later run.
/// </summary>
public sealed class SyncWorker(ILogger<SyncWorker> logger, ConnectorStore store, HrmsClient client, IConfiguration config) : BackgroundService
{
    private const int BatchSize = 500;
    private static readonly TimeSpan Cycle = TimeSpan.FromSeconds(30);
    private readonly Dictionary<string, DateTime> _nextRead = new();
    private readonly Dictionary<string, DeviceStatus> _status = new();

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            try { await RunOnceAsync(ct); }
            catch (Exception ex) when (ex is not OperationCanceledException || !ct.IsCancellationRequested)
            {
                logger.LogWarning(ex, "Device sync did not complete. It will be tried again.");
            }
            try { await Task.Delay(Cycle, ct); }
            catch (OperationCanceledException) { }
        }
    }

    private async Task RunOnceAsync(CancellationToken ct)
    {
        var state = store.LoadState();
        var credential = store.LoadCredential();
        if (state is null || credential is null) return;
        var baseUrl = HrmsClient.ValidateBaseUrl(state.HrmsBaseUrl, config.GetValue("Connector:AllowHttpForTesting", false));

        var devices = await client.GetDevicesAsync(baseUrl, credential, ct);
        foreach (var gone in _status.Keys.Except(devices.Select(d => d.Id)).ToList()) _status.Remove(gone);

        foreach (var device in devices)
        {
            if (_nextRead.TryGetValue(device.Id, out var next) && DateTime.UtcNow < next) continue;
            _nextRead[device.Id] = DateTime.UtcNow.AddMinutes(Math.Max(1, device.SyncIntervalMinutes));
            try { _status[device.Id] = await SyncDeviceAsync(device, baseUrl, credential, ct); }
            catch (Exception ex) when (ex is HttpRequestException or InvalidOperationException or TaskCanceledException && !ct.IsCancellationRequested)
            {
                logger.LogWarning("Device {Name}: {Message}", device.Name, ex.Message);
                _status[device.Id] = Status(device, false, ex.Message);
            }
        }

        // Devices not read yet in this run still appear in the window.
        store.SaveDevices(devices.Select(d => _status.GetValueOrDefault(d.Id) ?? Status(d, false, "Waiting for its first read")).ToList());
    }

    private async Task<DeviceStatus> SyncDeviceAsync(HrmsDevice device, Uri baseUrl, string credential, CancellationToken ct)
    {
        string serial;
        IReadOnlyList<DevicePunch> punches = [];
        try
        {
            if (!uint.TryParse(device.CommKey, out var key)) throw new DeviceException("The comm key must be a number.", "AUTH_FAILED");
            await using var reader = new ZkDevice(device.IpAddress, device.Port, key, TimeSpan.FromSeconds(Math.Max(5, device.TimeoutSeconds)));
            await reader.ConnectAsync(ct);
            serial = await reader.ReadSerialNumberAsync(ct);
            // A different device at this address: report its serial and send none of its records.
            if (string.IsNullOrEmpty(device.SerialNumber) || device.SerialNumber == serial)
                punches = await reader.ReadPunchesAsync(ct);
        }
        catch (Exception ex) when (ex is DeviceException or IOException)
        {
            var outcome = (ex as DeviceException)?.Outcome ?? "FAILED";
            await client.SyncAsync(baseUrl, credential, new SyncRequest(device.Id, outcome, null, ex.Message, []), ct);
            return Status(device, false, ex.Message);
        }

        var sent = store.LoadSent(device.Id);
        var unsent = punches
            .Select(p => new UploadPunch(p.Pin, p.DeviceTime.ToString("yyyy-MM-dd'T'HH:mm:ss"), p.VerifyMode, p.PunchState))
            .Where(p => !sent.Contains(SentKey(p)))
            .ToList();

        var added = 0;
        var first = true;
        foreach (var batch in unsent.Chunk(BatchSize).DefaultIfEmpty([]))
        {
            if (!first && batch.Length == 0) break;
            first = false;
            var reply = await client.SyncAsync(baseUrl, credential, new SyncRequest(device.Id, "OK", serial, null, batch), ct);
            added += reply.NewCount;
            store.AddSent(device.Id, batch.Select(SentKey)); // only after HRMS has them
        }
        return Status(device, true, $"{punches.Count} records on the device, {added} new sent to HRMS");
    }

    private static string SentKey(UploadPunch p) => $"{p.Pin}|{p.DeviceTime}|{p.State}";

    private static DeviceStatus Status(HrmsDevice d, bool ok, string message) =>
        new(d.Name, d.IpAddress, d.Port, DateTime.UtcNow, ok, message);
}
