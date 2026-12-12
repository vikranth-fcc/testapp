using System.Text.Json.Nodes;
using Json.Schema;

namespace FinanceAgent.Tests;

/// <summary>Checks the request rules of the catalogued query and keeps the direct connector aligned.</summary>
public class QueryContractTests
{
    private static readonly JsonNode Query = JsonNode.Parse(
        File.ReadAllText(Sample.RepositoryFile("finance-agent", "contracts", "run-financial-query.schema.json")))!;

    private static readonly JsonSchema Input = JsonSchema.FromText(new JsonObject
    {
        ["$schema"] = "https://json-schema.org/draft/2020-12/schema",
        ["$defs"] = Query["$defs"]!.DeepClone(),
        ["$ref"] = "#/$defs/input",
    }.ToJsonString());

    private const string Payment =
        """{"datasetId":"AP.PaymentJournalLines","groupBy":"PaymentLine","dataAreaId":"USMF","asOfDate":"2025-01-31","currencyCode":"USD","top":10,"paymentJournal":"APPM000001"}""";

    private const string OpenInvoices =
        """{"datasetId":"AP.OpenVendorInvoices","groupBy":"InvoiceLine","dataAreaId":"USMF","asOfDate":"2025-01-31","currencyCode":"USD","top":10}""";

    private static bool Accepts(string request, string? name = null, JsonNode? value = null)
    {
        var node = JsonNode.Parse(request)!.AsObject();

        if (name is not null)
        {
            node[name] = value;
        }

        return Input.Evaluate(node).IsValid;
    }

    [Fact]
    public void Payment_review_requests_are_accepted()
    {
        Assert.True(Accepts(Payment));
        Assert.True(Accepts(Payment, "largeAmount", 1000));
        Assert.True(Accepts(Payment, "earlyPaymentDays", 5));
        Assert.True(Accepts(OpenInvoices));
        Assert.True(Accepts(OpenInvoices, "paymentJournal", ""));
    }

    [Theory]
    [InlineData("paymentJournal", "\"\"")]
    [InlineData("paymentJournal", "\"J*\"")]
    [InlineData("groupBy", "\"InvoiceLine\"")]
    [InlineData("fromDate", "\"2025-01-01\"")]
    [InlineData("invoiceStatus", "\"Posted\"")]
    [InlineData("vendorAccounts", "[\"V-1001\"]")]
    [InlineData("overdueOnly", "true")]
    [InlineData("largeAmount", "-1")]
    [InlineData("earlyPaymentDays", "367")]
    public void Values_that_do_not_fit_payment_review_are_rejected(string name, string json) =>
        Assert.False(Accepts(Payment, name, JsonNode.Parse(json)));

    [Theory]
    [InlineData("paymentJournal", "\"APPM000001\"")]
    [InlineData("largeAmount", "1")]
    [InlineData("earlyPaymentDays", "1")]
    public void Payment_values_are_rejected_for_other_datasets(string name, string json) =>
        Assert.False(Accepts(OpenInvoices, name, JsonNode.Parse(json)));

    private static string Report(string dataset, string groupBy, string extra = "") =>
        $$"""{"datasetId":"{{dataset}}","groupBy":"{{groupBy}}","dataAreaId":"USMF","asOfDate":"2025-06-30","top":10{{extra}}}""";

    [Theory]
    [InlineData("AP.VendorAging", "Invoice", "")]
    [InlineData("AP.VendorAging", "AgingBucket", ",\"agingBasis\":\"InvoiceDate\"")]
    [InlineData("AP.VendorTransactions", "Vendor", ",\"currencyCode\":\"USD\",\"fromDate\":\"2025-01-01\"")]
    [InlineData("AP.VendorPayments", "BankVendor", ",\"fromDate\":\"2025-01-01\",\"bankAccount\":\"OPER\"")]
    [InlineData("AR.CustomerAging", "Customer", ",\"afterRecId\":10")]
    [InlineData("AR.CustomerBalances", "Customer", "")]
    [InlineData("AR.PendingTransactions", "Customer", "")]
    [InlineData("AR.PaymentHistory", "Settlement", ",\"customerAccounts\":[\"C-1\"],\"settlementStatus\":\"Open\"")]
    [InlineData("AR.CustomerReceipts", "BankMethodCustomer", ",\"fromDate\":\"2025-01-01\",\"paymentMethod\":\"WIRE\"")]
    [InlineData("BANK.Balances", "BankAccount", "")]
    [InlineData("BANK.PaymentMethodMovements", "PaymentMethod", ",\"fromDate\":\"2025-01-01\"")]
    [InlineData("BANK.Reconciliations", "Reconciliation", ",\"status\":\"Pending\"")]
    [InlineData("BANK.UnreconciledTransactions", "BankTransaction", "")]
    [InlineData("BANK.UnreconciledTransactions", "BankTransaction", ",\"minimumOutstandingAmount\":500000")]
    [InlineData("BANK.Transactions", "BankTransaction", ",\"fromDate\":\"2025-01-01\",\"minimumOutstandingAmount\":500000")]
    [InlineData("BANK.UnreconciledTransactions", "BankTransaction", ",\"minimumAgeDays\":90")]
    [InlineData("AP.VendorTransactions", "VendorInvoice", ",\"fromDate\":\"2025-06-01\",\"minimumOutstandingAmount\":500000")]
    [InlineData("AP.VendorPayments", "Payment", ",\"fromDate\":\"2025-01-01\",\"minimumOutstandingAmount\":500000")]
    [InlineData("AP.VendorPayments", "Month", ",\"fromDate\":\"2025-01-01\"")]
    [InlineData("AP.VendorPayments", "VendorChange", ",\"fromDate\":\"2025-06-01\",\"compareFromDate\":\"2025-05-01\",\"compareAsOfDate\":\"2025-05-31\"")]
    [InlineData("AR.CustomerBalances", "CustomerChange", ",\"compareAsOfDate\":\"2025-05-31\"")]
    public void Report_requests_are_accepted(string dataset, string groupBy, string extra) =>
        Assert.True(Accepts(Report(dataset, groupBy, extra)));

    [Theory]
    [InlineData("AP.VendorPayments", "Payment", "")]
    [InlineData("AR.PaymentHistory", "Settlement", "")]
    [InlineData("AR.CustomerAging", "Invoice", ",\"vendorAccounts\":[\"V-1\"]")]
    [InlineData("AR.CustomerAging", "Invoice", ",\"bankAccount\":\"OPER\"")]
    [InlineData("BANK.Balances", "BankAccount", ",\"fromDate\":\"2025-01-01\"")]
    [InlineData("BANK.Balances", "Vendor", "")]
    [InlineData("BANK.Reconciliations", "BankAccount", ",\"status\":\"Pending\"")]
    [InlineData("AP.VendorTransactions", "VendorInvoice", "")]
    [InlineData("AP.VendorTransactions", "Vendor", ",\"minimumOutstandingAmount\":1")]
    [InlineData("AP.VendorPayments", "Vendor", ",\"fromDate\":\"2025-01-01\",\"minimumOutstandingAmount\":1")]
    [InlineData("AP.VendorPayments", "VendorChange", ",\"fromDate\":\"2025-06-01\"")]
    [InlineData("AP.VendorPayments", "Vendor", ",\"fromDate\":\"2025-06-01\",\"compareAsOfDate\":\"2025-05-31\"")]
    [InlineData("AR.CustomerBalances", "CustomerChange", "")]
    [InlineData("BANK.Transactions", "BankTransaction", "")]
    [InlineData("BANK.Transactions", "BankTransaction", ",\"fromDate\":\"2025-01-01\",\"minimumAgeDays\":90")]
    [InlineData("BANK.UnreconciledTransactions", "BankTransaction", ",\"minimumAgeDays\":-1")]
    public void Values_that_do_not_fit_a_report_are_rejected(string dataset, string groupBy, string extra) =>
        Assert.False(Accepts(Report(dataset, groupBy, extra)));

    [Theory]
    [InlineData("bankAccount", "\"OPER\"")]
    [InlineData("paymentMethod", "\"WIRE\"")]
    [InlineData("agingBasis", "\"DueDate\"")]
    [InlineData("currencyCode", "\"\"")]
    public void Report_values_are_rejected_for_other_datasets(string name, string json) =>
        Assert.False(Accepts(OpenInvoices, name, JsonNode.Parse(json)));

    [Theory]
    // FA-005, FA-006, FA-009, FA-011, FA-020, and the other comparison periods.
    [InlineData("GL.Expenses", "AccountPeriod", ",\"fromDate\":\"2025-01-01\",\"increasesOnly\":true")]
    [InlineData("GL.Transactions", "Transaction", ",\"fromDate\":\"2025-06-01\",\"mainAccounts\":[\"618900\"],\"minimumOutstandingAmount\":500000")]
    [InlineData("GL.Expenses", "DepartmentChange", ",\"fromDate\":\"2025-04-01\",\"compareFromDate\":\"2025-01-01\",\"compareAsOfDate\":\"2025-03-31\"")]
    [InlineData("GL.Expenses", "AccountChange", "")]
    // FIN-12: balances and trial balance; FA-010: fixed asset acquisitions.
    [InlineData("GL.Balances", "MainAccount", "")]
    [InlineData("GL.Balances", "MainAccount", ",\"mainAccounts\":[\"110180\"],\"minimumOutstandingAmount\":1000000")]
    [InlineData("GL.Balances", "TrialBalance", ",\"fromDate\":\"2017-01-01\"")]
    [InlineData("FA.Acquisitions", "Acquisition", ",\"fromDate\":\"2017-01-01\",\"bookId\":\"CURRENT\",\"minimumOutstandingAmount\":50000")]
    [InlineData("FA.Acquisitions", "AssetGroup", ",\"fromDate\":\"2017-01-01\",\"assetGroup\":\"BUILDINGS\"")]
    // FA-017: expenses paid from a named account.
    [InlineData("GL.Transactions", "PaidFromAccount", ",\"fromDate\":\"2025-06-01\",\"mainAccounts\":[\"110180\"]")]
    [InlineData("GL.Expenses", "AccountChange", ",\"increasesOnly\":true,\"department\":\"022\"")]
    [InlineData("GL.Expenses", "AccountChange", ",\"compareTo\":\"SamePeriodLastYear\",\"currencyCode\":\"USD\"")]
    public void Ledger_requests_are_accepted(string dataset, string groupBy, string extra) =>
        Assert.True(Accepts(Report(dataset, groupBy, extra)));

    [Theory]
    [InlineData("GL.Expenses", "Transaction", "")]
    [InlineData("GL.Transactions", "PaidFromAccount", ",\"fromDate\":\"2025-06-01\"")]
    [InlineData("GL.Balances", "MainAccount", ",\"fromDate\":\"2025-06-01\"")]
    [InlineData("GL.Balances", "TrialBalance", "")]
    [InlineData("GL.Balances", "TrialBalance", ",\"fromDate\":\"2025-06-01\",\"department\":\"022\"")]
    [InlineData("GL.Balances", "MainAccount", ",\"increasesOnly\":true")]
    [InlineData("GL.Balances", "MainAccount", ",\"bookId\":\"CURRENT\"")]
    [InlineData("FA.Acquisitions", "Acquisition", "")]
    [InlineData("FA.Acquisitions", "Acquisition", ",\"fromDate\":\"2025-06-01\",\"mainAccounts\":[\"110180\"]")]
    [InlineData("FA.Acquisitions", "Acquisition", ",\"fromDate\":\"2025-06-01\",\"bankAccount\":\"OPER\"")]
    [InlineData("FA.Acquisitions", "Transaction", ",\"fromDate\":\"2025-06-01\"")]
    [InlineData("GL.Expenses", "PaidFromAccount", ",\"fromDate\":\"2025-06-01\",\"mainAccounts\":[\"110180\"]")]
    [InlineData("GL.Expenses", "AccountPeriod", "")]
    [InlineData("GL.Transactions", "Transaction", "")]
    [InlineData("GL.Transactions", "Transaction", ",\"fromDate\":\"2025-06-01\",\"increasesOnly\":true")]
    [InlineData("GL.Expenses", "AccountChange", ",\"compareFromDate\":\"2025-05-01\",\"compareAsOfDate\":\"2025-05-31\"")]
    [InlineData("GL.Expenses", "AccountChange", ",\"fromDate\":\"2025-06-01\",\"compareAsOfDate\":\"2025-05-31\"")]
    [InlineData("GL.Expenses", "AccountChange", ",\"fromDate\":\"2025-06-01\",\"compareTo\":\"PreviousPeriod\",\"compareFromDate\":\"2025-05-01\",\"compareAsOfDate\":\"2025-05-31\"")]
    [InlineData("GL.Expenses", "AccountChange", ",\"vendorAccounts\":[\"V-1\"]")]
    [InlineData("GL.Expenses", "AccountChange", ",\"bankAccount\":\"OPER\"")]
    [InlineData("AP.VendorPayments", "Vendor", ",\"fromDate\":\"2025-01-01\",\"department\":\"022\"")]
    [InlineData("AP.VendorAging", "Invoice", ",\"mainAccounts\":[\"618900\"]")]
    public void Values_that_do_not_fit_the_ledger_are_rejected(string dataset, string groupBy, string extra) =>
        Assert.False(Accepts(Report(dataset, groupBy, extra)));

    [Theory]
    [InlineData("mainAccounts", "[\"618900\"]")]
    [InlineData("department", "\"022\"")]
    [InlineData("compareTo", "\"PreviousPeriod\"")]
    [InlineData("increasesOnly", "true")]
    [InlineData("bookId", "\"CURRENT\"")]
    [InlineData("assetGroup", "\"BUILDINGS\"")]
    public void Ledger_values_are_rejected_for_open_invoices(string name, string json) =>
        Assert.False(Accepts(OpenInvoices, name, JsonNode.Parse(json)));

    [Fact]
    public void Direct_connector_offers_the_query_values_of_the_schema()
    {
        var direct = JsonNode.Parse(File.ReadAllText(
            Sample.RepositoryFile("finance-agent", "connector", "finance-agent-d365-direct.swagger.json")))!;
        var body = direct["paths"]!["/runFinancialQuery"]!["post"]!["parameters"]!.AsArray()
            .Single(p => (string)p!["in"]! == "body")!["schema"]!;
        var definition = body["$ref"] is { } reference
            ? direct["definitions"]![((string)reference!).Split('/')[^1]]!
            : body;
        var request = definition["properties"]!["_request"]!["properties"]!.AsObject();
        var schema = Query["$defs"]!["input"]!["properties"]!.AsObject();

        Assert.Equal(Names(schema), Names(request));

        foreach (var name in new[] { "datasetId", "groupBy" })
        {
            Assert.Equal(Values(schema[name]!["enum"]!), Values(request[name]!["enum"]!));
        }
    }

    private static string[] Names(JsonObject node) =>
        node.Select(p => p.Key).Order(StringComparer.Ordinal).ToArray();

    private static string[] Values(JsonNode node) =>
        node.AsArray().Select(v => (string)v!).Order(StringComparer.Ordinal).ToArray();
}
