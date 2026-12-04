using System.Text.Json;
using System.Text.Json.Nodes;
using FinanceAgent.Core;
using Json.Schema;

namespace FinanceAgent.Tests;

/// <summary>Keeps the code, the JSON Schema and the connector definition aligned.</summary>
public class ContractTests
{
    private static readonly JsonNode Contracts =
        JsonNode.Parse(File.ReadAllText(Sample.RepositoryFile("finance-agent", "tool-contracts.json")))!;

    private static readonly JsonNode Swagger = JsonNode.Parse(
        File.ReadAllText(Sample.RepositoryFile("finance-agent", "connector", "finance-agent.swagger.json")))!;

    internal static bool Matches(string tool, string part, string json)
    {
        var schema = new JsonObject
        {
            ["$schema"] = "https://json-schema.org/draft/2020-12/schema",
            ["definitions"] = Contracts["definitions"]!.DeepClone(),
            ["$ref"] = $"#/definitions/{tool}/properties/{part}",
        };

        return JsonSchema.FromText(schema.ToJsonString())
            .Evaluate(JsonNode.Parse(json), new EvaluationOptions { RequireFormatValidation = true })
            .IsValid;
    }

    private static string Serialize(object value) =>
        JsonSerializer.Serialize(value, value.GetType(), new JsonSerializerOptions(JsonSerializerDefaults.Web));

    private static FinanceAgentOperations Operations(FakeBackend backend) => new(backend, Sample.Paging, TimeProvider.System);

    [Fact]
    public async Task Overdue_response_matches_the_contract()
    {
        var backend = new FakeBackend { Page = new([Sample.Invoice()], 7) };

        var response = await Operations(backend).GetOverdueVendorInvoicesAsync(
            Sample.OverdueRequest, "token", "correlation-1", CancellationToken.None);

        var json = Serialize(response);
        Assert.True(Matches("getOverdueVendorInvoices", "output", json), json);
        Assert.False(Matches("getOverdueVendorInvoices", "output", json.Replace("{\"correlationId\"", "{\"extra\":1,\"correlationId\"")));
    }

    [Fact]
    public async Task Balance_response_matches_the_contract()
    {
        var backend = new FakeBackend { Balances = [new("V-1001", "Example Vendor", "INR", 325000, 4)] };

        var response = await Operations(backend).SummarizeVendorBalancesAsync(
            RequestParser.ParseVendorBalances(Sample.BalancesBody), "token", "correlation-1", CancellationToken.None);

        var json = Serialize(response);
        Assert.True(Matches("summarizeVendorBalances", "output", json), json);
    }

    [Fact]
    public void Sample_requests_match_the_contract()
    {
        Assert.True(Matches("getOverdueVendorInvoices", "input", Sample.OverdueBody));
        Assert.True(Matches("summarizeVendorBalances", "input", Sample.BalancesBody));
    }

    [Theory]
    [InlineData("\"V-1\"", true)]
    [InlineData("\"V 1\"", true)]
    [InlineData("\"\"", false)]
    [InlineData("\" \"", false)]
    [InlineData("\"V-1 \"", false)]
    [InlineData("\" V-1\"", false)]
    public void Contract_and_parser_agree_on_vendor_account_lists(string account, bool valid)
    {
        var body = Sample.BalancesBody.Replace("\"top\":2", $"\"top\":2,\"vendorAccounts\":[{account}]");

        Assert.Equal(valid, Matches("summarizeVendorBalances", "input", body));
        Assert.Equal(valid, Parses(() => RequestParser.ParseVendorBalances(body)));
    }

    [Theory]
    [InlineData("\"V-1\"", true)]
    [InlineData("\"\"", true)] // treated as "no vendor filter"
    [InlineData("null", true)]
    [InlineData("\" \"", false)]
    [InlineData("\"V-1 \"", false)]
    public void Contract_and_parser_agree_on_the_single_vendor_filter(string account, bool valid)
    {
        var body = Sample.OverdueBody.Replace("\"pageSize\":100", $"\"pageSize\":100,\"vendorAccount\":{account}");

        Assert.Equal(valid, Matches("getOverdueVendorInvoices", "input", body));
        Assert.Equal(valid, Parses(() => RequestParser.ParseOverdueInvoices(body)));
    }

    private static bool Parses(Action parse)
    {
        try
        {
            parse();
            return true;
        }
        catch (FinanceAgentException)
        {
            return false;
        }
    }

    [Theory]
    [InlineData("getOverdueVendorInvoices", "/finance/vendor-invoices/overdue", "OverdueInvoicesRequest")]
    [InlineData("summarizeVendorBalances", "/finance/vendor-balances/summary", "VendorBalancesRequest")]
    [InlineData("summarizeVendorAging", "/finance/vendor-aging/summary", "VendorAgingRequest")]
    public void Connector_matches_the_contract(string tool, string path, string definition)
    {
        var operation = Swagger["paths"]![path]!["post"]!;
        var input = Contracts["definitions"]![tool]!["properties"]!["input"]!;
        var connector = Swagger["definitions"]![definition]!;

        Assert.Equal(tool, (string)operation["operationId"]!);
        Assert.Equal(Names(input["properties"]!), Names(connector["properties"]!));
        Assert.Equal(Values(input["required"]!), Values(connector["required"]!));
    }

    [Fact]
    public void Connector_exposes_only_the_three_read_operations() =>
        Assert.Equal(3, Swagger["paths"]!.AsObject().Count);

    [Theory]
    [InlineData("getOverdueVendorInvoices", "OverdueBody")]
    [InlineData("summarizeVendorBalances", "BalancesBody")]
    [InlineData("summarizeVendorAging", "AgingBody")]
    public void Direct_connector_matches_the_service_request(string tool, string definition)
    {
        var direct = JsonNode.Parse(File.ReadAllText(
            Sample.RepositoryFile("finance-agent", "connector", "finance-agent-d365-direct.swagger.json")))!;
        var request = direct["definitions"]![definition]!["properties"]!["_request"]!;

        Assert.NotNull(direct["paths"]![$"/{tool}"]!["post"]);
        // The exact set, so that an added action fails here until it is reviewed.
        Assert.Equal(
            new[] { "/getFinancialCloseStatus", "/getOverdueVendorInvoices", "/getUserContext", "/runFinancialQuery", "/summarizeVendorAging", "/summarizeVendorBalances" },
            direct["paths"]!.AsObject().Select(p => p.Key).Order(StringComparer.Ordinal));

        // The direct path pages by position instead of a token, and its service ranks.
        var expected = Names(Contracts["definitions"]![tool]!["properties"]!["input"]!["properties"]!)
            .Select(n => n == "continuationToken" ? "afterRecId" : n).Order();
        Assert.Equal(expected, Names(request["properties"]!));
    }

    private static string[] Names(JsonNode node) => node.AsObject().Select(p => p.Key).Order().ToArray();

    private static string[] Values(JsonNode node) => node.AsArray().Select(v => (string)v!).Order().ToArray();
}
