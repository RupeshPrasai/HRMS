using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace HrmsConnector.Service.App;

/// <summary>
/// The device the window last read, remembered for this Windows user.
/// The comm key is a secret, so it is stored encrypted for this user only.
/// </summary>
public sealed record DeviceSettings(string Ip, int Port, string SealedKey)
{
    private static string FilePath => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PeopleOS Connector", "device.json");

    public static string Seal(string key) =>
        Convert.ToBase64String(ProtectedData.Protect(Encoding.UTF8.GetBytes(key), null, DataProtectionScope.CurrentUser));

    public string CommKey()
    {
        try { return Encoding.UTF8.GetString(ProtectedData.Unprotect(Convert.FromBase64String(SealedKey), null, DataProtectionScope.CurrentUser)); }
        catch (Exception ex) when (ex is CryptographicException or FormatException) { return "0"; }
    }

    public static DeviceSettings? Load()
    {
        try { return File.Exists(FilePath) ? JsonSerializer.Deserialize<DeviceSettings>(File.ReadAllText(FilePath)) : null; }
        catch (Exception ex) when (ex is IOException or JsonException) { return null; }
    }

    public void Save()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(FilePath)!);
        File.WriteAllText(FilePath, JsonSerializer.Serialize(this));
    }
}
