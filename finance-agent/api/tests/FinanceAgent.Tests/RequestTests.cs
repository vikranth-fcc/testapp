using FinanceAgent.Core;

namespace FinanceAgent.Tests;

public class RequestTests
{
    private static string Code(Action action) => Assert.Throws<FinanceAgentException>(action).Code;

    [Fact]
    public void Valid_overdue_request_is_parsed()
    {
        var request = Sample.OverdueRequest;

        Assert.Equal("USMF", request.DataAreaId);
        Assert.Equal(100000m, request.MinimumOutstandingAmount);
        Assert.Null(request.VendorAccount);
    }

    [Theory]
    [InlineData("\"USMF\"", "\"*\"")]
    [InlineData("\"USMF\"", "\"USMF,DEMF\"")]
    [InlineData("\"USMF\"", "\"USMF\\n\"")]
    [InlineData("\"INR\"", "\"inr\"")]
    [InlineData("2025-01-31", "31/01/2025")]
    [InlineData("2025-01-31", "2025-02-30")]
    [InlineData(":100000", ":0")]
    [InlineData(":100000", ":-5")]
    [InlineData(":100000", ":\"100000\"")]
    [InlineData("\"pageSize\":100", "\"pageSize\":0")]
    [InlineData("\"pageSize\":100", "\"pageSize\":101")]
    [InlineData("\"pageSize\":100", "\"pageSize\":100,\"$filter\":\"x\"")]
    [InlineData("\"pageSize\":100", "\"pageSize\":100,\"entity\":\"VendTable\"")]
    public void Invalid_overdue_values_are_rejected(string find, string replace) =>
        Assert.Equal("INVALID_PARAMETER",
            Code(() => RequestParser.ParseOverdueInvoices(Sample.OverdueBody.Replace(find, replace))));

    [Theory]
    [InlineData("")]
    [InlineData("null")]
    [InlineData("[]")]
    [InlineData("not json")]
    public void Malformed_bodies_are_rejected(string body) =>
        Assert.Equal("INVALID_PARAMETER", Code(() => RequestParser.ParseOverdueInvoices(body)));

    [Fact]
    public void Missing_company_has_its_own_code() =>
        Assert.Equal("COMPANY_CONTEXT_REQUIRED",
            Code(() => RequestParser.ParseOverdueInvoices(Sample.OverdueBody.Replace("\"dataAreaId\":\"USMF\",", ""))));

    [Theory]
    [InlineData("\"top\":0")]
    [InlineData("\"top\":101")]
    [InlineData("\"top\":2,\"vendorAccounts\":[\"\"]")]
    [InlineData("\"top\":2,\"vendorAccounts\":[null]")]
    public void Invalid_balance_values_are_rejected(string replace) =>
        Assert.Equal("INVALID_PARAMETER",
            Code(() => RequestParser.ParseVendorBalances(Sample.BalancesBody.Replace("\"top\":2", replace))));

    [Fact]
    public void Continuation_token_round_trips()
    {
        var request = Sample.OverdueRequest;
        var next = request with { ContinuationToken = ContinuationToken.Create(request, 5637144576) };

        Assert.Equal(5637144576, ContinuationToken.Read(next));
    }

    [Fact]
    public void Continuation_token_is_bound_to_its_filters()
    {
        var request = Sample.OverdueRequest;
        var other = request with { DataAreaId = "DEMF", ContinuationToken = ContinuationToken.Create(request, 10) };

        Assert.Equal("INVALID_PARAMETER", Code(() => ContinuationToken.Read(other)));
    }

    [Theory]
    [InlineData("garbage")]
    [InlineData("MXw1fHh4")]
    public void Forged_continuation_token_is_rejected(string token) =>
        Assert.Equal("INVALID_PARAMETER",
            Code(() => ContinuationToken.Read(Sample.OverdueRequest with { ContinuationToken = token })));
}
