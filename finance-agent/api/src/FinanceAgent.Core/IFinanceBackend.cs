namespace FinanceAgent.Core;

public sealed record BackendInvoice(
    string VendorAccount,
    string VendorName,
    string InvoiceNumber,
    string InvoiceDate,
    string DueDate,
    string CurrencyCode,
    decimal OutstandingAmount);

public sealed record BackendBalance(
    string VendorAccount,
    string VendorName,
    string CurrencyCode,
    decimal OutstandingAmount,
    int InvoiceCount);

/// <param name="NextRecId">Position of the last returned row when more rows exist; otherwise 0.</param>
public sealed record BackendInvoicePage(IReadOnlyList<BackendInvoice> Items, long NextRecId);

public sealed record BackendAgingBucket(
    string Category,
    int FromDaysPastDue,
    int ToDaysPastDue,
    decimal OutstandingAmount,
    int InvoiceLineCount);

public sealed record BackendAging(
    IReadOnlyList<BackendAgingBucket> Items,
    decimal TotalOutstandingAmount,
    int TotalInvoiceLineCount);

/// <summary>Read-only access to D365 Finance on behalf of the signed-in user.</summary>
public interface IFinanceBackend
{
    Task<BackendInvoicePage> GetOverdueInvoicesAsync(
        OverdueInvoicesRequest request, long afterRecId, string userToken, string correlationId, CancellationToken cancellationToken);

    Task<IReadOnlyList<BackendBalance>> GetVendorBalancesAsync(
        VendorBalancesRequest request, string userToken, string correlationId, CancellationToken cancellationToken);

    Task<BackendAging> GetVendorAgingAsync(
        VendorAgingRequest request, string userToken, string correlationId, CancellationToken cancellationToken);
}

/// <summary>Exchanges the caller's API token for a delegated D365 token.</summary>
public interface IDownstreamTokenProvider
{
    Task<string> GetTokenAsync(string userToken, CancellationToken cancellationToken);
}
