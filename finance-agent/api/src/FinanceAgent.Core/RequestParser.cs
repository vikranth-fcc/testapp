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
        AllowDuplicateProperties = false,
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
    /// The database treats some different strings as equal: trailing spaces, and invisible
    /// characters such as zero-width joiners. A value made only of those equals a blank one.
    /// </summary>
    private static bool IsVendorAccount(string value) =>
        value.Length <= MaxVendorAccountLength && VendorAccountPattern().IsMatch(value);

    // The same expression is used by FCC_FinanceAgentGuard::isVendorAccountInput.
    [GeneratedRegex(@"^(?!\s)(?![\s\S]*\s\z)[^\p{C}\p{Zl}\p{Zp}]*\z")]
    private static partial Regex VendorAccountPattern();

    private sealed class AgingBody
    {
        public string? DataAreaId { get; set; }
        public string? AsOfDate { get; set; }
        public string? CurrencyCode { get; set; }
        public List<int?>? BucketDays { get; set; }
    }

    /// <summary>The bucket limits are a business choice, so there is deliberately no default.</summary>
    public static VendorAgingRequest ParseVendorAging(string json)
    {
        var body = Deserialize<AgingBody>(json);
        var company = Company(body.DataAreaId);
        var asOfDate = Date(body.AsOfDate);
        var currency = Currency(body.CurrencyCode);
        var days = body.BucketDays;

        if (days is not { Count: >= 1 and <= 6 }
            || days.Any(d => d is not (>= 1 and <= 3650))
            || days.Zip(days.Skip(1)).Any(pair => pair.Second <= pair.First))
        {
            throw FinanceAgentException.InvalidParameter(
                "bucketDays must hold 1 to 6 increasing whole numbers of days from 1 to 3650.");
        }

        return new VendorAgingRequest(company, asOfDate, currency, days.Select(d => d!.Value).ToArray());
    }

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
