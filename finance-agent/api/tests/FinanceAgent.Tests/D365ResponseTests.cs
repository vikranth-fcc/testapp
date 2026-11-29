using System.Net;
using System.Text;
using FinanceAgent.Core;

namespace FinanceAgent.Tests;

/// <summary>
/// A D365 reply that is incomplete, malformed or ignores the request must never become a figure.
/// Runs the real backend, operations and parser against stubbed HTTP replies.
/// </summary>
public class D365ResponseTests
{
    private const string Balance =
        """{"$id":"2","vendorAccount":"V-1","vendorName":"A","currencyCode":"INR","outstandingAmount":10.5,"invoiceCount":1,"rank":1}""";

    private const string Invoice =
        """{"vendorAccount":"V-1","vendorName":"A","invoiceNumber":"I-1","invoiceDate":"2024-12-01","dueDate":"2025-01-01","currencyCode":"INR","outstandingAmount":125000}""";

    private static async Task<ApiResult> Run(FinanceOperation operation, string requestBody, string reply)
    {
        var backend = new D365FinanceBackend(
            new HttpClient(new StubHandler(StubHandler.Reply(HttpStatusCode.OK, reply))),
            new D365Options { BaseUrl = new Uri("https://d365.example.test/"), RetryDelay = TimeSpan.Zero },
            new FixedTokenProvider());
        var pipeline = new ApiPipeline(
            Tokens.Validator(),
            new FinanceAgentOperations(backend, Sample.Paging, TimeProvider.System),
            new CapturingLogger<ApiPipeline>());

        return await pipeline.RunAsync(operation, Tokens.Bearer(), null, requestBody, CancellationToken.None);
    }

    private static Task<ApiResult> Balances(string items, string? accounts = null) => Run(
        FinanceOperation.SummarizeVendorBalances,
        accounts is null
            ? Sample.BalancesBody
            : Sample.BalancesBody.Replace("\"top\":2", $"\"top\":2,\"vendorAccounts\":{accounts}"),
        $$"""{"errorCode":"","isComplete":true,"items":[{{items}}]}""");

    private static Task<ApiResult> Overdue(string reply, string? account = null) => Run(
        FinanceOperation.GetOverdueVendorInvoices,
        account is null
            ? Sample.OverdueBody
            : Sample.OverdueBody.Replace("\"pageSize\":100", $"\"pageSize\":100,\"vendorAccount\":\"{account}\""),
        reply);

    private static string Page(string items, string next = "0", string complete = "true") =>
        $$"""{"errorCode":"","nextRecId":{{next}},"isComplete":{{complete}},"items":[{{items}}]}""";

    private static void FailedClosed(ApiResult result)
    {
        var error = Assert.IsType<ErrorResponse>(result.Body);
        Assert.Equal("D365_VALIDATION_FAILED", error.Code);
        Assert.False(error.Retryable);
    }

    [Fact]
    public async Task A_complete_reply_is_accepted()
    {
        Assert.Equal(200, (await Balances(Balance)).Status);
        Assert.Equal(200, (await Overdue(Page(Invoice))).Status);
    }

    [Theory]
    [InlineData("\"vendorAccount\":\"V-1\",")]
    [InlineData("\"vendorName\":\"A\",")]
    [InlineData("\"currencyCode\":\"INR\",")]
    [InlineData("\"outstandingAmount\":10.5,")]
    [InlineData("\"invoiceCount\":1,")]
    public async Task A_balance_with_a_missing_field_is_not_filled_with_a_default(string field) =>
        FailedClosed(await Balances(Balance.Replace(field, string.Empty)));

    [Fact]
    public async Task A_null_row_is_a_bad_reply_not_an_outage()
    {
        FailedClosed(await Balances("null"));
        FailedClosed(await Overdue(Page("null")));
    }

    [Fact]
    public async Task A_page_without_a_next_position_is_not_reported_complete() =>
        FailedClosed(await Overdue($$"""{"errorCode":"","isComplete":true,"items":[{{Invoice}}]}"""));

    [Fact]
    public async Task A_reply_without_an_error_code_is_not_success() =>
        FailedClosed(await Run(FinanceOperation.SummarizeVendorBalances, Sample.BalancesBody, """{"isComplete":true,"items":[]}"""));

    [Theory]
    [InlineData("V-1")]
    [InlineData("v-1")]
    public async Task The_same_vendor_twice_is_rejected(string second) =>
        FailedClosed(await Balances($"{Balance},{Balance.Replace("V-1", second)}"));

    [Fact]
    public async Task A_vendor_that_was_not_requested_is_rejected()
    {
        FailedClosed(await Balances(Balance, accounts: """["V-2"]"""));
        FailedClosed(await Overdue(Page(Invoice), account: "V-2"));
    }

    [Fact]
    public async Task The_requested_vendor_is_matched_ignoring_case() =>
        Assert.Equal(200, (await Balances(Balance, accounts: """["v-1"]""")).Status);

    [Theory]
    [InlineData(" ")]
    [InlineData("   ")]
    [InlineData("V-1 ")]
    [InlineData(" V-1")]
    [InlineData("V-1\\u200d")] // equal to V-1 in the database
    [InlineData("V-1\\u0000")]
    [InlineData("\\ufeff")] // equal to blank in the database
    [InlineData("V-1\\u3000")]
    [InlineData("V\\t1")]
    public void Blank_or_padded_vendor_accounts_are_rejected(string account)
    {
        var overdue = Sample.OverdueBody.Replace("\"pageSize\":100", $"\"pageSize\":100,\"vendorAccount\":\"{account}\"");
        var balances = Sample.BalancesBody.Replace("\"top\":2", $"\"top\":2,\"vendorAccounts\":[\"{account}\"]");

        Assert.Equal("INVALID_PARAMETER",
            Assert.Throws<FinanceAgentException>(() => RequestParser.ParseOverdueInvoices(overdue)).Code);
        Assert.Equal("INVALID_PARAMETER",
            Assert.Throws<FinanceAgentException>(() => RequestParser.ParseVendorBalances(balances)).Code);
    }

    [Theory]
    [InlineData("0", "false")]
    [InlineData("7", "true")]
    [InlineData("0", "null")]
    public async Task An_invoice_page_that_contradicts_itself_is_rejected(string next, string complete) =>
        FailedClosed(await Overdue(Page(Invoice, next, complete)));

    [Theory]
    [InlineData("""{"errorCode":"","isComplete":false,"items":[]}""")]
    [InlineData("""{"errorCode":"","items":[]}""")]
    public async Task Balances_that_are_not_marked_complete_are_rejected(string reply) =>
        FailedClosed(await Run(FinanceOperation.SummarizeVendorBalances, Sample.BalancesBody, reply));

    [Fact]
    public async Task A_reply_with_a_repeated_property_is_rejected() =>
        FailedClosed(await Balances(Balance.Replace(
            "\"outstandingAmount\":10.5", "\"outstandingAmount\":10.5,\"outstandingAmount\":0")));

    [Fact]
    public void A_request_with_a_repeated_property_is_rejected() =>
        Assert.Throws<FinanceAgentException>(() => RequestParser.ParseVendorBalances(
            Sample.BalancesBody.Replace("\"top\":2", "\"top\":2,\"top\":100")));

    [Fact]
    public void A_re_encoded_continuation_token_is_rejected()
    {
        var token = Sample.Paging.Create(Sample.OverdueRequest, 10);
        var variants = new List<string> { " " + token, token + " ", token.Insert(8, "\n") };

        // Unused bits before the padding can change without changing the decoded bytes.
        if (token.EndsWith('='))
        {
            var index = token.TrimEnd('=').Length - 1;
            const string alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
            var changed = alphabet[alphabet.IndexOf(token[index]) ^ 1];
            variants.Add(token[..index] + changed + token[(index + 1)..]);
        }

        foreach (var variant in variants)
        {
            Assert.Throws<FinanceAgentException>(
                () => Sample.Paging.Read(Sample.OverdueRequest with { ContinuationToken = variant }));
        }
    }

    [Fact]
    public void A_correctly_signed_token_of_another_version_or_position_is_rejected()
    {
        var key = Sample.NewKey();
        var tokens = new ContinuationToken(PagingOptions.FromBase64(key));
        var parts = Encoding.UTF8.GetString(Convert.FromBase64String(tokens.Create(Sample.OverdueRequest, 10))).Split('|');

        string Signed(string version, string position)
        {
            var payload = $"{version}|{position}|{parts[2]}";
            var mac = System.Security.Cryptography.HMACSHA256.HashData(
                Convert.FromBase64String(key), Encoding.UTF8.GetBytes(payload));
            return Convert.ToBase64String(Encoding.UTF8.GetBytes($"{payload}|{Convert.ToHexString(mac)}"));
        }

        // Proves the helper signs correctly, so the rejections below are not signature failures.
        Assert.Equal(10, tokens.Read(Sample.OverdueRequest with { ContinuationToken = Signed("2", "10") }));

        foreach (var token in new[] { Signed("1", "10"), Signed("3", "10"), Signed("2", "0"), Signed("2", "-1"), Signed("2", "x") })
        {
            Assert.Throws<FinanceAgentException>(
                () => tokens.Read(Sample.OverdueRequest with { ContinuationToken = token }));
        }
    }
}
