namespace HrmsConnector.Service.Devices;

/// <summary>One attendance device on the branch network. Implementations only read; they never change the device.</summary>
public interface IAttendanceDevice : IAsyncDisposable
{
    Task ConnectAsync(CancellationToken ct);
    Task<string> ReadSerialNumberAsync(CancellationToken ct);
    Task<IReadOnlyList<DevicePunch>> ReadPunchesAsync(CancellationToken ct);
}

/// <summary>
/// One record as the device holds it. DeviceTime is the device's local clock, with no timezone.
/// VerifyMode and PunchState are passed on as sent (255 = no in/out key was pressed).
/// </summary>
public sealed record DevicePunch(string Pin, DateTime DeviceTime, int VerifyMode, int PunchState);

/// <summary>Outcome is what HRMS records: UNREACHABLE, AUTH_FAILED or FAILED.</summary>
public sealed class DeviceException(string message, string outcome = "FAILED") : Exception(message)
{
    public string Outcome { get; } = outcome;
}
