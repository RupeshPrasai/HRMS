using System.Security.AccessControl;
using System.Security.Principal;
using System.Text.Json;

namespace HrmsConnector.Service.Storage;

/// <summary>What the sync keeps: each device's last result (no comm keys), and which records HRMS already has.</summary>
public sealed partial class ConnectorStore
{
    private string DevicesPath => Path.Combine(_folder, "devices.json");
    private string SentPath(string deviceId) => Path.Combine(_folder, $"sent-{string.Concat(deviceId.Where(char.IsLetterOrDigit))}.txt");

    public void SaveDevices(IReadOnlyList<DeviceStatus> devices)
    {
        try { Directory.CreateDirectory(_folder); File.WriteAllText(DevicesPath, JsonSerializer.Serialize(devices, Json)); }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException) { }
    }

    public IReadOnlyList<DeviceStatus> LoadDevices()
    {
        try { return File.Exists(DevicesPath) ? JsonSerializer.Deserialize<List<DeviceStatus>>(File.ReadAllText(DevicesPath)) ?? [] : []; }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException) { return []; }
    }

    public HashSet<string> LoadSent(string deviceId) =>
        File.Exists(SentPath(deviceId)) ? [.. File.ReadAllLines(SentPath(deviceId))] : [];

    /// <summary>The list holds staff PINs and times, so ordinary users of this PC are not given access to it.</summary>
    public void AddSent(string deviceId, IEnumerable<string> keys)
    {
        var path = SentPath(deviceId);
        var isNew = !File.Exists(path);
        Directory.CreateDirectory(_folder);
        File.AppendAllLines(path, keys);
        if (!isNew || Environment.GetEnvironmentVariable("HRMS_CONNECTOR_DATA") is not null) return;
        try
        {
            var security = new FileSecurity();
            security.SetAccessRuleProtection(isProtected: true, preserveInheritance: false);
            foreach (var who in new[] { WellKnownSidType.LocalSystemSid, WellKnownSidType.BuiltinAdministratorsSid, WellKnownSidType.LocalServiceSid })
                security.AddAccessRule(new FileSystemAccessRule(new SecurityIdentifier(who, null), FileSystemRights.FullControl, AccessControlType.Allow));
            new FileInfo(path).SetAccessControl(security);
        }
        catch (Exception ex) when (ex is UnauthorizedAccessException or InvalidOperationException) { }
    }
}

public sealed record DeviceStatus(string Name, string Ip, int Port, DateTime AtUtc, bool Ok, string Message);
