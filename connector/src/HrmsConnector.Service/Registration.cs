using HrmsConnector.Service.Cloud;
using HrmsConnector.Service.Storage;

namespace HrmsConnector.Service;

/// <summary>
/// The "register" command, run once on the branch PC as administrator:
/// PeopleOSConnector.exe register --url https://hrms.example.com --token TOKEN --name "HO gate PC" [--allow-http]
/// The HRMS address is entered here, by the user, and stored in the connector's settings.
/// </summary>
public static class Registration
{
    public static async Task<int> RunAsync(string[] args, bool allowHttpFromConfig)
    {
        var options = Parse(args);
        if (options is null)
        {
            Console.Error.WriteLine("Usage: register --url <https address> --token <token> --name <name> [--allow-http]");
            return 2;
        }

        var (ok, message) = await RegisterAsync(options["url"], options["token"], options["name"],
            options.ContainsKey("allow-http") || allowHttpFromConfig);
        (ok ? Console.Out : Console.Error).WriteLine(message);
        return ok ? 0 : 1;
    }

    /// <summary>Registers this PC and stores the result. Returns a message fit to show the user.</summary>
    public static async Task<(bool Ok, string Message)> RegisterAsync(string url, string token, string name, bool allowHttp)
    {
        Uri baseUrl;
        try { baseUrl = HrmsClient.ValidateBaseUrl(url, allowHttp); }
        catch (ArgumentException ex) { return (false, ex.Message); }

        // Checked before the token is used, so a token is not wasted on a folder that cannot be written.
        if (!ConnectorStore.CanWriteDefaultFolder) return (false, "Run this as administrator.");

        var store = new ConnectorStore(ConnectorStore.DefaultFolder);
        using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(20) };
        var client = new HrmsClient(http);
        try
        {
            var reply = await client.RegisterAsync(baseUrl, token, name, Environment.MachineName,
                typeof(Registration).Assembly.GetName().Version?.ToString(3) ?? "0.0.0", CancellationToken.None);
            store.SaveCredential(reply.Credential);
            store.SaveState(new ConnectorState(baseUrl.ToString().TrimEnd('/'), reply.ConnectorId, name));
            return (true, $"Registered as '{name}'.");
        }
        catch (Exception ex) when (ex is HttpRequestException or InvalidOperationException or TaskCanceledException or IOException or UnauthorizedAccessException)
        {
            return (false, $"Registration failed: {ex.Message}");
        }
    }

    private static Dictionary<string, string>? Parse(string[] args)
    {
        var values = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        for (var i = 0; i < args.Length; i++)
        {
            if (!args[i].StartsWith("--")) return null;
            var key = args[i][2..];
            if (key.Equals("allow-http", StringComparison.OrdinalIgnoreCase)) { values[key] = "true"; continue; }
            if (i + 1 >= args.Length) return null;
            values[key] = args[++i];
        }
        foreach (var required in new[] { "url", "token", "name" })
            if (!values.ContainsKey(required) || string.IsNullOrWhiteSpace(values[required])) return null;
        return values;
    }
}
