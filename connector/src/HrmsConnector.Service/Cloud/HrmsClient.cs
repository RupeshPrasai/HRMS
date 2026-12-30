using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Serialization;

namespace HrmsConnector.Service.Cloud;

/// <summary>Talks to the HRMS backend. Every call goes to the address the user entered; HTTPS only unless a test flag allows HTTP or the address is this computer.</summary>
public sealed partial class HrmsClient
{
    private readonly HttpClient _http;

    public HrmsClient(HttpClient http) => _http = http;

    /// <summary>Checks the entered address and returns it with a trailing slash.</summary>
    public static Uri ValidateBaseUrl(string address, bool allowHttp)
    {
        if (!Uri.TryCreate(address.Trim(), UriKind.Absolute, out var uri))
            throw new ArgumentException("The HRMS address is not a valid URL.");
        var httpsOk = uri.Scheme == Uri.UriSchemeHttps;
        // Plain HTTP to this same computer never crosses a network, so it is allowed for local testing.
        var httpTestOk = uri.Scheme == Uri.UriSchemeHttp && (allowHttp || uri.IsLoopback);
        if (!httpsOk && !httpTestOk)
            throw new ArgumentException("The HRMS address must start with https://.");
        return new Uri(uri.ToString().TrimEnd('/') + "/");
    }

    public async Task<RegisterResponse> RegisterAsync(Uri baseUrl, string token, string name, string machineName, string version, CancellationToken ct)
    {
        using var response = await _http.PostAsJsonAsync(new Uri(baseUrl, "connector/register"),
            new { token, name, machine_name = machineName, version }, ct);
        if (response.StatusCode == HttpStatusCode.Unauthorized)
            throw new InvalidOperationException("The registration token is invalid, already used, or expired. Create a new one in HRMS.");
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<RegisterResponse>(cancellationToken: ct))
            ?? throw new InvalidOperationException("HRMS sent an empty registration reply.");
    }

    public async Task<HeartbeatResult> HeartbeatAsync(Uri baseUrl, string credential, string machineName, string version, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(baseUrl, "connector/heartbeat"))
        {
            Content = JsonContent.Create(new { version, machine_name = machineName }),
        };
        request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", credential);
        using var response = await _http.SendAsync(request, ct);
        if (response.StatusCode == HttpStatusCode.Unauthorized) return HeartbeatResult.Rejected;
        response.EnsureSuccessStatusCode();
        var body = await response.Content.ReadFromJsonAsync<HeartbeatResponse>(cancellationToken: ct);
        return new HeartbeatResult(true, body?.HeartbeatIntervalSeconds ?? 0);
    }
}

public sealed record RegisterResponse(
    [property: JsonPropertyName("connector_id")] string ConnectorId,
    [property: JsonPropertyName("credential")] string Credential,
    [property: JsonPropertyName("heartbeat_interval_seconds")] int HeartbeatIntervalSeconds);

public sealed record HeartbeatResponse([property: JsonPropertyName("heartbeat_interval_seconds")] int HeartbeatIntervalSeconds);

/// <summary>Accepted, or rejected because the credential was revoked or is unknown.</summary>
public sealed record HeartbeatResult(bool Accepted, int HeartbeatIntervalSeconds)
{
    public static HeartbeatResult Rejected => new(false, 0);
}
