# Finance Agent Read-Only Tool Contracts

> Status: **API path, not deployed**, 2026-12-16. The direct connector that runs today uses [its own definition](../../../finance-agent/connector/finance-agent-d365-direct.swagger.json): same three operations, with `errorCode` and `afterRecId` paging.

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
- A text, date, or list field sent as `null` counts as empty (a missing filter). A number or true/false field sent as `null` is rejected by the service before the query runs (HTTP 400, `XppServicesDeserializationException`): a caller such as the report flow must send `0` or `false` for fields it leaves out.
- A request with `outputFormat` returns a complete file or an error and no file: `REPORT_EMPTY`, `REPORT_INCOMPLETE`, or `REPORT_FAILED` (written 2026-12-15, not yet deployed). Never a blank or partial file.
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

**Direct connector only** (deployed to DEV 2026-12-04; tests passed; not yet called over HTTP); no input and no JSON Schema for the API path. Output: `errorCode`, `errorMessage`, `sourceSystem`, `retrievedAtUtc`, `today`, `defaultCompany` (the only company, else the user's default company when the user has access to it, else empty; it is always listed), `companyCount`, `isComplete`, and `companies` (`dataAreaId`, `name`, `currencyCode`, `vendorInvoices`, `receivables`, `purchaseReview`, `paymentReview`, and `bank`, deployed to DEV 2026-12-10). `AUTHORIZATION_DENIED` when no company is available. The agent uses it for defaults; inquiries still require their inputs explicitly. Since 2026-12-16 each company also has `salesAnalysis` (the user may query `SD.SalesAnalysis`).

## `getExchangeRates`

**Direct connector only** (FIN-66; deployed to DEV 2026-12-16, X++ tests passed; called directly as Admin 2026-12-17; not yet tried with the agent). `isComplete` is false only when the answer was cut; a currency without a rate is still a complete answer, flagged on its row. Common to every agent: the shared class `FCC_AgentExchangeRate` does the work, each agent's service adds its own role check and log entry. Input: `dataAreaId` (its ledger's default exchange rate type is used), `toCurrencyCode`, `fromCurrencyCodes` (up to 50; empty: every currency with a rate in that rate type), `asOfDate` (empty: today), `amount` (optional, 0 or more). Output: `errorCode`, `errorMessage`, `sourceSystem`, `retrievedAtUtc`, `dataAreaId`, `asOfDate`, `rateType`, `toCurrencyCode`, `calculationBasis`, `isComplete`, and `rates` (`fromCurrencyCode`, `toCurrencyCode`, `rate` for one unit with 6 decimals, `inverseRate`, `method` `Same`, `Direct` or `Cross`, `viaCurrencyCode`, `amount`, `convertedAmount` rounded as D365 rounds the target currency, `flags` `RateMissing`).

- **Rates:** the rate of the pair as stored in the currency module, in either direction. Without one, a cross rate through USD, EUR or the company's accounting currency when both legs exist (DEV: EUR to KWD goes through USD). Nothing else is guessed.
- **Errors:** `INVALID_PARAMETER` (company, currency code, date or amount), `AUTHORIZATION_DENIED` (no Finance Agent role in the company), `NO_DATA` (no currency has a rate). Rates are reference data; the operation never changes them.
- **Reports:** `reportingCurrencyCode` on `runFinancialQuery` uses the same rates. A currency without any rate no longer stops the conversion: its rows and total stay in their own currency, flagged `RateMissing`, apart from the converted total.

## `getReconciliationExceptions`

Return unresolved finance integration or reconciliation exceptions for a bounded company and date range. Include source reference, exception category, status, age, and remediation state where authorized.

## runFinancialQuery: D365 link

The response has `d365Url`: a link to the D365 open or past due invoice page, for `AP.OpenVendorInvoices` and `AR.OpenCustomerInvoices` only. Empty for other datasets, errors, or a user without access to the page. It carries the company and page, no other filter. Show it unchanged ([design](instructions.md#d365-links-for-full-detail-fin-20)).

## `runFinancialQuery`: purchase invoice review datasets

**Direct connector only; deployed to DEV 2026-12-03, not yet called over HTTP.** Contract: [`run-financial-query.schema.json`](../../../finance-agent/contracts/run-financial-query.schema.json). It is not part of `tool-contracts.json`, which covers the three API tools.

Input beyond the common query values: `fromDate` (required, at most 366 days before `asOfDate`), `invoiceStatus` (`Pending` or `Posted`; invoices, matching, duplicates), `purchaseOrder` (order lines, receipts, matching), `duplicateWindowDays` (duplicates; 0 means 7, at most 31), at most one vendor account, `top` 1 to 100, `afterRecId`. Output rows and the rules behind `flags`: [technical design](../technical-design.md#4-catalogued-query). `totalOutstandingAmount` is 0; for matching and duplicates `totalInvoiceLineCount` is the number checked and `matchedRowCount` the number flagged, and only flagged rows are returned. A pending invoice without an invoice date is included by the date it was entered and flagged `MissingInvoiceDate`. A pending invoice whose prices include sales tax is flagged `AmountIncludesSalesTax` (or `RelatedAmountIncludesSalesTax` when it is the related invoice), and its amount includes tax. A duplicate row shows the related invoice's number, status (`PostedTransaction` for a posted entry such as a journal), date, amount, and currency. Definitions are Draft. A flag is a review item, never a conclusion.

## `runFinancialQuery`: payment review dataset

In the repository only (deployed to DEV 2026-12-04, X++ tests passed; not called over HTTP, not tried with the agent). `datasetId` `AP.PaymentJournalLines` with `groupBy` `PaymentLine`; `paymentJournal` and `top` required; `largeAmount` and `earlyPaymentDays` optional. Adds `totalPaymentAmount` and `excludedLineCount` to the response and `paymentDate`, `paymentAmount`, `cashDiscountDate`, and `markedTransactionCount` to a row. Error code `JOURNAL_NOT_AVAILABLE`: no unposted vendor payment journal with that number in the company. Definition: [run-financial-query.schema.json](../../../finance-agent/contracts/run-financial-query.schema.json).

## `runFinancialQuery`: vendor ledger datasets and the not-due filter

**Deployed to DEV 2026-12-09 (X++ tests passed); not called over HTTP, connector not re-imported, not tried with the agent.** Added after the test round of 2026-12-09, in which eight questions could not be answered ([troubleshooting](../troubleshooting.md#finance-agent-questions-that-had-no-data-2026-12-09)). Direct connector only. Contract: [`run-financial-query.schema.json`](../../../finance-agent/contracts/run-financial-query.schema.json). Definitions are Draft; the agent text is the Skills [vendor-ledger and sales-orders](instructions.md#2g-vendor-ledger-skill-draft-not-tried).

| Question | Request | What comes back |
|---|---|---|
| Vendors with zero, credit, or debit balance | `AP.VendorBalances`, `groupBy` `VendorBalance`, `balanceType` `Zero`, `Credit`, `Debit`, or `All` (required), `top` 1 to 100, `afterRecId`, optional one vendor | One row per vendor of the company, ranked by size of the balance: `vendorAccount`, `vendorName`, `outstandingAmount` (net balance; **positive is a credit balance**, the company owes the vendor; negative is a debit balance), `invoiceLineCount` (open transactions), `rank`. Totals cover every vendor that matches: `matchedRowCount` vendors, `totalOutstandingAmount` net, `totalInvoiceLineCount` open transactions. Zero includes vendors that have no open transaction. `afterRecId` is the number of vendors that earlier pages returned (`nextRecId`), at most 100000 |
| Vendors that exist in more than one company | `AP.VendorsInMultipleCompanies`, `groupBy` `VendorCompany`, `top` 1 to 100, `afterRecId`; no vendor filter; the currency is ignored | One row per vendor account: `partyNumber`, `vendorName` (the party name), `companyId`, `vendorAccount`, `companyCount`. Vendors are matched by global address book party and compared only across companies in which the user holds the Finance Agent reader role; the request company only anchors the permission check. A page holds whole vendors (`top` counts rows); `afterRecId` is the party record of the last vendor of the page. `matchedRowCount` vendors, `totalInvoiceLineCount` rows |
| Partly or fully settled invoices | `AP.InvoiceSettlement`, `groupBy` `SettledInvoice`, `settlementStatus` `PartiallySettled` or `FullySettled` (required), optional `fromDate` (first settlement date, at most 3650 days before `asOfDate`), `top`, `afterRecId` (keyset), optional one vendor | One row per vendor invoice: `invoiceNumber`, `invoiceDate`, `dueDate`, `invoiceAmount`, `settledAmount`, `outstandingAmount` (still open; 0 when fully settled), `settlementStatus`, `settlementDate` (last settlement, or the closing date). Credit notes are not listed. `matchedRowCount` invoices; `totalOutstandingAmount` is the amount still open on the partly settled invoices |
| Invoices with a future due date | `AP.OpenVendorInvoices` (or `AR.OpenCustomerInvoices`), `groupBy` `InvoiceLine`, `Vendor`, or `Customer`, `notDueOnly` `true` | Lines due on or after `asOfDate` (due today is not yet overdue); lines without a due date are not included. Totals cover all matching lines. Not with `overdueOnly`, `AgingBucket`, or any other dataset. Metrics `AP.NotDueInvoiceAmount`, `AR.NotDueInvoiceAmount` |
| Sales orders created in the last 30 days | `SD.SalesOrders`, `groupBy` `SalesOrder`, optional `fromDate` (empty means all orders up to `asOfDate`; optional and without the 366-day limit since the DEV deployment of 2026-12-10), `top`, `afterRecId` (keyset), optional one `customerAccounts` | One row per order of type Sales created (UTC) in the window, oldest first: `salesOrderNumber`, `customerAccount`, `customerName`, `orderDate`, `salesStatus`, `currencyCode`, `lineAmount` (lines not cancelled, excluding tax), `invoiceLineCount` (lines). Orders of every currency are listed; `totalOutstandingAmount` adds only those in the requested currency, and `excludedLineCount` counts the orders in other currencies. Needs the role `FCC_FinSalesReader` for the company |
| Invoices of a customer (deployed to DEV 2026-12-10) | `AR.CustomerInvoices`, `groupBy` `PostedInvoice`, exactly one `customerAccounts`, optional `fromDate`, `top`, `afterRecId` (keyset) | One row per posted sales order or free text invoice or credit note of that invoice account, oldest first: `invoiceNumber`, `invoiceDate`, `dueDate`, `salesOrderNumber`, `currencyCode`, `invoiceAmount` (includes tax), `outstandingAmount` (open now). `totalOutstandingAmount` is the **invoiced** amount in the requested currency; `excludedLineCount` counts invoices in other currencies. Journal entries posted to the customer are not listed. Needs `FCC_FinReceivablesReader` for the company |

A value that belongs to one dataset is rejected on the others (`INVALID_PARAMETER`), not ignored. New row fields: `companyId`, `partyNumber`, `companyCount`, `settlementStatus`, `invoiceAmount`, `settledAmount`, `settlementDate`, `salesOrderNumber`, `salesStatus`, `orderDate`, `currencyCode`.

## `runFinancialQuery`: finance report datasets

**Deployed to DEV 2026-12-10; X++ tests passed; not tried with the agent, not compared with D365 reports.** Direct connector only. Contract: [`run-financial-query.schema.json`](../../../finance-agent/contracts/run-financial-query.schema.json). Features and roles: [implementation summary](tester-findings.md). All definitions are Draft.

| Request value | Rule |
|---|---|
| `datasetId`, `groupBy`, `dataAreaId`, `asOfDate`, `top` | Required. `top` 1 to 100. `asOfDate` is also the last date of a window |
| `currencyCode` | Optional; empty means every currency, never added together |
| `reportingCurrencyCode` | Optional, every dataset (since 2026-12-14, BR-34): the currency the amounts are wanted in. D365 converts at the as-of date (ledger datasets: the rate of each fiscal period end); totals of several currencies are added after conversion and carry `CurrencyConverted`. Without a rate nothing is converted: totals carry `RateMissing` and `calculationBasis` names the pair and date |
| `fromDate` | Required for `AP.VendorPayments`, `AR.CustomerReceipts`, `BANK.PaymentMethodMovements`; optional for `AP.VendorTransactions`, `AR.PaymentHistory`; at most 3650 days before `asOfDate`; rejected elsewhere |
| `vendorAccounts`, `customerAccounts` | At most one, on the matching side. `AR.PaymentHistory` needs exactly one customer |
| `bankAccount` | `BANK.*`, `AP.VendorPayments`, `AR.CustomerReceipts` |
| `paymentMethod` | The two payment datasets, `BANK.PaymentMethodMovements`, `BANK.UnreconciledTransactions` |
| `status` | `Pending` or `Reconciled`; `BANK.Reconciliations` grouped by `Reconciliation` only |
| `agingBasis` | `DueDate` (default) or `InvoiceDate`; the two aging datasets |
| `settlementStatus`, `invoiceNumber` | `AR.PaymentHistory`: `Open`, `PartiallySettled`, `FullySettled`; one invoice |
| `afterRecId` | Rows that earlier pages returned (`nextRecId`), at most 100000 |

Response additions: `totals` (one row per currency over every matching record; `totalOutstandingAmount` stays 0 for these datasets), `accountingCurrencyCode` (`BANK.Balances`), and report fields on each row (amounts, aging buckets, cash discount, bank, method, reconciliation; names in the schema). `matchedRowCount` counts all rows before paging. Row flags: `Reversed`, `Cancelled`, `NoBankTransaction`, `SeveralBankAccounts`, `SettledInOtherCompany`, `NoExchangeRate`, `OtherCurrenciesInTotals`.

## `runFinancialQuery`: amounts, comparisons, and ageing

**Deployed to DEV 2026-12-10 (X++ tests passed); not called over HTTP, connector not re-imported.** Direct connector only; same [contract](../../../finance-agent/contracts/run-financial-query.schema.json) and roles as the finance report datasets.

| Need | Request | Result |
|---|---|---|
| Largest vendor invoices | `AP.VendorTransactions`, `VendorInvoice`, `fromDate` required | Posted invoices by posting date, largest first, `invoiceAmount` including tax; credit notes and reversed left out |
| Amount limit | `minimumOutstandingAmount` with `VendorInvoice`, `Payment`, `BANK.Transactions`, or `BANK.UnreconciledTransactions` | Inclusive, ignores the sign, in the transaction currency; send `currencyCode` with it |
| Payments by month | `AP.VendorPayments`, `Month` | One row per currency and calendar month, with `previousAmount` and `changeAmount`; `PartialMonth` flag |
| Payments against an earlier period | `AP.VendorPayments`, `VendorChange`, `compareFromDate`, `compareAsOfDate` (before `fromDate`) | Per vendor and currency, largest increase first |
| Customer outstanding increase | `AR.CustomerBalances`, `CustomerChange`, `compareAsOfDate` (before `asOfDate`) | Open debit items now and then, largest increase first |
| Age of unreconciled items | `BANK.UnreconciledTransactions` | Oldest first, `agingDays`; totals in 0-30, 31-60, 61-90, and over 90 days |
| Only older unreconciled items | `BANK.UnreconciledTransactions`, `minimumAgeDays` (1 to 3650) | Items at least that many days old; totals cover only those. **Deployed to DEV 2026-12-11; not tried with the agent** |
| All bank transactions | `BANK.Transactions`, `BankTransaction`, `fromDate` required | Largest first, signed `netMovement` |

## `runFinancialQuery`: general ledger datasets

General ledger (FIN-23), **deployed to DEV 2026-12-11; 172 of 172 model X++ tests passed**; not called over HTTP, not tried with the agent. Direct connector only; [contract](../../../finance-agent/contracts/run-financial-query.schema.json). Role: **Finance Agent ledger reader** for the company; no other role gives ledger access. Definitions are Draft (decisions [E-1 to E-8](capabilities.md#3-general-ledger-expenses-working-defaults)).

| Test case | Request | Result |
|---|---|---|
| FA-005 | `GL.Expenses`, `AccountPeriod`, `fromDate`, `increasesOnly` | One row per expense account and fiscal period against the period before, largest increase first |
| FA-006 | `GL.Transactions`, `Transaction`, `fromDate`, `mainAccounts`, `minimumOutstandingAmount` | Posted voucher lines, largest first: date, voucher, journal number, posting type, text, account, department |
| FA-009 | `GL.Expenses`, `DepartmentChange` | One row per department: amount, previous, change, percent |
| FA-011 | `GL.Expenses`, `AccountChange` | One row per expense account against the earlier period |
| FA-020 | `GL.Expenses`, `AccountChange`, `increasesOnly` | Only the accounts that increased |
| FA-017 | `GL.Transactions`, `PaidFromAccount`, `fromDate`, `mainAccounts` (required, for example the petty cash account) | Expense account lines of the vouchers that also post to a named account on the same date. Transfers add nothing; an expense invoiced in one voucher and paid in another is not included. **Deployed to DEV 2026-12-11; not tried with the agent** |

| Request value | Rule |
|---|---|
| `asOfDate`, `top` | Required; `top` 1 to 100 |
| `fromDate` | Required for `AccountPeriod` and `GL.Transactions`. Empty for the comparisons means the start of the fiscal period of `asOfDate`. At most 366 days |
| `compareFromDate`, `compareAsOfDate` | Comparisons only: both, before `fromDate`, which is then required |
| `compareTo` | Comparisons only, without compare dates: `PreviousPeriod` (default; as many fiscal periods as the window touches) or `SamePeriodLastYear` |
| `mainAccounts` | Up to 100 account numbers. Empty means expense accounts. In `GL.Transactions` a named account may be of any type |
| `department` | One department dimension value |
| `increasesOnly` | `GL.Expenses` only |
| `outputFormat` | All datasets, for the report flow only (the agent leaves it empty): `Pdf`, `Xlsx`, `Csv`, or `Docx`. The response then carries `fileName`, `fileMimeType`, and `fileContent` (base64) and the totals, and an empty `rows`. The service reads the pages of the query itself, up to 5,000 rows and 60 pages; `isComplete` is false when more rows match. PDF, XLSX, and DOCX carry the company logo, the facts of the query, and the totals; every format holds every column (the PDF splits a wide table into column groups); CSV holds the table only. Other values give `INVALID_PARAMETER` |
| `excludeYearEndEntries` | `GL.Expenses` and `GL.Transactions` only. Default false: opening, closing, and adjustment entries (period types other than operating, current posting layer) count. True leaves them out |
| `minimumOutstandingAmount` | `GL.Transactions`: line amount without its sign. `GL.Expenses`: smallest increase to list |
| `currencyCode` | Empty (the ledger accounting currency) or any currency code: amounts are converted at the exchange rate of each fiscal period end, balances at the as-of date. The total carries `CurrencyConverted`, or `RateMissing` when a rate is not set up: the amounts then stay in the accounting currency and the total's `description` names the pair and date |

The totals row carries `accountingAmount`, `previousAmount`, `changeAmount`, `changePercent`, `periodFrom`, `periodTo`, `previousFrom`, `previousTo`, and flags; it covers every matching account, also those `increasesOnly` or a minimum leaves out of the rows. Flags: `PartialPeriod`, `PartialPreviousPeriod`, `NoCurrentData`, `NoPreviousData`, `NoPreviousAmount`, `NoDepartment`, `IncludesYearEndEntries` (the window holds opening or closing entries and they are counted: a closing entry brings an expense account to zero). Error code `PERIOD_NOT_AVAILABLE`: the company has no operating fiscal period for one of the dates.

## `runFinancialQuery`: balances and fixed asset acquisitions

FIN-12 and FIN-29 (data part, consultant FA-010), deployed to DEV 2026-12-12; 182 of 182 model X++ tests passed, 271 of 271 .NET tests passed; not tried with the agent. Direct connector only; [contract](../../../finance-agent/contracts/run-financial-query.schema.json). Balances need **Finance Agent ledger reader**; acquisitions need the new role **Finance Agent fixed asset reader** (`FCC_FinAssetReader`), per company. Definitions are Draft.

| Need | Request | Result |
|---|---|---|
| Balance of accounts at a date | `GL.Balances`, `MainAccount`, `asOfDate`, no `fromDate`; `mainAccounts` optional | One row per main account with postings up to the date, by account number: `balanceAmount` (debit positive), `transactionType` is the account type |
| Trial balance of a period | `GL.Balances`, `TrialBalance`, `fromDate` required (at most 366 days) | Per account `openingBalance`, `debitAmount`, `creditAmount`, `balanceAmount` (closing) |
| Acquisitions of a period | `FA.Acquisitions`, `Acquisition`, `fromDate` required, `bookId`, `assetGroup`, `minimumOutstandingAmount` optional | Acquisition and acquisition adjustment transactions, largest first: `assetId`, `assetName`, `assetGroupId`, `bookId`, date, voucher, `accountingAmount` |
| Acquisitions per asset group | `FA.Acquisitions`, `AssetGroup` | One row per asset group: amount and number of transactions |

Rules:

- **Balances:** current posting layer, every fiscal period type, so opening balances and year-end closing entries are in the balance and a closed year's revenue and expense accounts show nothing; accounting currency, debit positive. A minimum amount (without its sign) lists fewer accounts and leaves the total unchanged. Total flags: `NotBalanced` (all accounts together do not net to zero), `IncludesClosingEntries` and `PartialPeriod` (trial balance), `NoPostings` (nothing posted up to the date, not a zero balance). `department` and `increasesOnly` are rejected: only main account is offered (E-7).
- **Acquisitions:** an asset has one transaction for each depreciation book. When `bookId` is empty and several books hold acquisitions, the error `BOOK_REQUIRED` lists them; books are never added together. The total row names the book used. No acquisition is called unusual: the deviation check needs the FIN-28 rules.
- `bookId` and `assetGroup` are rejected for other datasets; ledger and bank values are rejected for `FA.Acquisitions`.

## `runFinancialQuery`: sales analysis dataset

`SD.SalesAnalysis` (FIN-58 to FIN-61, FIN-63): posted sales from sales order invoices and project invoices, with their credit notes. Direct connector only; [contract](../../../finance-agent/contracts/run-financial-query.schema.json). Needs **Finance Agent sales analysis reader** per company. Built 2026-12-16; state in the [release notes](../release-notes.md). **Draft** definitions.

| Question | `groupBy` | Ranking |
|---|---|---|
| Revenue by year or month (financial year January to December) | `Year`, `Period` | Newest first, so the first page holds the latest |
| Top customers | `Customer` | `rankBy`: `Revenue` (default), `GrossProfit`, `Invoices` |
| Best-selling or highest revenue items | `Item` | The same, and `Quantity` |
| What each customer buys | `CustomerItem` | Largest customer first, with its one leading item by `rankBy`; every item of the customer when `customerAccounts` names one |
| Store, division, business unit, department | `Dimension` with `dimensionName`: up to 4 names separated by commas | In the order asked, each dimension ranked by `rankBy` on its own; the total counts each line once |
| Company comparison | `Company` (`reportingCurrencyCode` required) | By converted value. Revenue only: cost is not read (flag `CostNotRead`) unless `rankBy` is `GrossProfit` |

- **Request:** `asOfDate` required; `fromDate` empty means all history; `currencyCode` empty (or the accounting currency); `top` 1 to 100 with `afterRecId` as the offset. `compareFromDate` and `compareAsOfDate` (both, with a `fromDate` after them; not with `Year` or `Period`) add `previousAmount`, `changeAmount`, `changePercent`. `dimensionName` belongs to `Dimension` only.
- **Response:** rows hold `lineAmount` (revenue), `projectRevenue`, `uncostedRevenue`, `costAmount`, `grossProfit`, `marginPercent`, `intercompanyAmount`, `transactionCount` (invoices), `invoiceLineCount`; items `itemId`, `itemName`, `quantity`; dimensions `dimensionName`, `dimensionValue`, `dimensionValueName`. `totals` has one row per accounting currency; currencies are not added unless `reportingCurrencyCode` converts them at the as-of date rate, also for amounts of earlier years.
- **Gross profit:** project hour, expense, fee, and on-account lines have no cost here; their revenue is `uncostedRevenue` and is left out of profit and margin. Flags: `CostMissing` (an item line without a stock movement: profit is overstated), `CostNotRead` (company comparison without cost), `NoMargin` (no costed revenue, so no margin; `marginPercent` 0 is not a value), `MixedUnits`, `NoItem`, `NoDimension`, `NoPreviousAmount`, `RateMissing`.
- **Errors:** `DIMENSION_NOT_FOUND` names the missing dimension and lists those that exist; a repeated name or more than 4 is `INVALID_PARAMETER`.
- **Company:** reads only the companies for which the user holds the role; the request company anchors the check. Intercompany revenue is included and shown in `intercompanyAmount`, not eliminated. A company without invoices in the period has no row and no total, so its currency needs no exchange rate.
- **Not included:** tax, header charges and discounts, free text invoices, sales orders not invoiced, stock on hand and transfers.

## `runFinancialQuery`: D365 page link

Deployed to DEV 2026-12-10 for the two open invoice datasets; **extended 2026-12-11 to the other datasets (deployed to DEV 2026-12-12; 182 of 182 model X++ tests passed, 271 of 271 .NET tests passed; not tried with the agent)**. Response value `d365Url` (FIN-20): a link to the standard D365 page for the company, empty when there is no page or the user has no access to its menu item.

| Dataset | Page (menu item) |
|---|---|
| `AP.OpenVendorInvoices` | Open vendor invoices; the past due list when `overdueOnly` and `asOfDate` is today |
| `AR.OpenCustomerInvoices` | Open customer invoices; the past due list under the same condition |
| `AP.VendorTransactions`, `AP.VendorPayments`, `AP.InvoiceSettlement` | Vendor transactions (`VendTrans`) |
| `AP.VendorAging` | Open vendor transactions (`VendTransOpen`) |
| `AP.VendorBalances`, `AP.VendorsInMultipleCompanies` | All vendors (`VendTableListPage`) |
| `AP.PurchaseOrderLines`, `AP.VendorInvoices` | All purchase orders (`PurchTableListPage`), vendor invoice journal (`VendInvoiceJournal`) |
| `AR.CustomerAging`, `AR.PendingTransactions` | Open customer transactions (`CustTransOpen`) |
| `AR.CustomerBalances` | All customers (`CustTableListPage`) |
| `AR.PaymentHistory`, `AR.CustomerReceipts` | Customer transactions (`CustTrans`) |
| `AR.CustomerInvoices`, `SD.SalesOrders` | Customer invoice journal (`CustInvoiceJournal`), all sales orders (`SalesTableListPage`) |
| `BANK.Balances` | Bank accounts (`BankAccountTable`) |
| `BANK.PaymentMethodMovements`, `BANK.UnreconciledTransactions`, `BANK.Transactions` | Bank transactions (`BankAccountTrans`) |
| `BANK.Reconciliations` | Bank reconciliation (`BankReconciliation`) |
| `GL.Expenses`, `GL.Transactions` | Voucher transactions (`LedgerTransVoucher`) |
| `GL.Balances` | Trial balance (`LedgerTrialBalanceListPage`) |
| `FA.Acquisitions` | Fixed assets (`AssetTable`) |
| Others (receipts, matching, duplicates, payment journals, sales not listed) | None |

The link carries only the company and the menu item, not the other filters, so the page can show different figures. **Author review:** open each page from the link in DEV and say which ones show the same data as the chat answer; a page that does not gets its mapping removed. The agent shows the link unchanged.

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
