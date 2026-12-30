using System.ComponentModel;
using System.Windows;
using Forms = System.Windows.Forms;

namespace HrmsConnector.Service.App;

/// <summary>The icon by the clock. Closing the window hides it here; "Exit" closes the app, not the service.</summary>
public sealed class Tray : IDisposable
{
    private readonly Forms.NotifyIcon _icon;
    private readonly Window _window;
    private bool _exiting;

    public Tray(Window window, Application app)
    {
        _window = window;
        var menu = new Forms.ContextMenuStrip();
        menu.Items.Add("Open PeopleOS Connector", null, (_, _) => Open());
        menu.Items.Add("Exit", null, (_, _) => { _exiting = true; app.Shutdown(); });
        _icon = new Forms.NotifyIcon
        {
            Icon = System.Drawing.Icon.ExtractAssociatedIcon(Environment.ProcessPath!),
            Text = "PeopleOS Connector",
            ContextMenuStrip = menu,
            Visible = true,
        };
        _icon.DoubleClick += (_, _) => Open();
        window.Closing += Hide;
        // An installer or Windows shutting down asks the app to close: let it, instead of hiding.
        app.SessionEnding += (_, _) => _exiting = true;
    }

    public void Open()
    {
        _window.Show();
        if (_window.WindowState == WindowState.Minimized) _window.WindowState = WindowState.Normal;
        _window.Activate();
    }

    private void Hide(object? sender, CancelEventArgs e)
    {
        if (_exiting) return;
        e.Cancel = true;
        _window.Hide();
    }

    public void Dispose() => _icon.Dispose();
}
