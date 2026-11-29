using System.Security.Cryptography;
using FinanceAgent.Core;
using Microsoft.IdentityModel.Tokens;

namespace FinanceAgent.Tests;

public class PipelineTests
{
    private readonly FakeBackend _backend = new();
    private readonly CapturingLogger<ApiPipeline> _log = new();

    private Task<ApiResult> Run(
        string? authorization = null, string body = Sample.OverdueBody,
        FinanceOperation operation = FinanceOperation.GetOverdueVendorInvoices, string? correlation = null) =>
        new ApiPipeline(Tokens.Validator(), new FinanceAgentOperations(_backend, Sample.Paging, TimeProvider.System), _log)
            .RunAsync(operation, authorization ?? Tokens.Bearer(), correlation, body, CancellationToken.None);

    private static string Code(ApiResult result) => Assert.IsType<ErrorResponse>(result.Body).Code;

    [Fact]
    public async Task Rejects_tokens_that_are_not_valid_for_this_api()
    {
        var otherKey = new RsaSecurityKey(RSA.Create(2048)) { KeyId = "other" };
        string[] tokens =
        [
            "",
            "Basic abc",
            "Bearer not-a-token",
            Tokens.Bearer(audience: "someone-else"),
            Tokens.Bearer(issuer: "https://login.microsoftonline.com/other/v2.0"),
            Tokens.Bearer(tenant: "other-tenant"),
            Tokens.Bearer(objectId: null),
            Tokens.Bearer(expires: DateTime.UtcNow.AddMinutes(-10)),
            Tokens.Bearer(key: otherKey),
        ];

        foreach (var token in tokens)
        {
            var result = await Run(token);
            Assert.Equal(401, result.Status);
            Assert.Equal("AUTHENTICATION_REQUIRED", Code(result));
        }

        Assert.Equal(0, _backend.Calls);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("Finance.Write")]
    public async Task Rejects_tokens_without_the_delegated_scope(string? scope)
    {
        var result = await Run(Tokens.Bearer(scope: scope));

        Assert.Equal(403, result.Status);
        Assert.Equal(0, _backend.Calls);
    }

    [Fact]
    public async Task Returns_invoices_with_source_metadata()
    {
        _backend.Page = new([Sample.Invoice()], 0);

        var result = await Run(correlation: "abcd1234-test");

        var body = Assert.IsType<OverdueInvoicesResponse>(result.Body);
        Assert.Equal(200, result.Status);
        Assert.Equal("abcd1234-test", body.CorrelationId);
        Assert.Equal("D365 Finance", body.SourceSystem);
        Assert.True(body.IsComplete);
        Assert.Null(body.ContinuationToken);
        Assert.Equal("Open", Assert.Single(body.Items).Status);
    }

    [Fact]
    public async Task Marks_paged_results_incomplete_and_continues()
    {
        _backend.Page = new([Sample.Invoice()], 42);
        var first = Assert.IsType<OverdueInvoicesResponse>((await Run()).Body);

        Assert.False(first.IsComplete);

        _backend.Page = new([Sample.Invoice()], 0);
        var second = await Run(body: Sample.OverdueBody.Replace(
            "\"pageSize\":100", $"\"pageSize\":100,\"continuationToken\":\"{first.ContinuationToken}\""));

        Assert.Equal(200, second.Status);
        Assert.Equal(42, _backend.LastAfterRecId);
    }

    [Theory]
    [InlineData(99999, "2025-01-01", "INR")]
    [InlineData(125000, "2025-01-31", "INR")]
    [InlineData(125000, "2025-01-01", "USD")]
    public async Task Fails_closed_when_a_row_breaks_the_filters(int amount, string due, string currency)
    {
        _backend.Page = new([Sample.Invoice(amount, due, currency)], 0);

        Assert.Equal("D365_VALIDATION_FAILED", Code(await Run()));
    }

    [Fact]
    public async Task Ranks_balances_with_ties_by_account()
    {
        _backend.Balances =
        [
            new("V-2", "B", "INR", 50, 2),
            new("V-1", "A", "INR", 50, 1),
        ];

        var result = await Run(body: Sample.BalancesBody, operation: FinanceOperation.SummarizeVendorBalances);

        var items = Assert.IsType<VendorBalancesResponse>(result.Body).Items;
        Assert.Equal(["V-1", "V-2"], items.Select(i => i.VendorAccount));
        Assert.Equal([1, 2], items.Select(i => i.Rank));
    }

    [Fact]
    public async Task Fails_closed_when_D365_returns_more_vendors_than_requested()
    {
        _backend.Balances = [new("V-1", "A", "INR", 3, 1), new("V-2", "B", "INR", 2, 1), new("V-3", "C", "INR", 1, 1)];

        var result = await Run(body: Sample.BalancesBody, operation: FinanceOperation.SummarizeVendorBalances);

        Assert.Equal("D365_VALIDATION_FAILED", Code(result));
    }

    [Fact]
    public async Task Audit_records_the_request_without_tokens_or_data()
    {
        _backend.Page = new([Sample.Invoice()], 0);
        var token = Tokens.Bearer();

        await Run(token);

        var log = string.Join('\n', _log.Lines);
        Assert.Contains("user-object-id", log);
        Assert.Contains("USMF", log);
        Assert.DoesNotContain(token[7..], log);
        Assert.DoesNotContain("125000", log);
        Assert.DoesNotContain("Example Vendor", log);
    }

    [Fact]
    public async Task Unexpected_errors_do_not_leak_details()
    {
        _backend.Failure = new InvalidCastException("secret upstream detail");

        var result = await Run();

        var error = Assert.IsType<ErrorResponse>(result.Body);
        Assert.Equal(503, result.Status);
        Assert.DoesNotContain("secret", error.Message);
        Assert.DoesNotContain("secret upstream detail", string.Join('\n', _log.Lines));
    }

    [Fact]
    public async Task Replaces_an_unsafe_correlation_id()
    {
        var result = await Run(correlation: "bad id\r\ninjected");

        Assert.True(Guid.TryParse(result.CorrelationId, out _));
    }
}
