# Finance Agent Read-Only Tool Contracts

> Status: **API path, not deployed**, 2026-12-04. The direct connector that runs today uses [its own definition](../../../finance-agent/connector/finance-agent-d365-direct.swagger.json): same three operations, with `errorCode` and `afterRecId` paging.

These read-only contracts describe the three implemented tools as exposed by the API, and list ideas for later tools.

## Common contract rules

All tools must:

- Authenticate the caller with Microsoft Entra ID and OAuth 2.0.
- Enforce D365 Finance roles, duties, privileges, and company access.
- Require an explicit `dataAreaId` or resolve it from the authenticated user's permitted context; never accept an unrestricted company wildcard.
- Apply server-side validation for dates, amounts, currencies, statuses, page size, and result limits.
- Return a `correlationId`, `sourceSystem`, `dataAreaId`, `retrievedAtUtc`, and `isComplete` value.
- Return only fields required by the tool contract.
- Never accept arbitrary SQL, OData filters, table names, endpoints, or field names from the model.
- Reject vendor account values that are blank or have leading or trailing spaces. A value longer than the D365 vendor account field matches no vendor; it is never shortened.
- Return structured errors without credentials, tokens, payment details, or unnecessary personal data.

## `getOverdueVendorInvoices`

Find open vendor invoice lines whose due date is before `asOfDate` and whose open amount is at least `minimumOutstandingAmount`. Amounts are what is open now. Credit notes and payments are excluded.

### Input

```json
{
  "dataAreaId": "USMF",
  "asOfDate": "2025-01-31",
  "minimumOutstandingAmount": 100000,
  "currencyCode": "INR",
  "vendorAccount": null,
  "pageSize": 100,
  "continuationToken": null
}
```

### Output

```json
{
  "correlationId": "correlation-id",
  "sourceSystem": "D365 Finance",
  "dataAreaId": "USMF",
  "retrievedAtUtc": "2025-01-31T12:00:00Z",
  "isComplete": true,
  "items": [
    {
      "vendorAccount": "V-1001",
      "vendorName": "Example Vendor",
      "invoiceNumber": "INV-10001",
      "invoiceDate": "2024-12-01",
      "dueDate": "2025-01-01",
      "currencyCode": "INR",
      "outstandingAmount": 125000,
      "status": "Open"
    }
  ],
  "continuationToken": null
}
```

## `summarizeVendorBalances`

Aggregate open vendor invoice amounts by vendor in one currency and return the `top` vendors. Includes invoices that are not yet due. `asOfDate` is required for context but does not filter. `invoiceCount` counts open invoice lines. `vendorAccounts` is optional (at most 100 non-empty values). `top` is applied in D365, so a small request does not depend on how many vendors match. Ties are ordered by vendor account, ignoring case.

### Input

```json
{
  "dataAreaId": "USMF",
  "asOfDate": "2025-01-31",
  "currencyCode": "INR",
  "vendorAccounts": [],
  "top": 5
}
```

### Output

```json
{
  "correlationId": "correlation-id",
  "sourceSystem": "D365 Finance",
  "dataAreaId": "USMF",
  "retrievedAtUtc": "2025-01-31T12:00:00Z",
  "isComplete": true,
  "items": [
    {
      "vendorAccount": "V-1001",
      "vendorName": "Example Vendor",
      "currencyCode": "INR",
      "outstandingAmount": 325000,
      "invoiceCount": 4,
      "rank": 1
    }
  ]
}
```

## `summarizeVendorAging`

Totals of open vendor invoice lines in one currency by days past due (as-of date minus due date). Input: `dataAreaId`, `asOfDate`, `currencyCode`, and `bucketDays`, 1 to 6 strictly increasing limits from 1 to 3650, with **no default**. Output buckets, in order: `NoDueDate`, `NotDue`, one `PastDue` per limit, `PastDueOpenEnded`; each with its amount and line count, plus totals, `reportType`, `asOfDate`, `currencyCode`, and `calculationBasis`.

The figures are open now. They exclude credit notes and payments, so they are not net payables, not historical balances, and not a financial statement.

The tools below have **no schema and no implementation** (see [capability status](capabilities.md)).

## `getVendorTransactions`

Retrieve authorized vendor transaction details for investigation and reconciliation.

Required filters are `dataAreaId`, `fromDate`, `toDate`, and at least one bounded vendor, document, status, or transaction-type filter. Unbounded requests must be rejected or aggregated.

## `getLedgerTransactions`

Retrieve authorized general-ledger transaction details for a bounded company, period, main-account scope, financial dimension scope, or document reference. The tool must not expose unrestricted ledger data.

## `getExpenseSummary`

Return aggregated expense information for a bounded company, period, currency, account or dimension scope. The output must identify the aggregation basis and must not expose individual sensitive transactions unless a separate authorized tool is used.

## `getFinancialCloseStatus`

**Implemented on the direct connector only** (deployed to DEV 2026-12-01; tests passed); there is no JSON Schema for the API path. Input `dataAreaId`, `asOfDate`, `openOnly`, `top` (1 to 100). Output: counts of tasks not started, in progress, complete, and past due; the number of active close projects; and up to `top` tasks (project, task, area, status, due date, completed date, past due, days overdue), earliest due date first. It reads the period close workspace, names tasks and never people, and does not say whether the books can be closed. The definition is Draft. The first draft of this contract also listed owners and blocking exceptions; they are not built.

## `getUserContext`

**Direct connector only** (deployed to DEV 2026-12-04; tests passed; not yet called over HTTP); no input and no JSON Schema for the API path. Output: `errorCode`, `errorMessage`, `sourceSystem`, `retrievedAtUtc`, `today`, `defaultCompany` (the only company, else the user's default company when the user has access to it, else empty; it is always listed), `companyCount`, `isComplete`, and `companies` (`dataAreaId`, `name`, `currencyCode`, `vendorInvoices`, `receivables`, `purchaseReview`, `paymentReview`). `AUTHORIZATION_DENIED` when no company is available. The agent uses it for defaults; inquiries still require their inputs explicitly.

## `getReconciliationExceptions`

Return unresolved finance integration or reconciliation exceptions for a bounded company and date range. Include source reference, exception category, status, age, and remediation state where authorized.

## `runFinancialQuery`: purchase invoice review datasets

**Direct connector only; deployed to DEV 2026-12-03, not yet called over HTTP.** Contract: [`run-financial-query.schema.json`](../../../finance-agent/contracts/run-financial-query.schema.json). It is not part of `tool-contracts.json`, which covers the three API tools.

Input beyond the common query values: `fromDate` (required, at most 366 days before `asOfDate`), `invoiceStatus` (`Pending` or `Posted`; invoices, matching, duplicates), `purchaseOrder` (order lines, receipts, matching), `duplicateWindowDays` (duplicates; 0 means 7, at most 31), at most one vendor account, `top` 1 to 100, `afterRecId`. Output rows and the rules behind `flags`: [technical design](../technical-design.md#4-catalogued-query). `totalOutstandingAmount` is 0; for matching and duplicates `totalInvoiceLineCount` is the number checked and `matchedRowCount` the number flagged, and only flagged rows are returned. A pending invoice without an invoice date is included by the date it was entered and flagged `MissingInvoiceDate`. A duplicate row shows the related invoice's number, status (`PostedTransaction` for a posted entry such as a journal), date, amount, and currency. Definitions are Draft. A flag is a review item, never a conclusion.

## `runFinancialQuery`: payment review dataset

In the repository only (deployed to DEV 2026-12-04, X++ tests passed; not called over HTTP, not tried with the agent). `datasetId` `AP.PaymentJournalLines` with `groupBy` `PaymentLine`; `paymentJournal` and `top` required; `largeAmount` and `earlyPaymentDays` optional. Adds `totalPaymentAmount` and `excludedLineCount` to the response and `paymentDate`, `paymentAmount`, `cashDiscountDate`, and `markedTransactionCount` to a row. Error code `JOURNAL_NOT_AVAILABLE`: no unposted vendor payment journal with that number in the company. Definition: [run-financial-query.schema.json](../../../finance-agent/contracts/run-financial-query.schema.json).

## Error contract

```json
{
  "correlationId": "correlation-id",
  "code": "AUTHORIZATION_DENIED",
  "message": "The requested company or data is not available to this user.",
  "retryable": false
}
```

Supported error categories include:

- `AUTHENTICATION_REQUIRED`
- `AUTHORIZATION_DENIED`
- `INVALID_PARAMETER`
- `COMPANY_CONTEXT_REQUIRED`
- `RESULT_LIMIT_EXCEEDED`
- `D365_VALIDATION_FAILED`
- `UPSTREAM_UNAVAILABLE`
- `TIMEOUT`
- `INCOMPLETE_DATA` (reserved; not emitted)

## Agent orchestration rules

1. Resolve the authenticated user and permitted company context.
2. Classify the request as read-only inquiry, analysis, recommendation, or transaction.
3. Ask for missing company, period, date, currency, or amount criteria.
4. Select exactly the approved tool matching the business intent.
5. Validate tool inputs before invocation.
6. Use only returned records for calculations and rankings.
7. Treat `isComplete: false` or a continuation token as incomplete evidence and retrieve or disclose the limitation. Pass a continuation token back unchanged with the same filters; it is signed, and an altered token is rejected.
8. Present source context, filters, facts, calculations, and recommendations separately.
9. Never call write operations; no write tools are defined in this initial release.
10. Record the request, tool, correlation ID, outcome, and escalation state in the audit system.

## Implementation status

- `getOverdueVendorInvoices`, `summarizeVendorBalances`, and `summarizeVendorAging`: implemented by the X++ service `FCC_FinanceAgentService` and the API in `finance-agent/api/`. The API is not deployed. The aging operation is deployed in DEV and covered by X++ tests; the author confirms live verification in DEV (2026-11-30, results not captured here).
- `RESULT_LIMIT_EXCEEDED` remains reserved; no implemented tool returns it.
- Other tools on this page: no schema or implementation.
- Each response output closes its properties with `unevaluatedProperties: false`, so the common metadata and tool fields validate together.
