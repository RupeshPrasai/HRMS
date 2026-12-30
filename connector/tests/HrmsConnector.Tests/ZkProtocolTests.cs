using HrmsConnector.Service.Devices;
using HrmsConnector.Service.Devices.Zk;
using Xunit;

namespace HrmsConnector.Tests;

/// <summary>The expected bytes were captured from a K40 Pro, firmware 6.60 (comm key 0, one test punch).</summary>
public class ZkProtocolTests
{
    private static byte[] Hex(string s) => Convert.FromHexString(s);

    [Fact]
    public void Builds_the_connect_frame() =>
        Assert.Equal(Hex("5050827d08000000e80317fc00000000"), ZkProtocol.Frame(ZkProtocol.Connect, 0, ushort.MaxValue - 1, []));

    [Fact]
    public void Builds_the_login_frame_for_comm_key_zero() =>
        Assert.Equal(Hex("5050827d0c0000004e04ab0472280100617d3251"),
            ZkProtocol.Frame(ZkProtocol.Auth, 0x2872, 0, ZkProtocol.ScrambleCommKey(0, 0x2872)));

    [Fact]
    public void Parses_a_captured_record()
    {
        var buffer = Hex("28000000" + "0100" + "31" + new string('0', 46) + "01" + "d3d5b733" + "ff" + new string('0', 16));
        var punch = Assert.Single(ZkProtocol.ParseAttendance(buffer, 1));
        Assert.Equal(new DevicePunch("1", new DateTime(2026, 12, 30, 15, 50, 43), 1, 255), punch);
    }

    [Fact]
    public void Refuses_a_record_size_it_has_not_seen()
    {
        var buffer = Hex("10000000" + new string('0', 32));
        Assert.Throws<DeviceException>(() => ZkProtocol.ParseAttendance(buffer, 1));
    }

    [Fact]
    public void An_empty_log_gives_no_punches() => Assert.Empty(ZkProtocol.ParseAttendance([], 0));
}
