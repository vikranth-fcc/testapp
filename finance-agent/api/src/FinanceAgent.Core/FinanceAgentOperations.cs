using System.Globalization;

namespace FinanceAgent.Core;

/// <summary>Maps D365 results to the tool contracts, pages and ranks them.</summary>
public sealed class FinanceAgentOperations(IFinanceBackend backend, ContinuationToken tokens, TimeProvider clock)
{
    private const string SourceSystem = "D365 Finance";

    public async Task<OverdueInvoicesResponse> GetOverdueVendorInvoicesAsync(
        OverdueInvoicesRequest request, string userToken, string correlationId, CancellationToken cancellationToken)
    {
        var afterRecId = tokens.Read(request);
        var page = await backend.GetOverdueInvoicesAsync(request, afterRecId, userToken, correlationId, cancellationToken);

        // Fail closed when D365 returns something the contract does not allow. Rows are never dropped silently.
        if (page.Items.Count > request.PageSize
            || (page.NextRecId != 0 && page.NextRecId <= afterRecId)
            || page.Items.Any(i => !IsValid(i, request)))
        {
            throw FinanceAgentException.D365ValidationFailed();
        }

        var items = page.Items
            .Select(i => new OverdueInvoice(
                i.VendorAccount, i.VendorName, i.InvoiceNumber, i.InvoiceDate, i.DueDate,
                i.CurrencyCode, i.OutstandingAmount, "Open"))
            .ToArray();

        var next = page.NextRecId == 0 ? null : tokens.Create(request, page.NextRecId);

        return new OverdueInvoicesResponse(
            correlationId, SourceSystem, request.DataAreaId, Now(), next is null, items, next);
    }

    public async Task<VendorBalancesResponse> SummarizeVendorBalancesAsync(
        VendorBalancesRequest request, string userToken, string correlationId, CancellationToken cancellationToken)
    {
        var balances = await backend.GetVendorBalancesAsync(request, userToken, correlationId, cancellationToken);

        // D365 applies the limit. More rows than requested means it was ignored.
        if (balances.Count > request.Top
            || balances.Any(b => string.IsNullOrEmpty(b.VendorAccount)
                || b.VendorName is null
                || b.CurrencyCode != request.CurrencyCode
                || b.OutstandingAmount < 0
                || b.InvoiceCount < 0))
        {
            throw FinanceAgentException.D365ValidationFailed();
        }

        var items = balances
            .OrderByDescending(b => b.OutstandingAmount)
            .ThenBy(b => b.VendorAccount, StringComparer.OrdinalIgnoreCase)
            .Select((b, index) => new VendorBalance(
                b.VendorAccount, b.VendorName, b.CurrencyCode, b.OutstandingAmount, b.InvoiceCount, index + 1))
            .ToArray();

        return new VendorBalancesResponse(correlationId, SourceSystem, request.DataAreaId, Now(), true, items);
    }

    private static bool IsValid(BackendInvoice i, OverdueInvoicesRequest request) =>
        !string.IsNullOrEmpty(i.VendorAccount)
        && i.VendorName is not null
        && !string.IsNullOrEmpty(i.InvoiceNumber)
        && IsDate(i.InvoiceDate)
        && IsDate(i.DueDate)
        && string.CompareOrdinal(i.DueDate, request.AsOfDate) < 0
        && i.CurrencyCode == request.CurrencyCode
        && i.OutstandingAmount >= request.MinimumOutstandingAmount;

    private static bool IsDate(string? value) =>
        DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _);

    private string Now() =>
        clock.GetUtcNow().UtcDateTime.ToString("yyyy-MM-dd'T'HH:mm:ss'Z'", CultureInfo.InvariantCulture);
}
