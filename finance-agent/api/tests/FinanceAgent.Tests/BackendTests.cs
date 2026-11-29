using System.Net;
using FinanceAgent.Core;

namespace FinanceAgent.Tests;

public class BackendTests
{
    private const string OkPage =
        """{"$id":"1","errorCode":"","errorMessage":"","nextRecId":0,"items":[{"$id":"2","vendorAccount":"V-1001","vendorName":"Example Vendor","invoiceNumber":"INV-10001","invoiceDate":"2024-12-01","dueDate":"2025-01-01","currencyCode":"INR","outstandingAmount":125000.0}]}""";

    private static D365FinanceBackend Backend(StubHandler handler, TimeSpan? timeout = null) => new(
        new HttpClient(handler),
        new D365Options
        {
            BaseUrl = new Uri("https://d365.example.test/"),
            RetryDelay = TimeSpan.Zero,
            Timeout = timeout ?? TimeSpan.FromSeconds(5),
        },
        new FixedTokenProvider());

    private static Task<BackendInvoicePage> Get(D365FinanceBackend backend) =>
        backend.GetOverdueInvoicesAsync(Sample.OverdueRequest, 0, "user-token", "correlation-1", CancellationToken.None);

    [Fact]
    public async Task Calls_the_fixed_service_path_with_the_delegated_token()
    {
        var handler = new StubHandler(StubHandler.Reply(HttpStatusCode.OK, OkPage));

        var page = await Get(Backend(handler));

        var sent = Assert.Single(handler.Requests);
        Assert.Equal(
            "https://d365.example.test/api/services/FCC_FinanceAgentServiceGroup/FCC_FinanceAgentService/getOverdueVendorInvoices",
            sent.Uri.AbsoluteUri);
        Assert.Equal("Bearer downstream-token", sent.Authorization);
        Assert.StartsWith("{\"_request\":{\"dataAreaId\":\"USMF\"", sent.Body);
        Assert.Equal(125000m, Assert.Single(page.Items).OutstandingAmount);
    }

    [Theory]
    [InlineData(HttpStatusCode.Unauthorized, "AUTHENTICATION_REQUIRED", 1)]
    [InlineData(HttpStatusCode.Forbidden, "AUTHORIZATION_DENIED", 1)]
    [InlineData(HttpStatusCode.InternalServerError, "D365_VALIDATION_FAILED", 1)]
    [InlineData(HttpStatusCode.Redirect, "D365_VALIDATION_FAILED", 1)]
    [InlineData(HttpStatusCode.TooManyRequests, "UPSTREAM_UNAVAILABLE", 2)]
    [InlineData(HttpStatusCode.ServiceUnavailable, "UPSTREAM_UNAVAILABLE", 2)]
    [InlineData(HttpStatusCode.GatewayTimeout, "TIMEOUT", 2)]
    public async Task Maps_http_failures_and_retries_only_retryable_ones(HttpStatusCode status, string code, int attempts)
    {
        var handler = new StubHandler(StubHandler.Reply(status));

        var error = await Assert.ThrowsAsync<FinanceAgentException>(() => Get(Backend(handler)));

        Assert.Equal(code, error.Code);
        Assert.Equal(attempts, handler.Requests.Count);
    }

    [Fact]
    public async Task Recovers_on_the_retry()
    {
        var handler = new StubHandler(
            StubHandler.Reply(HttpStatusCode.ServiceUnavailable), StubHandler.Reply(HttpStatusCode.OK, OkPage));

        Assert.Single((await Get(Backend(handler))).Items);
    }

    [Theory]
    [InlineData("""{"errorCode":"AUTHORIZATION_DENIED","items":[]}""", "AUTHORIZATION_DENIED")]
    [InlineData("""{"errorCode":"SOMETHING_ELSE","items":[]}""", "D365_VALIDATION_FAILED")]
    [InlineData("""{}""", "D365_VALIDATION_FAILED")]
    [InlineData("<html>", "D365_VALIDATION_FAILED")]
    public async Task Never_treats_an_error_as_an_empty_result(string json, string code)
    {
        var handler = new StubHandler(StubHandler.Reply(HttpStatusCode.OK, json));

        var error = await Assert.ThrowsAsync<FinanceAgentException>(() => Get(Backend(handler)));

        Assert.Equal(code, error.Code);
    }

    [Fact]
    public async Task Reports_a_timeout()
    {
        var handler = new StubHandler(() => throw new TaskCanceledException());

        var error = await Assert.ThrowsAsync<FinanceAgentException>(() => Get(Backend(handler)));

        Assert.Equal("TIMEOUT", error.Code);
    }
}
