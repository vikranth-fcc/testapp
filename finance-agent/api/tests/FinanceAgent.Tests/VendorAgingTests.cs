using System.Net;
using System.Text.Json;
using FinanceAgent.Core;

namespace FinanceAgent.Tests;

public class VendorAgingTests
{
    private const string Body =
        """{"dataAreaId":"USMF","asOfDate":"2025-01-31","currencyCode":"USD","bucketDays":[30,60]}""";

    private static List<BackendAgingBucket> Buckets() =>
    [
        new("NoDueDate", 0, 0, 0, 0),
        new("NotDue", 0, 0, 100.10m, 1),
        new("PastDue", 1, 30, 200.20m, 2),
        new("PastDue", 31, 60, 0, 0),
        new("PastDueOpenEnded", 61, 0, 0.05m, 1),
    ];

    private static BackendAging Aging(List<BackendAgingBucket>? items = null) => new(items ?? Buckets(), 300.35m, 4);

    private readonly FakeBackend _backend = new() { Aging = Aging() };
    private readonly CapturingLogger<ApiPipeline> _log = new();

    private Task<ApiResult> Run(string body = Body, string? token = null) =>
        new ApiPipeline(Tokens.Validator(), new FinanceAgentOperations(_backend, Sample.Paging, TimeProvider.System), _log)
            .RunAsync(FinanceOperation.SummarizeVendorAging, token ?? Tokens.Bearer(), null, body, CancellationToken.None);

    private static string Code(ApiResult result) => Assert.IsType<ErrorResponse>(result.Body).Code;

    [Fact]
    public async Task Reports_every_bucket_with_totals_source_and_basis()
    {
        var response = Assert.IsType<VendorAgingResponse>((await Run()).Body);

        Assert.Equal("OpenVendorInvoiceAging", response.ReportType);
        Assert.Equal("D365 Finance", response.SourceSystem);
        Assert.Equal(("USMF", "2025-01-31", "USD", true),
            (response.DataAreaId, response.AsOfDate, response.CurrencyCode, response.IsComplete));
        Assert.Contains("not net payables", response.CalculationBasis);
        Assert.Contains("not a financial statement", response.CalculationBasis);
        Assert.NotEmpty(response.RetrievedAtUtc);
        Assert.Equal(300.35m, response.TotalOutstandingAmount);
        Assert.Equal(response.TotalOutstandingAmount, response.Items.Sum(b => b.OutstandingAmount));
        Assert.Equal(
            [("NoDueDate", null, null), ("NotDue", null, null), ("PastDue", 1, 30), ("PastDue", 31, 60),
                ("PastDueOpenEnded", 61, (int?)null)],
            response.Items.Select(b => (b.Category, b.FromDaysPastDue, b.ToDaysPastDue)));
    }

    [Fact]
    public async Task The_response_matches_the_contract()
    {
        var response = (await Run()).Body;
        var json = JsonSerializer.Serialize(response, response.GetType(), new JsonSerializerOptions(JsonSerializerDefaults.Web));

        Assert.True(ContractTests.Matches("summarizeVendorAging", "output", json), json);
        Assert.True(ContractTests.Matches("summarizeVendorAging", "input", Body));
    }

    [Theory]
    [InlineData(",\"bucketDays\":[30,60]", "")]
    [InlineData("[30,60]", "[]")]
    [InlineData("[30,60]", "null")]
    [InlineData("[30,60]", "[0,30]")]
    [InlineData("[30,60]", "[60,30]")]
    [InlineData("[30,60]", "[30,30]")]
    [InlineData("[30,60]", "[30,3651]")]
    [InlineData("[30,60]", "[1,2,3,4,5,6,7]")]
    [InlineData("[30,60]", "[30.5]")]
    [InlineData("[30,60]", "[null]")]
    [InlineData("[30,60]", "[30,60],\"vendorAccount\":\"V-1\"")]
    public async Task Bucket_limits_are_required_and_validated(string find, string replace)
    {
        Assert.Equal("INVALID_PARAMETER", Code(await Run(Body.Replace(find, replace))));
        Assert.Equal(0, _backend.Calls);
    }

    public static TheoryData<string> BadReplies() => new()
    {
        "missing bucket", "extra bucket", "reordered", "wrong limit", "negative", "count without amount",
        "amount without count", "total amount", "total lines",
    };

    [Theory]
    [MemberData(nameof(BadReplies))]
    public async Task An_inconsistent_D365_report_is_rejected(string fault)
    {
        var items = Buckets();
        var total = 300.35m;
        var lines = 4;

        switch (fault)
        {
            case "missing bucket": items.RemoveAt(3); break;
            case "extra bucket": items.Add(new("PastDueOpenEnded", 61, 0, 0, 0)); break;
            case "reordered": (items[0], items[1]) = (items[1], items[0]); break;
            case "wrong limit": items[2] = items[2] with { ToDaysPastDue = 29 }; break;
            case "negative": items[1] = items[1] with { OutstandingAmount = -100.10m }; total -= 200.20m; break;
            case "count without amount": items[3] = items[3] with { InvoiceLineCount = 1 }; lines++; break;
            case "amount without count": items[3] = items[3] with { OutstandingAmount = 1 }; total++; break;
            case "total amount": total += 0.01m; break;
            case "total lines": lines++; break;
        }

        _backend.Aging = new(items, total, lines);

        Assert.Equal("D365_VALIDATION_FAILED", Code(await Run()));
    }

    [Fact]
    public async Task A_denied_company_returns_no_figures()
    {
        _backend.Failure = FinanceAgentException.AuthorizationDenied();

        var result = await Run();

        Assert.Equal(403, result.Status);
        Assert.Equal("AUTHORIZATION_DENIED", Code(result));
    }

    [Fact]
    public async Task Requires_a_signed_in_user()
    {
        Assert.Equal(401, (await Run(token: "Bearer nonsense")).Status);
        Assert.Equal(0, _backend.Calls);
    }

    [Fact]
    public async Task The_audit_record_holds_no_amounts()
    {
        await Run();

        var log = string.Join('\n', _log.Lines);
        Assert.Contains("SummarizeVendorAging", log);
        Assert.DoesNotContain("300.35", log);
        Assert.DoesNotContain("200.20", log);
    }

    private const string Reply =
        """{"errorCode":"","isComplete":true,"totalOutstandingAmount":5,"totalInvoiceLineCount":1,"items":[{"category":"NotDue","fromDaysPastDue":0,"toDaysPastDue":0,"outstandingAmount":5,"invoiceLineCount":1}]}""";

    private static Task<BackendAging> Call(StubHandler handler) =>
        new D365FinanceBackend(
                new HttpClient(handler),
                new D365Options { BaseUrl = new Uri("https://d365.example.test/"), RetryDelay = TimeSpan.Zero },
                new FixedTokenProvider())
            .GetVendorAgingAsync(RequestParser.ParseVendorAging(Body), "user-token", "correlation-1", CancellationToken.None);

    [Fact]
    public async Task Calls_the_fixed_operation_with_the_delegated_token_and_the_chosen_limits()
    {
        var handler = new StubHandler(StubHandler.Reply(HttpStatusCode.OK, Reply));

        await Call(handler);

        var sent = Assert.Single(handler.Requests);
        Assert.EndsWith("/FCC_FinanceAgentService/summarizeVendorAging", sent.Uri.AbsolutePath);
        Assert.Equal("Bearer downstream-token", sent.Authorization);
        Assert.Contains("\"bucketDays\":[30,60]", sent.Body);
    }

    [Theory]
    [InlineData("\"isComplete\":true,", "")]
    [InlineData("\"isComplete\":true", "\"isComplete\":false")]
    [InlineData("\"totalOutstandingAmount\":5,", "")]
    [InlineData("\"totalInvoiceLineCount\":1,", "")]
    [InlineData("\"outstandingAmount\":5,", "")]
    [InlineData("\"toDaysPastDue\":0,", "")]
    public async Task An_incomplete_D365_report_is_rejected(string find, string replace)
    {
        var handler = new StubHandler(StubHandler.Reply(HttpStatusCode.OK, Reply.Replace(find, replace)));

        var error = await Assert.ThrowsAsync<FinanceAgentException>(() => Call(handler));

        Assert.Equal("D365_VALIDATION_FAILED", error.Code);
    }
}
