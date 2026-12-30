using System.ComponentModel;
using System.Diagnostics;
using System.ServiceProcess;
using System.Windows;
using System.Windows.Threading;
using HrmsConnector.Service.Devices;
using HrmsConnector.Service.Devices.Zk;
using HrmsConnector.Service.Storage;

namespace HrmsConnector.Service.App;

/// <summary>Shows whether this PC is connected, and the records held on a device.</summary>
public partial class MainWindow : Window
{
    private readonly ConnectorStore _store = new(ConnectorStore.DefaultFolder);
    private bool _reading;

    public MainWindow()
    {
        InitializeComponent();
        Subtitle.Text = $"Connector {typeof(MainWindow).Assembly.GetName().Version?.ToString(3)}";

        if (DeviceSettings.Load() is { } device)
        {
            IpBox.Text = device.Ip;
            PortBox.Text = device.Port.ToString();
            KeyBox.Password = device.CommKey();
        }

        var timer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(5) };
        timer.Tick += (_, _) => RefreshStatus();
        timer.Start();
        RefreshStatus();

        // Once a device has been read, keep its records current while the window is open.
        var reader = new DispatcherTimer { Interval = TimeSpan.FromSeconds(30) };
        reader.Tick += async (_, _) => await ReadSavedDevice();
        reader.Start();
        IsVisibleChanged += async (_, _) => await ReadSavedDevice();
    }

    private void RefreshStatus()
    {
        var locked = _store.IsLocked();
        var state = locked ? null : _store.LoadState();
        var status = state is null ? null : _store.LoadStatus();

        NameText.Text = state?.Name ?? (locked ? "Registration details cannot be read" : "Not registered yet");
        AddressText.Text = state?.HrmsBaseUrl ?? (locked ? "Register again to repair this." : "Register with a token from HRMS to connect this computer.");
        RegisterButton.Content = state is null && !locked ? "Register" : "Register again";
        ContactText.Text = status?.Message ?? (state is null ? "Not connected" : "Waiting for the service to contact HRMS");
        ContactTime.Text = status is null ? "" : $"Last contact attempt {status.AtUtc.ToLocalTime():dd MMM yyyy, HH:mm:ss}";
        ServiceText.Text = ServiceState();
        AddButton.IsEnabled = state is not null;

        var devices = state is null ? [] : _store.LoadDevices();
        DevicesText.Text = devices.Count == 0
            ? "None yet. Add one in HRMS under Devices & connections, or from the Attendance records tab."
            : string.Join(Environment.NewLine, devices.Select(d => $"{(d.Ok ? "\u2713" : "\u2022")} {d.Name} ({d.Ip}): {d.Message}, {d.AtUtc.ToLocalTime():HH:mm}"));
    }

    private static string ServiceState()
    {
        try
        {
            using var service = new ServiceController("HRMSConnector");
            return service.Status == ServiceControllerStatus.Running ? "Running" : "Stopped";
        }
        catch (InvalidOperationException) { return "Not installed"; }
    }

    /// <summary>Registering writes to the shared folder, so it runs in a separate administrator window.</summary>
    private async void Register(object sender, RoutedEventArgs e)
    {
        RegisterButton.IsEnabled = false;
        try
        {
            using var setup = Process.Start(new ProcessStartInfo(Environment.ProcessPath!, "--setup") { UseShellExecute = true, Verb = "runas" });
            if (setup is not null) await setup.WaitForExitAsync();
        }
        catch (Win32Exception) { } // the administrator prompt was declined
        finally
        {
            RegisterButton.IsEnabled = true;
            RefreshStatus();
        }
    }

    /// <summary>Adding uses the connector credential, so it also runs in an administrator window.</summary>
    private async void AddDevice(object sender, RoutedEventArgs e)
    {
        // Only an address and a port go on the command line, and only when they look like one.
        var ip = System.Net.IPAddress.TryParse(IpBox.Text.Trim(), out var address) ? address.ToString() : "";
        var port = int.TryParse(PortBox.Text.Trim(), out var number) ? number : 4370;
        AddButton.IsEnabled = false;
        try
        {
            using var window = Process.Start(new ProcessStartInfo(Environment.ProcessPath!, $"--add-device \"{ip}\" {port}") { UseShellExecute = true, Verb = "runas" });
            if (window is not null) await window.WaitForExitAsync();
        }
        catch (Win32Exception) { } // the administrator prompt was declined
        finally { RefreshStatus(); }
    }

    /// <summary>Uses the last device that was read successfully, not whatever is half typed in the boxes.</summary>
    private async Task ReadSavedDevice()
    {
        if (IsVisible && DeviceSettings.Load() is { } saved && uint.TryParse(saved.CommKey(), out var key))
            await ReadDevice(saved.Ip, saved.Port, key);
    }

    private async void Read(object sender, RoutedEventArgs e)
    {
        var ip = IpBox.Text.Trim();
        if (ip.Length == 0 || !int.TryParse(PortBox.Text.Trim(), out var port) || port is < 1 or > 65535 || !uint.TryParse(KeyBox.Password, out var key))
        {
            ReadStatus.Text = "Enter the device IP address, a port from 1 to 65535, and a numeric comm key (0 if none).";
            return;
        }

        ReadStatus.Text = "Reading the device…";
        await ReadDevice(ip, port, key);
    }

    private async Task ReadDevice(string ip, int port, uint key)
    {
        if (_reading) return; // one connection to the device at a time
        _reading = true;
        ReadButton.IsEnabled = false;
        try
        {
            await using var device = new ZkDevice(ip, port, key, TimeSpan.FromSeconds(10));
            await device.ConnectAsync(CancellationToken.None);
            var serial = await device.ReadSerialNumberAsync(CancellationToken.None);
            var punches = await device.ReadPunchesAsync(CancellationToken.None);
            Records.ItemsSource = punches.OrderByDescending(p => p.DeviceTime).Select(Row.From).ToList();
            ReadStatus.Text = $"Device {serial}: {punches.Count} records, newest first. Updated {DateTime.Now:HH:mm:ss}, refreshes every 30 seconds.";
            new DeviceSettings(ip, port, DeviceSettings.Seal(key.ToString())).Save();
        }
        catch (Exception ex) when (ex is DeviceException or IOException)
        {
            ReadStatus.Text = $"{ex.Message} Last tried {DateTime.Now:HH:mm:ss}.";
        }
        finally
        {
            ReadButton.IsEnabled = true;
            _reading = false;
        }
    }

    private sealed record Row(string Pin, string Date, string Time, string Check)
    {
        public static Row From(DevicePunch p) => new(p.Pin, p.DeviceTime.ToString("dd MMM yyyy"), p.DeviceTime.ToString("HH:mm:ss"),
            p.PunchState switch { 0 => "Check-in", 1 => "Check-out", 255 => "Not pressed", _ => $"Code {p.PunchState}" });
    }
}
