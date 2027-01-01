using System.Windows;
using HrmsConnector.Service.Cloud;
using HrmsConnector.Service.Devices;
using HrmsConnector.Service.Devices.Zk;
using HrmsConnector.Service.Storage;

namespace HrmsConnector.Service.App;

/// <summary>Saves a device to HRMS. It runs as administrator, because it uses the connector credential.</summary>
public partial class AddDeviceWindow : Window
{
    public AddDeviceWindow(string ip, string port)
    {
        InitializeComponent();
        IpBox.Text = ip;
        PortBox.Text = port;
    }

    private async void Submit(object sender, RoutedEventArgs e)
    {
        var name = NameBox.Text.Trim();
        var ip = IpBox.Text.Trim();
        if (name.Length == 0 || ip.Length == 0 || !int.TryParse(PortBox.Text.Trim(), out var port) || port is < 1 or > 65535 || !uint.TryParse(KeyBox.Password, out var key))
        {
            Message.Text = "Enter a name, the IP address, a port from 1 to 65535, and a numeric comm key.";
            return;
        }

        SubmitButton.IsEnabled = false;
        Message.Text = "Testing the device…";
        try
        {
            var store = new ConnectorStore(ConnectorStore.DefaultFolder);
            var state = store.LoadState();
            var credential = store.LoadCredential();
            if (state is null || credential is null) throw new InvalidOperationException("Register this computer first.");

            string serial;
            await using (var device = new ZkDevice(ip, port, key, TimeSpan.FromSeconds(10)))
            {
                await device.ConnectAsync(CancellationToken.None);
                serial = await device.ReadSerialNumberAsync(CancellationToken.None);
            }

            using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(20) };
            var added = await new HrmsClient(http).AddDeviceAsync(HrmsClient.ValidateBaseUrl(state.HrmsBaseUrl, false), credential,
                new NewDevice(name, ip, port, key.ToString(), serial), CancellationToken.None);
            MessageBox.Show(this, $"\"{added.Name}\" was added to HRMS. Its records are sent within a minute.", "PeopleOS Connector");
            Close();
        }
        catch (Exception ex) when (ex is DeviceException or IOException or HttpRequestException or InvalidOperationException
            or TaskCanceledException or ArgumentException or UnauthorizedAccessException)
        {
            Message.Text = ex.Message;
            SubmitButton.IsEnabled = true;
        }
    }
}
