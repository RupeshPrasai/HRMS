using System.Security.AccessControl;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Text.Json;

namespace HrmsConnector.Service.Storage;

/// <summary>
/// What the connector keeps on this PC: the HRMS address and its connector id (state.json),
/// and the connector credential, encrypted with DPAPI for this machine (credential.bin).
/// The credential is never written in plain text.
/// </summary>
public sealed partial class ConnectorStore
{
    /// <summary>Folder used on a branch PC. HRMS_CONNECTOR_DATA overrides it for tests.</summary>
    public static string DefaultFolder =>
        Environment.GetEnvironmentVariable("HRMS_CONNECTOR_DATA")
        ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), "HRMS Connector");

    /// <summary>The shared folder can only be set up by an administrator; a test folder has no such rule.</summary>
    public static bool CanWriteDefaultFolder =>
        Environment.GetEnvironmentVariable("HRMS_CONNECTOR_DATA") is not null
        || Environment.IsPrivilegedProcess;

    private readonly string _folder;
    private static readonly JsonSerializerOptions Json = new() { WriteIndented = true };

    public ConnectorStore(string folder) => _folder = folder;

    private string StatePath => Path.Combine(_folder, "state.json");
    private string CredentialPath => Path.Combine(_folder, "credential.bin");

    public ConnectorState? LoadState() =>
        File.Exists(StatePath) ? JsonSerializer.Deserialize<ConnectorState>(File.ReadAllText(StatePath)) : null;

    private string StatusPath => Path.Combine(_folder, "status.json");

    /// <summary>What happened at the last contact with HRMS, for the window to show. Holds no secrets.</summary>
    public void SaveStatus(ConnectorStatus status)
    {
        // Only creates the folder: the service account may write files here but may not change permissions.
        try { Directory.CreateDirectory(_folder); File.WriteAllText(StatusPath, JsonSerializer.Serialize(status, Json)); }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException) { } // never stops the service
    }

    public ConnectorStatus? LoadStatus()
    {
        try { return File.Exists(StatusPath) ? JsonSerializer.Deserialize<ConnectorStatus>(File.ReadAllText(StatusPath)) : null; }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException) { return null; }
    }

    /// <summary>True when the folder exists but this user may not look inside it.</summary>
    public bool IsLocked()
    {
        try { if (Directory.Exists(_folder)) Directory.GetFiles(_folder); return false; }
        catch (UnauthorizedAccessException) { return true; }
    }

    public void SaveState(ConnectorState state)
    {
        CreateFolder();
        File.WriteAllText(StatePath, JsonSerializer.Serialize(state, Json));
    }

    public void SaveCredential(string credential)
    {
        CreateFolder();
        var sealedBytes = ProtectedData.Protect(Encoding.UTF8.GetBytes(credential), null, DataProtectionScope.LocalMachine);
        File.WriteAllBytes(CredentialPath, sealedBytes);
        if (IsSharedFolder) RestrictCredential(CredentialPath);
    }

    private void CreateFolder()
    {
        Directory.CreateDirectory(_folder);
        if (IsSharedFolder) RestrictFolder(_folder);
    }

    private bool IsSharedFolder =>
        Environment.GetEnvironmentVariable("HRMS_CONNECTOR_DATA") is null && Environment.IsPrivilegedProcess && _folder == DefaultFolder;

    /// <summary>Signed-in users may read the name and status shown in the window; only the service and administrators write.</summary>
    private static void RestrictFolder(string folder)
    {
        var security = new DirectorySecurity();
        security.SetAccessRuleProtection(isProtected: true, preserveInheritance: false);
        foreach (var (who, rights) in Access(FileSystemRights.Modify).Append((WellKnownSidType.BuiltinUsersSid, FileSystemRights.ReadAndExecute)))
            security.AddAccessRule(new FileSystemAccessRule(new SecurityIdentifier(who, null), rights,
                InheritanceFlags.ContainerInherit | InheritanceFlags.ObjectInherit, PropagationFlags.None, AccessControlType.Allow));
        new DirectoryInfo(folder).SetAccessControl(security);
    }

    /// <summary>
    /// Machine-level encryption lets any program on this PC decrypt, so other users must not be able to
    /// read the credential file: only administrators, the system and the service account get access.
    /// </summary>
    private static void RestrictCredential(string path)
    {
        var security = new FileSecurity();
        security.SetAccessRuleProtection(isProtected: true, preserveInheritance: false);
        foreach (var (who, rights) in Access(FileSystemRights.Read))
            security.AddAccessRule(new FileSystemAccessRule(new SecurityIdentifier(who, null), rights, AccessControlType.Allow));
        new FileInfo(path).SetAccessControl(security);
    }

    private static IEnumerable<(WellKnownSidType, FileSystemRights)> Access(FileSystemRights service) =>
    [
        (WellKnownSidType.LocalSystemSid, FileSystemRights.FullControl),
        (WellKnownSidType.BuiltinAdministratorsSid, FileSystemRights.FullControl),
        (WellKnownSidType.LocalServiceSid, service),
    ];

    public string? LoadCredential()
    {
        if (!File.Exists(CredentialPath)) return null;
        var plain = ProtectedData.Unprotect(File.ReadAllBytes(CredentialPath), null, DataProtectionScope.LocalMachine);
        return Encoding.UTF8.GetString(plain);
    }

    /// <summary>Forgets the registration on this PC. The cloud side must still revoke the connector.</summary>
    public void Clear()
    {
        if (File.Exists(CredentialPath)) File.Delete(CredentialPath);
        if (File.Exists(StatePath)) File.Delete(StatePath);
    }
}

public sealed record ConnectorStatus(DateTime AtUtc, bool Ok, string Message);

public sealed record ConnectorState(string HrmsBaseUrl, string ConnectorId, string Name);
