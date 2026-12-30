using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace HrmsConnector.Service.Cloud;

/// <summary>Device list, device creation and punch upload. All are signed with the connector credential.</summary>
public sealed partial class HrmsClient
{
    public async Task<IReadOnlyList<HrmsDevice>> GetDevicesAsync(Uri baseUrl, string credential, CancellationToken ct) =>
        await SendAsync<List<HrmsDevice>>(HttpMethod.Get, new Uri(baseUrl, "connector/devices"), credential, null, ct);

    public Task<AddedDevice> AddDeviceAsync(Uri baseUrl, string credential, NewDevice device, CancellationToken ct) =>
        SendAsync<AddedDevice>(HttpMethod.Post, new Uri(baseUrl, "connector/devices"), credential, device, ct);

    public Task<SyncReply> SyncAsync(Uri baseUrl, string credential, SyncRequest request, CancellationToken ct) =>
        SendAsync<SyncReply>(HttpMethod.Post, new Uri(baseUrl, "connector/sync"), credential, request, ct);

    private async Task<T> SendAsync<T>(HttpMethod method, Uri url, string credential, object? body, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(method, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", credential);
        if (body is not null) request.Content = JsonContent.Create(body, body.GetType());
        using var response = await _http.SendAsync(request, ct);
        if (response.StatusCode == HttpStatusCode.Unauthorized)
            throw new InvalidOperationException("HRMS refused this connector. Register it again.");
        if (!response.IsSuccessStatusCode)
            throw new InvalidOperationException(await ErrorTextAsync(response, ct));
        return (await response.Content.ReadFromJsonAsync<T>(cancellationToken: ct))
            ?? throw new InvalidOperationException("HRMS sent an empty reply.");
    }

    /// <summary>HRMS explains a refusal in "message", either a text or a list of texts.</summary>
    private static async Task<string> ErrorTextAsync(HttpResponseMessage response, CancellationToken ct)
    {
        try
        {
            using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
            if (json.RootElement.TryGetProperty("message", out var message))
                return message.ValueKind == JsonValueKind.Array
                    ? string.Join("; ", message.EnumerateArray().Select(m => m.ToString()))
                    : message.ToString();
        }
        catch (JsonException) { }
        return $"HRMS answered with error {(int)response.StatusCode}.";
    }
}

/// <summary>A device as HRMS describes it. The comm key is held in memory only, never written to disk.</summary>
public sealed record HrmsDevice(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("ip_address")] string IpAddress,
    [property: JsonPropertyName("port")] int Port,
    [property: JsonPropertyName("comm_key")] string CommKey,
    [property: JsonPropertyName("serial_number")] string? SerialNumber,
    [property: JsonPropertyName("sync_interval_minutes")] int SyncIntervalMinutes,
    [property: JsonPropertyName("timeout_seconds")] int TimeoutSeconds);

public sealed record NewDevice(
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("ip_address")] string IpAddress,
    [property: JsonPropertyName("port")] int Port,
    [property: JsonPropertyName("comm_key")] string CommKey,
    [property: JsonPropertyName("serial_number")] string SerialNumber);

public sealed record AddedDevice([property: JsonPropertyName("id")] string Id, [property: JsonPropertyName("name")] string Name);

public sealed record UploadPunch(
    [property: JsonPropertyName("pin")] string Pin,
    [property: JsonPropertyName("device_time")] string DeviceTime,
    [property: JsonPropertyName("verify")] int Verify,
    [property: JsonPropertyName("state")] int State);

public sealed record SyncRequest(
    [property: JsonPropertyName("device_id")] string DeviceId,
    [property: JsonPropertyName("outcome")] string Outcome,
    [property: JsonPropertyName("serial_number"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? SerialNumber,
    [property: JsonPropertyName("error"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Error,
    [property: JsonPropertyName("punches")] IReadOnlyList<UploadPunch> Punches);

public sealed record SyncReply(
    [property: JsonPropertyName("new_count")] int NewCount,
    [property: JsonPropertyName("unmatched_count")] int UnmatchedCount);
