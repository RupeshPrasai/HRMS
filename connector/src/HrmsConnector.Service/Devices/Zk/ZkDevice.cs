using System.Buffers.Binary;
using System.Net.Sockets;
using System.Text;

namespace HrmsConnector.Service.Devices.Zk;

/// <summary>Read-only TCP client for a ZKTeco K40 Pro.</summary>
public sealed class ZkDevice(string host, int port, uint commKey, TimeSpan timeout) : IAttendanceDevice
{
    private const int MaxChunk = 0xFFC0;
    private const int MaxFrame = 1 << 20;

    private readonly TcpClient _tcp = new();
    private NetworkStream? _stream;
    private ushort _session;
    private ushort _reply = ushort.MaxValue - 1;

    public async Task ConnectAsync(CancellationToken ct)
    {
        using var limit = Limit(ct);
        try { await _tcp.ConnectAsync(host, port, limit.Token); }
        catch (Exception ex) when (ex is SocketException or OperationCanceledException && !ct.IsCancellationRequested)
        {
            throw new DeviceException($"Cannot reach the device at {host}:{port}.", "UNREACHABLE");
        }
        _stream = _tcp.GetStream();

        var reply = await SendAsync(ZkProtocol.Connect, [], ct);
        _session = reply.Session;
        if (reply.Command == ZkProtocol.AckUnauthorized)
            reply = await SendAsync(ZkProtocol.Auth, ZkProtocol.ScrambleCommKey(commKey, _session), ct);
        if (reply.Command != ZkProtocol.AckOk)
            throw new DeviceException(reply.Command == ZkProtocol.AckUnauthorized
                ? "The device refused the comm key."
                : $"The device refused the connection (reply {reply.Command}).",
                reply.Command == ZkProtocol.AckUnauthorized ? "AUTH_FAILED" : "FAILED");
    }

    public async Task<string> ReadSerialNumberAsync(CancellationToken ct)
    {
        var reply = Expect(await SendAsync(ZkProtocol.ReadOption, Encoding.ASCII.GetBytes("~SerialNumber\0"), ct), ZkProtocol.AckOk);
        var text = Encoding.ASCII.GetString(reply.Data).TrimEnd('\0');
        return text[(text.IndexOf('=') + 1)..];
    }

    public async Task<IReadOnlyList<DevicePunch>> ReadPunchesAsync(CancellationToken ct)
    {
        var sizes = Expect(await SendAsync(ZkProtocol.ReadSizes, [], ct), ZkProtocol.AckOk);
        if (sizes.Data.Length < 36) throw new DeviceException("Unexpected size reply from the device.");
        var count = BinaryPrimitives.ReadInt32LittleEndian(sizes.Data.AsSpan(32));
        if (count == 0) return [];

        // Ask for the attendance table (13). Small logs come straight back; large ones are read in chunks.
        var request = new byte[11];
        request[0] = 1;
        BinaryPrimitives.WriteUInt16LittleEndian(request.AsSpan(1), 13);
        var reply = await SendAsync(ZkProtocol.PrepareBuffer, request, ct);
        if (reply.Command == ZkProtocol.Data) return ZkProtocol.ParseAttendance(reply.Data, count);

        Expect(reply, ZkProtocol.AckOk);
        var total = BinaryPrimitives.ReadInt32LittleEndian(reply.Data.AsSpan(1));
        using var buffer = new MemoryStream();
        for (var start = 0; start < total; start += MaxChunk)
            buffer.Write(await ReadChunkAsync(start, Math.Min(MaxChunk, total - start), ct));
        await SendAsync(ZkProtocol.FreeBuffer, [], ct);
        return ZkProtocol.ParseAttendance(buffer.ToArray(), count);
    }

    private async Task<byte[]> ReadChunkAsync(int start, int size, CancellationToken ct)
    {
        var request = new byte[8];
        BinaryPrimitives.WriteInt32LittleEndian(request, start);
        BinaryPrimitives.WriteInt32LittleEndian(request.AsSpan(4), size);
        var reply = await SendAsync(ZkProtocol.ReadBuffer, request, ct);
        if (reply.Command == ZkProtocol.Data) return reply.Data;

        // Otherwise: "prepare data", one or more data frames, then "ok".
        Expect(reply, ZkProtocol.PrepareData);
        using var chunk = new MemoryStream();
        while (true)
        {
            var next = await ReceiveAsync(ct);
            if (next.Command == ZkProtocol.AckOk) break;
            chunk.Write(Expect(next, ZkProtocol.Data).Data);
            if (chunk.Length > size) throw new DeviceException("The device sent more data than asked for.");
        }
        if (chunk.Length != size) throw new DeviceException("The device sent an incomplete chunk.");
        return chunk.ToArray();
    }

    private sealed record Reply(ushort Command, ushort Session, byte[] Data);

    private static Reply Expect(Reply reply, ushort command) =>
        reply.Command == command ? reply : throw new DeviceException($"Unexpected reply {reply.Command} from the device.");

    private async Task<Reply> SendAsync(ushort command, byte[] data, CancellationToken ct)
    {
        using (var limit = Limit(ct))
            await Stream.WriteAsync(ZkProtocol.Frame(command, _session, _reply, data), limit.Token);
        return await ReceiveAsync(ct);
    }

    private async Task<Reply> ReceiveAsync(CancellationToken ct)
    {
        using var limit = Limit(ct);
        try
        {
            var head = new byte[8];
            await Stream.ReadExactlyAsync(head, limit.Token);
            var length = BinaryPrimitives.ReadInt32LittleEndian(head.AsSpan(4));
            if (!head.AsSpan(0, 4).SequenceEqual(ZkProtocol.Magic) || length < 8 || length > MaxFrame)
                throw new DeviceException("The device sent a frame this connector does not understand.");
            var payload = new byte[length];
            await Stream.ReadExactlyAsync(payload, limit.Token);
            _reply = BinaryPrimitives.ReadUInt16LittleEndian(payload.AsSpan(6));
            return new Reply(BinaryPrimitives.ReadUInt16LittleEndian(payload), BinaryPrimitives.ReadUInt16LittleEndian(payload.AsSpan(4)), payload[8..]);
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested) { throw new DeviceException("The device did not answer in time.", "UNREACHABLE"); }
        catch (EndOfStreamException) { throw new DeviceException("The device closed the connection."); }
    }

    private NetworkStream Stream => _stream ?? throw new DeviceException("Not connected to the device.");

    private CancellationTokenSource Limit(CancellationToken ct)
    {
        var source = CancellationTokenSource.CreateLinkedTokenSource(ct);
        source.CancelAfter(timeout);
        return source;
    }

    /// <summary>Ends the session so the device does not keep it open.</summary>
    public async ValueTask DisposeAsync()
    {
        if (_stream is not null && _session != 0)
        {
            try { await SendAsync(ZkProtocol.Exit, [], CancellationToken.None); }
            catch (Exception ex) when (ex is DeviceException or IOException) { }
        }
        _tcp.Dispose();
    }
}
