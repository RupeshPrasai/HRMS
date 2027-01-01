using HrmsConnector.Service.Cloud;
using Xunit;

namespace HrmsConnector.Tests;

public class HrmsAddressTests
{
    [Theory]
    [InlineData("https://hrms.example.com")]
    [InlineData("http://localhost:3001")]
    [InlineData("http://127.0.0.1:3001")]
    public void Accepts_https_and_this_computer(string address) =>
        Assert.EndsWith("/", HrmsClient.ValidateBaseUrl(address, allowHttp: false).ToString());

    [Theory]
    [InlineData("http://hrms.example.com")]
    [InlineData("http://192.168.1.10:3001")]
    [InlineData("hrms.example.com")]
    public void Refuses_plain_http_across_a_network(string address) =>
        Assert.Throws<ArgumentException>(() => HrmsClient.ValidateBaseUrl(address, allowHttp: false));
}
