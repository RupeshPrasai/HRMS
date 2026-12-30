using System.Windows;

namespace HrmsConnector.Service.App;

/// <summary>Starts the window. Only one copy runs per user; opening it again shows the first one.</summary>
public static class ConnectorApp
{
    public static int Run(string mode, string[] rest)
    {
        var app = new Application();
        app.Resources.MergedDictionaries.Add(new ResourceDictionary
        {
            Source = new Uri("/PeopleOSConnector;component/app/theme.xaml", UriKind.Relative),
        });

        if (mode == "--setup") return app.Run(new SetupWindow());
        if (mode == "--add-device") return app.Run(new AddDeviceWindow(rest.ElementAtOrDefault(0) ?? "", rest.ElementAtOrDefault(1) ?? "4370"));

        using var show = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\PeopleOSConnector.Show", out var first);
        if (!first)
        {
            show.Set();
            return 0;
        }

        app.ShutdownMode = ShutdownMode.OnExplicitShutdown;
        var window = new MainWindow();
        using var tray = new Tray(window, app);
        ThreadPool.RegisterWaitForSingleObject(show, (_, _) => app.Dispatcher.Invoke(tray.Open), null, Timeout.Infinite, false);
        if (mode != "--tray") tray.Open();
        return app.Run();
    }
}
