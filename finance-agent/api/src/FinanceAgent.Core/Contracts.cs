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

public sealed record VendorAgingRequest(
    string DataAreaId,
    string AsOfDate,
    string CurrencyCode,
    IReadOnlyList<int> BucketDays);

/// <param name="Category">NoDueDate, NotDue, PastDue, or PastDueOpenEnded.</param>
public sealed record AgingBucket(
    string Category,
    int? FromDaysPastDue,
    int? ToDaysPastDue,
    decimal OutstandingAmount,
    int InvoiceLineCount);

public sealed record VendorAgingResponse(
    string CorrelationId,
    string SourceSystem,
    string DataAreaId,
    string RetrievedAtUtc,
    bool IsComplete,
    string ReportType,
    string AsOfDate,
    string CurrencyCode,
    string CalculationBasis,
    IReadOnlyList<AgingBucket> Items,
    decimal TotalOutstandingAmount,
    int TotalInvoiceLineCount);
