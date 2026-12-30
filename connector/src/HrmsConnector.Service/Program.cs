using System.Runtime.InteropServices;
using HrmsConnector.Service.App;
using HrmsConnector.Service.Cloud;
using HrmsConnector.Service.Storage;

namespace HrmsConnector.Service;

/// <summary>
/// No argument opens the window. "--service" is how Windows starts the background service.
/// "--tray" starts hidden at sign-in, "--setup" is the administrator registration window.
/// "register" and "read-device" are command-line tools for testing.
/// </summary>
public static class Program
{
    [STAThread]
    public static int Main(string[] args)
    {
        var mode = args.Length > 0 ? args[0].ToLowerInvariant() : "";

        if (mode == "--service" || !Environment.UserInteractive)
        {
            var builder = Host.CreateApplicationBuilder(args);
            builder.Services.AddWindowsService(options => options.ServiceName = "HRMSConnector");
            builder.Services.AddSingleton(_ => new ConnectorStore(ConnectorStore.DefaultFolder));
            builder.Services.AddHttpClient<HrmsClient>(c => c.Timeout = TimeSpan.FromSeconds(20));
            builder.Services.AddHostedService<Worker>();
            builder.Services.AddHostedService<SyncWorker>();
            builder.Build().Run();
            return 0;
        }

        if (mode is "register" or "read-device")
        {
            AttachConsole(-1); // show output in the terminal that started us
            var allowHttp = Environment.GetEnvironmentVariable("HRMS_CONNECTOR_ALLOW_HTTP") == "1";
            return (mode == "register" ? Registration.RunAsync(args[1..], allowHttp) : ReadDevice.RunAsync(args[1..]))
                .GetAwaiter().GetResult();
        }

        return ConnectorApp.Run(mode, args.Length > 1 ? args[1..] : []);
    }

    [DllImport("kernel32.dll")]
    private static extern bool AttachConsole(int processId);
}
