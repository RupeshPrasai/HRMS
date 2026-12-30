using System.Buffers.Binary;
using System.Text;

namespace HrmsConnector.Service.Devices.Zk;

/// <summary>
/// Byte formats of the ZKTeco TCP protocol, as seen on a K40 Pro (firmware 6.60, Sep 10 2019).
/// Not an official ZKTeco specification. All numbers are little-endian.
/// Frame: 50 50 82 7D | payload length (4) | command (2) | checksum (2) | session (2) | reply (2) | data.
/// </summary>
public static class ZkProtocol
{
    // Only session and read commands are listed. There is deliberately no write, clear or delete command here.
    public const ushort Connect = 1000, Exit = 1001, Auth = 1102, ReadOption = 11, ReadSizes = 50;
    public const ushort PrepareBuffer = 1503, ReadBuffer = 1504, FreeBuffer = 1502;
    public const ushort PrepareData = 1500, Data = 1501, AckOk = 2000, AckUnauthorized = 2005;

    public static readonly byte[] Magic = [0x50, 0x50, 0x82, 0x7D];
    public const int RecordSize = 40;

    /// <summary>Builds a whole frame. The checksum covers the previous reply id; the frame carries the next one.</summary>
    public static byte[] Frame(ushort command, ushort session, ushort previousReply, ReadOnlySpan<byte> data)
    {
        var payload = new byte[8 + data.Length];
        BinaryPrimitives.WriteUInt16LittleEndian(payload, command);
        BinaryPrimitives.WriteUInt16LittleEndian(payload.AsSpan(4), session);
        BinaryPrimitives.WriteUInt16LittleEndian(payload.AsSpan(6), previousReply);
        data.CopyTo(payload.AsSpan(8));

        var checksum = Checksum(payload);
        BinaryPrimitives.WriteUInt16LittleEndian(payload.AsSpan(2), checksum);
        var next = previousReply + 1;
        if (next >= ushort.MaxValue) next -= ushort.MaxValue;
        BinaryPrimitives.WriteUInt16LittleEndian(payload.AsSpan(6), (ushort)next);

        var frame = new byte[8 + payload.Length];
        Magic.CopyTo(frame, 0);
        BinaryPrimitives.WriteInt32LittleEndian(frame.AsSpan(4), payload.Length);
        payload.CopyTo(frame, 8);
        return frame;
    }

    private static ushort Checksum(ReadOnlySpan<byte> bytes)
    {
        var sum = 0;
        var i = 0;
        for (; i + 1 < bytes.Length; i += 2)
        {
            sum += bytes[i] | (bytes[i + 1] << 8);
            if (sum > ushort.MaxValue) sum -= ushort.MaxValue;
        }
        if (i < bytes.Length) sum += bytes[i];
        while (sum > ushort.MaxValue) sum -= ushort.MaxValue;
        var result = ~sum;
        while (result < 0) result += ushort.MaxValue;
        return (ushort)result;
    }

    /// <summary>
    /// The login value sent after the device answers "unauthorized": the comm key with its bits reversed,
    /// plus the session id, XORed with "ZKSO", halves swapped, then XORed with a tick byte.
    /// </summary>
    public static byte[] ScrambleCommKey(uint commKey, ushort session, byte ticks = 50)
    {
        uint reversed = 0;
        for (var bit = 0; bit < 32; bit++)
            reversed = (reversed << 1) | ((commKey >> bit) & 1);

        Span<byte> b = stackalloc byte[4];
        BinaryPrimitives.WriteUInt32LittleEndian(b, unchecked(reversed + session));
        b[0] ^= (byte)'Z';
        b[1] ^= (byte)'K';
        b[2] ^= (byte)'S';
        b[3] ^= (byte)'O';
        return [(byte)(b[2] ^ ticks), (byte)(b[3] ^ ticks), ticks, (byte)(b[1] ^ ticks)];
    }

    /// <summary>Decodes the device's packed local date and time (months are counted as 31 days).</summary>
    public static DateTime DecodeTime(uint value)
    {
        var second = (int)(value % 60); value /= 60;
        var minute = (int)(value % 60); value /= 60;
        var hour = (int)(value % 24); value /= 24;
        var day = (int)(value % 31) + 1; value /= 31;
        var month = (int)(value % 12) + 1; value /= 12;
        return new DateTime(2000 + (int)value, month, day, hour, minute, second, DateTimeKind.Unspecified);
    }

    /// <summary>
    /// Parses the attendance buffer: total size (4), then 40-byte records:
    /// internal id (2), PIN text (24), verify mode (1), time (4), punch state (1), reserved (8).
    /// </summary>
    public static IReadOnlyList<DevicePunch> ParseAttendance(ReadOnlySpan<byte> buffer, int recordCount)
    {
        if (recordCount == 0) return [];
        if (buffer.Length < 4) throw new DeviceException("The attendance reply is too short.");
        var size = BinaryPrimitives.ReadInt32LittleEndian(buffer);
        var records = buffer[4..];
        if (size != records.Length || size % RecordSize != 0 || size / RecordSize < recordCount)
            throw new DeviceException($"Unexpected attendance format: {records.Length} bytes for {recordCount} records. Only {RecordSize}-byte records are supported.");

        var punches = new List<DevicePunch>(size / RecordSize);
        for (var at = 0; at < size; at += RecordSize)
        {
            var r = records.Slice(at, RecordSize);
            var pinBytes = r.Slice(2, 24);
            var end = pinBytes.IndexOf((byte)0);
            var pin = Encoding.ASCII.GetString(end < 0 ? pinBytes : pinBytes[..end]);
            punches.Add(new DevicePunch(pin, DecodeTime(BinaryPrimitives.ReadUInt32LittleEndian(r.Slice(27, 4))), r[26], r[31]));
        }
        return punches;
    }
}
