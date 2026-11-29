using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace FinanceAgent.Core;

/// <summary>Strict validation of tool input. Unknown properties are rejected.</summary>
public static partial class RequestParser
{
    private const int MaxVendorAccountLength = 40;

    private static readonly JsonSerializerOptions Options = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = false,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
    };

    private sealed class OverdueBody
    {
        public string? DataAreaId { get; set; }
        public string? AsOfDate { get; set; }
        public decimal? MinimumOutstandingAmount { get; set; }
        public string? CurrencyCode { get; set; }
        public string? VendorAccount { get; set; }
        public int? PageSize { get; set; }
        public string? ContinuationToken { get; set; }
    }

    private sealed class BalancesBody
    {
        public string? DataAreaId { get; set; }
        public string? AsOfDate { get; set; }
        public string? CurrencyCode { get; set; }
        public List<string?>? VendorAccounts { get; set; }
        public int? Top { get; set; }
    }

    public static OverdueInvoicesRequest ParseOverdueInvoices(string json)
    {
        var body = Deserialize<OverdueBody>(json);
        var company = Company(body.DataAreaId);
        var asOfDate = Date(body.AsOfDate);
        var currency = Currency(body.CurrencyCode);

        if (body.MinimumOutstandingAmount is not > 0)
        {
            throw FinanceAgentException.InvalidParameter("minimumOutstandingAmount must be greater than zero.");
        }

        if (body.PageSize is not (>= 1 and <= 100))
        {
            throw FinanceAgentException.InvalidParameter("pageSize must be between 1 and 100.");
        }

        if (!string.IsNullOrEmpty(body.VendorAccount) && !IsVendorAccount(body.VendorAccount))
        {
            throw FinanceAgentException.InvalidParameter(
                "vendorAccount must be at most 40 characters without leading or trailing spaces.");
        }

        if (body.ContinuationToken?.Length > ContinuationToken.MaxLength)
        {
            throw FinanceAgentException.InvalidParameter("continuationToken is not valid.");
        }

        // Connectors often send "" for an omitted optional value.
        return new OverdueInvoicesRequest(
            company,
            asOfDate,
            body.MinimumOutstandingAmount.Value,
            currency,
            string.IsNullOrEmpty(body.VendorAccount) ? null : body.VendorAccount,
            body.PageSize.Value,
            string.IsNullOrEmpty(body.ContinuationToken) ? null : body.ContinuationToken);
    }

    public static VendorBalancesRequest ParseVendorBalances(string json)
    {
        var body = Deserialize<BalancesBody>(json);
        var company = Company(body.DataAreaId);
        var asOfDate = Date(body.AsOfDate);
        var currency = Currency(body.CurrencyCode);

        if (body.Top is not (>= 1 and <= 100))
        {
            throw FinanceAgentException.InvalidParameter("top must be between 1 and 100.");
        }

        var accounts = body.VendorAccounts ?? [];

        if (accounts.Count > 100 || accounts.Any(a => string.IsNullOrEmpty(a) || !IsVendorAccount(a)))
        {
            throw FinanceAgentException.InvalidParameter("vendorAccounts must hold at most 100 non-empty account numbers.");
        }

        return new VendorBalancesRequest(company, asOfDate, currency, accounts.Select(a => a!).ToArray(), body.Top.Value);
    }

    /// <summary>
    /// D365 ignores trailing spaces when comparing, and a blank value could widen a query.
    /// </summary>
    private static bool IsVendorAccount(string value) =>
        value.Length <= MaxVendorAccountLength && value.Trim().Length == value.Length;

    private static T Deserialize<T>(string json) where T : class
    {
        try
        {
            return JsonSerializer.Deserialize<T>(json, Options)
                ?? throw FinanceAgentException.InvalidParameter("A JSON object is required.");
        }
        catch (JsonException)
        {
            throw FinanceAgentException.InvalidParameter("The request body is not valid for this operation.");
        }
    }

    private static string Company(string? value)
    {
        if (string.IsNullOrEmpty(value))
        {
            throw FinanceAgentException.CompanyContextRequired();
        }

        return CompanyPattern().IsMatch(value)
            ? value
            : throw FinanceAgentException.InvalidParameter("dataAreaId must be 1 to 5 letters or digits.");
    }

    private static string Currency(string? value) =>
        value is not null && CurrencyPattern().IsMatch(value)
            ? value
            : throw FinanceAgentException.InvalidParameter("currencyCode must be a three-letter upper-case code.");

    private static string Date(string? value) =>
        DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _)
            ? value!
            : throw FinanceAgentException.InvalidParameter("asOfDate must be a date in yyyy-MM-dd format.");

    [GeneratedRegex(@"^[A-Za-z0-9]{1,5}\z")]
    private static partial Regex CompanyPattern();

    [GeneratedRegex(@"^[A-Z]{3}\z")]
    private static partial Regex CurrencyPattern();
}
