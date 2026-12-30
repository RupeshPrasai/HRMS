using System.ServiceProcess;
using System.Windows;
using HrmsConnector.Service.Storage;

namespace HrmsConnector.Service.App;

/// <summary>The registration form. It runs as administrator.</summary>
public partial class SetupWindow : Window
{
    public SetupWindow()
    {
        InitializeComponent();
        var store = new ConnectorStore(ConnectorStore.DefaultFolder);
        var current = store.IsLocked() ? null : store.LoadState();
        UrlBox.Text = current?.HrmsBaseUrl ?? "";
        NameBox.Text = current?.Name ?? Environment.MachineName;
    }

    private async void Submit(object sender, RoutedEventArgs e)
    {
        if (string.IsNullOrWhiteSpace(UrlBox.Text) || string.IsNullOrWhiteSpace(TokenBox.Text) || string.IsNullOrWhiteSpace(NameBox.Text))
        {
            Message.Text = "Fill in all three fields.";
            return;
        }

        SubmitButton.IsEnabled = false;
        Message.Text = "";
        var (ok, message) = await Registration.RegisterAsync(UrlBox.Text.Trim(), TokenBox.Text.Trim(), NameBox.Text.Trim(), allowHttp: false);
        if (!ok)
        {
            Message.Text = message;
            SubmitButton.IsEnabled = true;
            return;
        }

        await Task.Run(RestartService); // so the new registration is used at once
        MessageBox.Show(this, $"{message} It should show as Online in HRMS within a minute.", "PeopleOS Connector");
        Close();
    }

    private static void RestartService()
    {
        try
        {
            using var service = new ServiceController("HRMSConnector");
            var wait = TimeSpan.FromSeconds(20);
            if (service.Status != ServiceControllerStatus.Stopped)
            {
                service.Stop();
                service.WaitForStatus(ServiceControllerStatus.Stopped, wait);
            }
            service.Start();
            service.WaitForStatus(ServiceControllerStatus.Running, wait);
        }
        catch (Exception ex) when (ex is InvalidOperationException or System.ComponentModel.Win32Exception or System.ServiceProcess.TimeoutException)
        {
            // Not installed (running from source) or slow; the service picks the registration up by itself.
        }
    }
}
