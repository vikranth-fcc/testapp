namespace FinanceAgent.Core;

// Public API shapes. They must match finance-agent/tool-contracts.json.

public sealed record OverdueInvoicesRequest(
    string DataAreaId,
    string AsOfDate,
    decimal MinimumOutstandingAmount,
    string CurrencyCode,
    string? VendorAccount,
    int PageSize,
    string? ContinuationToken);

public sealed record VendorBalancesRequest(
    string DataAreaId,
    string AsOfDate,
    string CurrencyCode,
    IReadOnlyList<string> VendorAccounts,
    int Top);

public sealed record OverdueInvoice(
    string VendorAccount,
    string VendorName,
    string InvoiceNumber,
    string InvoiceDate,
    string DueDate,
    string CurrencyCode,
    decimal OutstandingAmount,
    string Status);

public sealed record VendorBalance(
    string VendorAccount,
    string VendorName,
    string CurrencyCode,
    decimal OutstandingAmount,
    int InvoiceCount,
    int Rank);

public sealed record OverdueInvoicesResponse(
    string CorrelationId,
    string SourceSystem,
    string DataAreaId,
    string RetrievedAtUtc,
    bool IsComplete,
    IReadOnlyList<OverdueInvoice> Items,
    string? ContinuationToken);

public sealed record VendorBalancesResponse(
    string CorrelationId,
    string SourceSystem,
    string DataAreaId,
    string RetrievedAtUtc,
    bool IsComplete,
    IReadOnlyList<VendorBalance> Items);

public sealed record ErrorResponse(string CorrelationId, string Code, string Message, bool Retryable);
