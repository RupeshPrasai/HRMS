using HrmsConnector.Service.Devices;
using HrmsConnector.Service.Devices.Zk;

namespace HrmsConnector.Service;

/// <summary>
/// A test command that reads a device and prints what it holds. It changes nothing and uploads nothing.
/// read-device --ip 192.168.1.201 [--port 4370]. The comm key is taken from HRMS_DEVICE_COMM_KEY (default 0).
/// </summary>
public static class ReadDevice
{
    public static async Task<int> RunAsync(string[] args)
    {
        string? ip = null;
        var port = 4370;
        for (var i = 0; i + 1 < args.Length; i += 2)
        {
            if (args[i] == "--ip") ip = args[i + 1];
            else if (args[i] == "--port" && int.TryParse(args[i + 1], out var p)) port = p;
        }
        var keyText = Environment.GetEnvironmentVariable("HRMS_DEVICE_COMM_KEY") ?? "0";
        if (ip is null || !uint.TryParse(keyText, out var key))
        {
            Console.Error.WriteLine("Usage: read-device --ip <address> [--port 4370]   (comm key in HRMS_DEVICE_COMM_KEY)");
            return 2;
        }

        try
        {
            await using var device = new ZkDevice(ip, port, key, TimeSpan.FromSeconds(10));
            await device.ConnectAsync(CancellationToken.None);
            Console.WriteLine($"Serial number: {await device.ReadSerialNumberAsync(CancellationToken.None)}");
            var punches = await device.ReadPunchesAsync(CancellationToken.None);
            Console.WriteLine($"Records: {punches.Count}");
            foreach (var p in punches.TakeLast(20))
                Console.WriteLine($"  PIN {p.Pin}  {p.DeviceTime:yyyy-MM-dd HH:mm:ss}  verify {p.VerifyMode}  state {p.PunchState}");
            return 0;
        }
        catch (Exception ex) when (ex is DeviceException or IOException)
        {
            Console.Error.WriteLine(ex.Message);
            return 1;
        }
    }
}
