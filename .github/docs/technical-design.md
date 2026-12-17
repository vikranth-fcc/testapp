# Technical Design

> Status: **Draft**, 2026-12-16. The Finance Agent runs in the development environment through the **direct connector**. The Azure API is built and unit tested but **not deployed**. Nothing is approved for production.
>
> Items marked **Author review** need confirmation.

**Contents:** [Components](#1-components) · [Current design](#2-current-design-direct-connector) · [Finance Assistant](#3-finance-assistant-inside-d365) · [Catalogued query](#4-catalogued-query) · [X++ design](#5-x-design) · [API path](#6-api-path-built-not-deployed) · [Observability](#7-observability) · [Targets](#8-non-functional-targets)

## 1. Components

### 1.1 In use in development

| Component | Technology | Location | Status |
|---|---|---|---|
| Finance Agent | Microsoft Copilot Studio custom agent | Power Platform environment | Published (2026-11-30); core tests passed in Copilot Studio |
| Direct connector | OpenAPI 2.0, `Finance Agent D365 Direct`; six actions (three vendor, close status, catalogued query, user context) | `finance-agent/connector/finance-agent-d365-direct.swagger.json` | Connector tests passed for the first three; the definition with five actions is not imported yet |
| Finance Agent service | X++ custom service `FCC_FinanceAgentService` | Model `FCC_KFASCustomization` (USR) | Deployed; 29 X++ tests passed |
| Finance Assistant | X++ extensible control and browser script | Same model | Deployed; **live test in progress** |
| Catalogued query | X++ custom service `FCC_FinIntelligenceService` | Same model | Deployed; 18 X++ tests passed (2026-12-01); **not offered to the agent** |
| System of record | D365 Finance | Non-production cloud-hosted environment | Test company `USMF` |

The [HR Agent](hr-agent/overview.md) services (`FCC_HrAgentService`, `FCC_HrAgentCatalogService`) use the same pattern. The catalogue service checks a dataset audience, builds a table, and returns pages or a CSV, HTML, Excel, or PDF file; it also keeps an HR request queue that the agent no longer reaches (request actions left out of the connector, 2026-12-09). Deployed to DEV, including the HR manager role, individual pay statements, reviews and feedback, and the direct-reports organization chart (2026-12-09; the connector is not re-imported); the employment verification job title change of 2026-12-09 is **not yet built or deployed**.

### 1.2 Built, not deployed

| Component | Technology | Location | Status |
|---|---|---|---|
| API core | .NET 10 library | `finance-agent/api/src/FinanceAgent.Core` | 176 unit tests passed (2026-12-01) |
| API host | Azure Functions v4, isolated worker | `finance-agent/api/src/FinanceAgent.Functions` | Not deployed |
| API connector | OpenAPI 2.0, `Finance Agent Read Only` | `finance-agent/connector/finance-agent.swagger.json` | Not imported |
| Tool contracts | JSON Schema draft 2020-12 | `finance-agent/tool-contracts.json` | Describes the API path |

Copilot Studio orchestrates the tools; there is no separate orchestration service.

## 2. Current design: direct connector

### 2.1 Runtime flow

```mermaid
sequenceDiagram
    actor U as Finance user
    participant A as Copilot Studio agent
    participant C as Custom connector (D365 Direct)
    participant D as D365 service

    U->>A: "Overdue vendor invoices above ₹1,00,000 for USMF"
    alt Required value missing
        A-->>U: Clarification question
    else Request complete
        A->>C: getOverdueVendorInvoices(dataAreaId, asOfDate, ...)
        C->>D: HTTPS with the user's delegated token
        D->>D: Validate input, check role for the company
        D->>D: Query open vendor transactions
        D-->>C: Items and nextRecId, or errorCode
        C-->>A: Response
        A-->>U: Summary, filters, table, limitations
    end
```

### 2.2 Operations

`POST /api/services/FCC_FinanceAgentServiceGroup/FCC_FinanceAgentService/<operation>` with the body `{"_request": {...}}`. All operations are read-only.

| Operation | Purpose |
|---|---|
| `getOverdueVendorInvoices` | Overdue open invoice lines, paged |
| `summarizeVendorBalances` | Top vendors by open invoice amount |
| `summarizeVendorAging` | Open invoice amounts by days past due |
| `getFinancialCloseStatus` (deployed to DEV 2026-12-01; tests passed) | Tasks of active period close projects: counts, past due, next tasks. Reads `LedgerPeriodCloseProjectTask`, `LedgerPeriodCloseProject`, `LedgerPeriodCloseArea`; the model now references **ApplicationWorkspaces** |
| `getExchangeRates` (FIN-66, deployed to DEV 2026-12-16; tests passed) | Exchange rates of the currency module for the company's rate type on a date, direct or cross (through USD, EUR or the accounting currency), and converted amounts. Shared class `FCC_AgentExchangeRate` with contracts `FCC_AgentExchangeRateRequest`, `…Response`, `…Row`, so any agent's service can offer it; the Finance service checks for any Finance Agent role and logs the call. `FCC_FinCurrencyConverter` and the sales company comparison use the same class. D365 is asked for a rate only when the rate type holds the pair, so no error is raised inside a transaction |
| `getUserContext` (deployed to DEV 2026-12-04; tests passed) | Conversation defaults: the companies where the user holds a Finance Agent reader, receivables, purchase review, or payment review role (or System administrator), each with its accounting currency, a suggested company, and today in the user's time zone. The ledger reader role and the `ledger` flag were deployed to DEV on 2026-12-11. Reads `CompanyInfo`, `Ledger`, `UserInfo`, and role assignments. Companies without a ledger are left out; at most 50 are listed, and the user's own company is always among them (deployed to DEV 2026-12-08) |

Field mapping: [data model](data-model.md#3-contract-mapping). Inputs and outputs: [overview](finance-agent/overview.md#24-service-operations).

### 2.3 Processing in D365

1. **Authenticate:** D365 validates the user's Entra ID token.
2. **Validate:** the service checks every input; it can be called by any authenticated client.
3. **Authorize the company** (`FCC_FinanceAgentGuard`): the user needs `FCC_FinanceAgentReader` or System administrator, assigned directly, with no company restriction or one that includes `dataAreaId`. Otherwise `AUTHORIZATION_DENIED`, also when the company does not exist.
4. **Query:** fixed queries on `VendTransOpen` and `VendTrans` after `changecompany`. No caller-supplied tables, fields, or filters.
5. **Respond:** `errorCode`, `errorMessage`, `dataAreaId`, `retrievedAtUtc`, `isComplete`, and the rows.

| Behavior | Detail |
|---|---|
| Errors | `errorCode` inside an HTTP 200 response |
| Paging | `nextRecId` is passed back as `afterRecId`. It is unsigned, so a changed value is not detected |
| Ranking | D365 aggregates every matching line, keeps `top` (1–100) vendors, and reads names only for those |
| Long values | X++ shortens over-long strings on assignment, so the guard returns no rows for an over-long vendor account and denies an over-long company |
| Vendor accounts | Leading or trailing white space and control or invisible characters are rejected |

### 2.4 Known gaps against the API path

In DEV (since 2026-12-01) each call to them, including refusals and failures, writes the shared `FCC_AgentAuditLog` with a correlation ID that is not returned to the caller, and no data is returned if the log cannot be written. There is no signed paging, no separate reply checks, and no retry. Use with test data and test users. Closing these gaps, or deploying the API, is a decision to take before production (**Author review**).

## 3. Finance Assistant inside D365

The D365 home page adds the `FCC_FinanceAssistantControl` control by Chain of Command. The browser signs the user in and talks to the published agent through the Microsoft 365 Agents SDK client. It calls no new D365 operation: the agent uses the same service through its tools. Flow, setup, security, and limits: [the Finance Assistant](finance-agent/assistant.md).

**Window language:** the control properties `Languages` (the administrator's list) and `UserLanguage` (the D365 user language, a suggestion only) are passed by the home page extensions of both assistants. The texts are generated into the shared script; the choice is stored in browser local storage ([language support](standards/language-support.md)).

The same control serves the [HR Assistant](hr-agent/overview.md#hr-assistant-inside-d365) through a per-agent profile ([blueprint](standards/agent-blueprint.md#5-assistant-inside-d365-one-shared-control)); not deployed in this form.

## 4. Catalogued query

After a query without an error, the service adds `d365Url` ([D365 page link](finance-agent/tool-contracts.md#runfinancialquery-d365-page-link); deployed to DEV, not verified live).

`POST /api/services/FCC_FinanceAgentServiceGroup/FCC_FinIntelligenceService/runFinancialQuery` with `{"_request": {...}}`. The connector reaches it through a pass-through with the same name in `FCC_FinanceAgentService` (deployed to DEV 2026-12-01), so one connector carries every action; the query service still validates, authorizes, and writes the one log record.

It validates the request, authorizes the company, runs the query in X++, writes `FCC_AgentAuditLog`, and returns rows, totals, metric definitions, and a correlation ID. No data is returned if the log cannot be written. All metric definitions are **Draft**.

Receivables (`AR.OpenCustomerInvoices`, deployed to DEV 2026-12-01): groupings `InvoiceLine`, `Customer`, and `AgingBucket`; filter `customerAccounts`; rows carry `customerAccount` and `customerName`. Invoice lines also carry `disputeStatus` from the standard `CustDispute` (`None` when there is no record), and the optional filter `disputeScope` (`Undisputed` leaves out lines whose dispute status is `Disputed`; `DisputedOnly` returns only those) applies to receivables invoice lines only and is rejected elsewhere; a promise to pay is not a dispute (deployed to DEV 2026-12-02). A line counts when it has an invoice number and a positive open amount. Accounts or groupings of the other domain are rejected. The shared engine holds paging, ranking, and buckets of the open-item datasets; a subclass per domain reads the tables.

**Purchase review** (step B; deployed to DEV 2026-12-03; X++ tests pass; not yet called over HTTP). Five datasets, each with one grouping, handled by `FCC_FinApReviewEngine` instead of the open-item engines:

| Dataset (grouping) | Returns | Window applies to | Extra filters |
|---|---|---|---|
| `AP.PurchaseOrderLines` (`PurchaseOrderLine`) | Lines not cancelled, with received and posted invoiced quantity | Order creation date (UTC) | `purchaseOrder` |
| `AP.ProductReceipts` (`ReceiptLine`) | Receipt lines | Receipt date | `purchaseOrder` |
| `AP.VendorInvoices` (`Invoice`) | Invoice headers, amount excluding tax (including it for a pending invoice whose prices include sales tax, flagged `AmountIncludesSalesTax`) | Invoice date; a pending invoice without one: date entered (UTC), flagged `MissingInvoiceDate` | `invoiceStatus` (required) |
| `AP.InvoiceMatching` (`MatchLine`) | Only invoice lines with a flag (AP-02), including every line of an undated pending invoice | As for vendor invoices | `invoiceStatus` (required), `purchaseOrder` |
| `AP.DuplicateInvoices` (`DuplicateCandidate`) | Only invoices that a duplicate rule flags (AP-03) | As for vendor invoices, for the examined invoice | `invoiceStatus` (required), `duplicateWindowDays` (0 = 7, at most 31) |

All need `fromDate` (at most 366 days before `asOfDate`), a currency, `top` 1 to 100, and accept at most one vendor account. Minimum amount, overdue, dispute, bucket, and customer values are rejected; the four purchase review values are rejected for the open-item datasets. Pages continue by `RecId` of the listed record, or of the invoice line or header examined. The listing datasets count and then read one page; matching and duplicates examine every record of the window on every call, report checked records in `totalInvoiceLineCount` and flagged ones in `matchedRowCount`, and read related records line by line (**performance not measured**).

Flags (`FCC_FinApReviewRules`, no tolerance, compared to four decimals): `NoPurchaseOrderLine`, `CurrencyDiffersFromOrder` (prices are then not compared), `NoReceiptRecorded`, `QuantityAboveReceived` (only when something was received), `QuantityAboveOrdered`, `PriceDiffersFromOrder` (per purchase unit; discounts and charges are not compared). Invoiced quantity is the posted quantity of the order line as recorded now, plus the pending line's own quantity; other pending invoices and other lines of the same pending invoice are not added. Duplicates: `SameInvoiceNumber` (same vendor and number: another pending or posted invoice, or a posted vendor credit transaction without an invoice journal, such as a journal entry; any date and currency) and `SameAmountNearDate` (same vendor, currency, and amount to two decimals, not zero, different number, dates within the window; amounts exclude tax, except that a pending invoice with `InclTax` is compared by its total including tax with posted invoices and other such pending invoices, never with a pending invoice whose prices exclude tax). An undated pending invoice cannot match by the near rule; `MissingInvoiceDate` alone does not make it a candidate. The related invoice shown is the first exact one, otherwise the first near one, with its number, status (`Pending`, `Posted`, or `PostedTransaction`), date, currency, and amount (excluding tax, except for `PostedTransaction` and a pending invoice flagged `RelatedAmountIncludesSalesTax`, which include it). A flag is a review item, never a conclusion ([BR-15](functional-specification.md#5-business-rules)).

Contract: `finance-agent/contracts/run-financial-query.schema.json`. Not yet called over HTTP. Design: [Finance Intelligence architecture](finance-intelligence/architecture.md#built-so-far).

**Payment review** (PAY-01; deployed to DEV 2026-12-04, X++ tests passed; not called over HTTP, not tried with the agent). One dataset, `AP.PaymentJournalLines`, grouping `PaymentLine`, handled by `FCC_FinPaymentReviewEngine`. Request: `paymentJournal` (required), `top` and `afterRecId` for paging, and optional `largeAmount` and `earlyPaymentDays` (0 means no flag); other filters are rejected. Response: `totalPaymentAmount` and the line count of the whole journal in the currency, `excludedLineCount` for the other lines, and one page of lines with their flags. A journal that does not exist, is posted, or is not a vendor payment journal returns `JOURNAL_NOT_AVAILABLE`, which is also what the request log records. Marked transactions of another company are not read. Rules: [BR-24](functional-specification.md#5-business-rules); defaults: [priority-agents.md](finance-agent/priority-agents.md#9-build-step-d-payment-journal-review-deployed-to-dev).

**Vendor ledger, sales orders, and not-due** (deployed to DEV 2026-12-09; 11 of 11 new tests and 140 of 140 model X++ tests passed; not tried with the agent). Added after eight test questions had no data. Contract and request rules: [tool contracts](finance-agent/tool-contracts.md#runfinancialquery-vendor-ledger-datasets-and-the-not-due-filter).
- `FCC_FinVendorLedgerEngine` handles `AP.VendorBalances`, `AP.VendorsInMultipleCompanies`, and `AP.InvoiceSettlement`; `FCC_FinSalesEngine` handles `SD.SalesOrders`. `FCC_FinQueryEngine::run` dispatches to them, and `FCC_FinQueryValidator` calls their `accepts` before anything is read. A value of one dataset is rejected on the others.
- **Vendor balances:** net open amount per vendor of one company and currency, from every open vendor transaction (`VendTransOpen` joined to `VendTrans` for the currency), so credit notes, payments, and prepayments count. Every `VendTable` record is read, so a vendor without open transactions has balance 0. Credit means the net is owed to the vendor (open amount negative). Vendors are ranked by absolute balance with `FCC_FinanceAgentService::insertRanked`; the page is an offset (`afterRecId` = vendors already returned) over a ranking built in memory, which is why the offset is capped at 100000.
- **Vendors in several companies:** loops over the companies in which `FCC_FinanceAgentGuard::canReadCompany` is true, reads `VendTable` in each with `changecompany`, and groups by `VendTable.Party`. A party with at least two companies is returned; paging is by party record. No balances are read.
- **Settled invoices:** posted invoices are `VendTrans` with an invoice number and a negative amount in the currency. Fully settled: `Closed` is set (on or before the as-of date). Partly settled: not closed and `SettleAmountCur` is not zero; the amount still open is the sum of the invoice's `VendTransOpen` rows, and settled = invoice amount − still open. A settlement window (`fromDate`) filters `Closed` or `LastSettleDate`. Keyset paging by `VendTrans.RecId`.
- **Not due:** `notDueOnly` adds `DueDate >= asOfDate` to the open-item selects of `FCC_FinPayablesQueryEngine` and `FCC_FinReceivablesQueryEngine`; it is rejected with `overdueOnly`, `AgingBucket`, and datasets without open items.
- **D365 link:** after a successful query, `FCC_FinIntelligenceService` sets `d365Url` from `FCC_FinD365Link`: the environment's host URL, `cmp`, and `mi` for a standard open or past due invoice page, after `hasMenuItemAccess`.
- **Sales orders:** `SalesTable` of type Sales created in the window (`createdDateTime`, UTC), with the line amount per order summed from non-cancelled `SalesLine` rows. All currencies are listed; the total adds only the requested currency, and the other orders are counted in `excludedLineCount`. Security: role `FCC_FinSalesReader` → duty `FCC_FinSalesInquireDuty` → privilege `FCC_FinSalesInquire`. The vendor ledger datasets use the Finance Agent reader role like the open vendor invoices.
- **Customer invoices and all-time orders (deployed to DEV 2026-12-10; 142 of 142 model X++ tests passed; not tried with the agent):** `FCC_FinCustomerInvoiceEngine` handles `AR.CustomerInvoices`: `CustInvoiceJour` by `InvoiceAccount` and invoice date, read with `Query`; the open amount is `CustTrans.AmountCur - SettleAmountCur` matched by account, invoice, voucher, and date. It uses the receivables role. `SD.SalesOrders` accepts an empty `fromDate` and no longer limits the window to 366 days.
- **Sales order reads are dynamic.** A static `select` or join on `SalesTable` or `SalesLine` makes the compiler ask for the Retail module reference, so `FCC_FinSalesEngine` builds `Query` and `QueryRun` objects instead, and the test class inserts sales records through a `Common` buffer. The status is returned with `enum2Symbol`, which gives a harmless cast warning for the extensible enum `SalesStatus`.
- Verified in DEV: the build, the tests with test data, and the `VendTrans` field names. Not yet verified: a live call as a real user, and the figures against D365 pages.

**Finance reports** (**deployed to DEV 2026-12-10**; 156 of 156 model X++ tests passed; not tried with the agent). `FCC_FinReportEngine::run` is dispatched first by `FCC_FinQueryEngine`; the validator calls its `accepts` for these datasets, so the currency is optional only here. Four subclasses read the data ([sources](data-model.md#24-finance-report-sources-deployed-to-dev-2026-12-10)). Each call reads every matching record inside `changecompany`, builds totals per currency and ranked groups in memory, and returns one offset page; performance is **not measured**. Contract: [tool contracts](finance-agent/tool-contracts.md#runfinancialquery-finance-report-datasets); limits: [implementation summary](finance-agent/tester-findings.md).

**Amounts, comparisons, and ageing** (**deployed to DEV 2026-12-10; 163 of 163 model X++ tests passed; not called over HTTP, not tried with the agent**; [rules](finance-agent/tool-contracts.md#runfinancialquery-amounts-comparisons-and-ageing)). The same engines: `FCC_FinStatementReportEngine` lists vendor invoices by amount, `FCC_FinPaymentReportEngine` compares months and periods, `FCC_FinOpenItemReportEngine` reads open items twice for `CustomerChange`, and `FCC_FinBankReportEngine` adds age and `BANK.Transactions` (role `FCC_FinBankReader`; no new security object). Lists ranked by amount hold every matching record in memory; not measured.

**Report files (FIN-38, deployed to DEV 2026-12-14; the completeness guards deployed 2026-12-15):** the service makes a file only when the result is complete and not empty, otherwise it returns `REPORT_EMPTY` (no rows), `REPORT_INCOMPLETE` (more than 5,000 rows, a later page failed, or the report is limited to its top rows; judged by `isComplete`, not `matchedRowCount`, whose meaning differs by engine) or `REPORT_FAILED` (the build raised an error) and no file; the PDF is built by `FCC_FinPdfWriter` (column groups that repeat the first column, wrapped text, repeating header) and Word fits all columns to the page; when `outputFormat` is set, `FCC_FinIntelligenceService.runFinancialQuery` reads the pages of the query itself (the page size stays at most 100; up to 5,000 rows and 60 pages), `FCC_FinReportFile::attach` writes the file from the rows, and the response keeps the totals and carries the file instead of the rows. Security, validation, currency conversion, and the request log are those of the normal query. A flow saves the file ([setup](finance-agent/direct-setup.md#13-report-files-fin-38-to-fin-40)); the agent never sets `outputFormat`.

**Currency conversion (BR-34, deployed to DEV 2026-12-14):** the request has the new field `reportingCurrencyCode` (checked in `FCC_FinQueryValidator`). `FCC_FinQueryEngine::run` runs the dataset, then `FCC_FinCurrencyConverter::convert`: it probes one rate per currency at the as-of date with `CurrencyExchangeHelper::curAmount2CurAmount`, scales every monetary field of the rows (field list in the class; accounting amounts by their accounting currency), converts and adds the totals into one total (`CurrencyConverted`), and appends a sentence to `calculationBasis`. A missing rate converts nothing (`RateMissing` on the totals, notice in the basis). The ledger datasets convert themselves in `FCC_FinLedgerReportEngine` (`reportingCurrencyCode`, else `currencyCode`) with the rate of each fiscal period end; on a missing rate `read()` calls `resetResult()` (new in `FCC_FinReportEngine`) and reads again in the accounting currency. The converter only copies the ledger notice to the basis. Not covered: the older operations `getOverdueVendorInvoices`, `summarizeVendorAging`, `summarizeVendorBalances`, and `getFinancialCloseStatus`.

**Chat turn log (2026-12-14):** the chat window calls the X++ command `LogTurn` of `FCC_FinanceAssistantControl` after each question; it writes `FCC_AgentAuditLog` (`Operation` = `ChatTurn`, `Subject` = `Assistant`, `Outcome` = Answered, Refused, NoReply, Timeout, Error or SignIn, `DurationMs` = browser time, `Detail` = `chars=<answer length>`, `QuestionText` = the question (8,000 characters), `AnswerText` = the last answer (8,000), both agents; deployed to DEV and synchronized 2026-12-14). Credits are not recorded: the chat channel returns no credit value. Refused is a hint from the wording of the reply ("I can't", "unable to" and similar).

**General ledger** (**deployed to DEV 2026-12-11; 172 of 172 model X++ tests passed**; not tried with the agent; [rules](finance-agent/tool-contracts.md#runfinancialquery-general-ledger-datasets)). `FCC_FinLedgerReportEngine` is a further subclass of `FCC_FinReportEngine` for `GL.Expenses` and `GL.Transactions` (the `PaidFromAccount` grouping, deployed 2026-12-11, collects the vouchers of the named accounts and returns their expense lines). It reads `GeneralJournalAccountEntry` of the company's ledger, current posting layer, operating fiscal periods only. Comparisons sum in D365 by main account and ledger dimension for each period; departments come from `DimensionAttributeLevelValueAllView` for the dimension backed by `DimAttributeOMDepartment`. Fiscal periods come from the company's fiscal calendar. Voucher lines of the window are held in memory to rank them; performance is **not measured**. Security: `FCC_FinLedgerInquire` → `FCC_FinLedgerInquireDuty` → `FCC_FinLedgerReader`. `getUserContext` returns `ledger` per company.

**Sales analysis** (built 2026-12-16; [rules](finance-agent/tool-contracts.md#runfinancialquery-sales-analysis-dataset)). `FCC_FinSalesAnalysisEngine` extends `FCC_FinReportEngine` for `SD.SalesAnalysis`: it reads sales order and project invoice lines per company with `changecompany`, groups them by calendar year and month, looks up cost per line in inventory transactions, ranks groups, and completes margins and changes (`NoMargin` when there is no costed revenue). Years and months are returned newest first; `CustomerItem` without a customer keeps one item per customer; `Dimension` takes up to four dimension names and adds each line once per dimension, with a key of position and value. The new request values `rankBy` and `dimensionName` are rejected for other datasets. `FCC_FinCurrencyConverter` also converts cost, gross profit and intercompany amounts. One cost lookup per invoice line; the `Company` grouping skips it unless it ranks by gross profit (`CostNotRead`). Measured on DEV 2026-12-16: all companies, all years in KWD 22.7 s without cost (above 60 s with cost); USMF by month 6.9 s; customer and item 8.3 s.

## 5. X++ design

- The model `FCC_KFASCustomization` is in the USR layer. It uses extensions only, never overlayering.
- The model references the `ProcessAutomation` package, which the standard pending vendor invoice table needs (added and deployed 2026-12-03 for the purchase review).
- The Finance Agent service writes only the request log and changes no business data. The model's writes for these features are the shared request log (`FCC_AgentAuditLog`) and the assistant settings (`FCC_FinanceAssistantParameters`). The HR Agent writes only its request log (`FCC_AgentAuditLog`) and HR requests (`FCC_HrAgentCase`); its [processing and rules](hr-agent/overview.md#security-and-privacy) are documented with the agent. The model references the Leave module for it.
- Security: role `FCC_FinanceAgentReader` → duty `FCC_FinanceAgentInquireDuty` → privileges `FCC_FinanceAgentInquire` and `FCC_FinPayablesInquire`. Receivables: role `FCC_FinReceivablesReader` → duty `FCC_FinReceivablesInquireDuty` → privilege `FCC_FinReceivablesInquire`. Purchase review: role `FCC_FinApReviewReader` → duty `FCC_FinApReviewInquireDuty` → privilege `FCC_FinApReviewInquire`. Payment review: role `FCC_FinPaymentReviewReader` → duty `FCC_FinPaymentReviewInquireDuty` → privilege `FCC_FinPaymentReviewInquire`. Bank data (deployed to DEV 2026-12-10): role `FCC_FinBankReader` → duty `FCC_FinBankInquireDuty` → privilege `FCC_FinBankInquire`.
- Objects: [data model](data-model.md#1-custom-objects).
- Known limit: the role check does not follow parent roles that include `FCC_FinanceAgentReader`.
- **Author review:** verify how organization-hierarchy role restrictions appear to the check, and how the platform's service-operation permission check behaves when the user's default company is outside the role's companies.
- `RunAppCheckerRules` is off. Turn it on before a release build, as the [engineering rules](standards/engineering.md) require.

## 6. API path (built, not deployed)

Production option: custom connector → Azure Function → the same D365 service. The project records that no Azure subscription is available, so it cannot be deployed today ([constraints](finance-intelligence/architecture.md#1-constraints-that-shape-the-design)).

### 6.1 Operations

| Operation | API method and path | Contract |
|---|---|---|
| `getOverdueVendorInvoices` | `POST /finance/vendor-invoices/overdue` | `#/definitions/getOverdueVendorInvoices` |
| `summarizeVendorBalances` | `POST /finance/vendor-balances/summary` | `#/definitions/summarizeVendorBalances` |
| `summarizeVendorAging` | `POST /finance/vendor-aging/summary` | `#/definitions/summarizeVendorAging` |

### 6.2 Request processing

1. **Authenticate** (`EntraTokenValidator`): RS256 signature, v2.0 issuer, audience, tenant, expiry, `oid`, and the delegated scope. App-only tokens are rejected.
2. **Validate** (`RequestParser`): unknown properties, bad company or currency patterns, bad dates, `pageSize`/`top` outside 1–100, and non-positive thresholds are rejected. Bodies over 16,384 characters are rejected.
3. **Exchange the token** (`OnBehalfOfTokenProvider`) for a D365 token for the same user.
4. **Call D365**, which authorizes and queries as in section 2.3.
5. **Check and map** (`FinanceAgentOperations`): the request fails with `D365_VALIDATION_FAILED`, and nothing is dropped or defaulted, when a reply lacks `errorCode`, a row field, or (for invoices) `nextRecId`; contains an empty row; breaks the requested filters; repeats a vendor; returns more vendors than `top`; marks completeness inconsistently; repeats a JSON property; or, for aging, returns buckets that do not match the requested limits or totals.
6. **Page:** `continuationToken` holds the last record position and a filter fingerprint, signed with HMAC-SHA256.
7. **Respond** with `correlationId`, `sourceSystem`, `dataAreaId`, and `retrievedAtUtc`. A safe `x-correlation-id` header from the caller is reused.
8. **Audit:** one `FinanceAgentAudit` log entry with correlation ID, user object ID, operation, company, outcome, result count, and duration. Tokens, amounts, vendor data, and bodies are not logged.

### 6.3 Continuation tokens

A token grants no access, because every page is authorized again, but a changed position would silently skip invoices and give wrong totals. Tokens are therefore tamper-proof.

- Format (opaque to callers): base64 of `2|position|filter fingerprint|HMAC`. Only the exact issued text is accepted.
- A wrong or missing signature, another key, other filters, or the earlier unsigned format returns `INVALID_PARAMETER`.
- Key: `Paging__SigningKey`, at least 32 random bytes, from Key Vault. The app does not start without it.
- Rotation: move the old value to `Paging__PreviousSigningKey`, set the new key, and remove the old one once open conversations have finished.
- Tokens have no expiry and are not bound to a user.

### 6.4 Identity

Delegated on-behalf-of access only, with no app-only fallback. The API app uses a user-assigned managed identity as a federated credential, or a client secret in Key Vault. The Functions authorization level is anonymous; the Entra ID token check replaces function keys.

### 6.5 Errors

Contract: [tool contracts](finance-agent/tool-contracts.md#error-contract).

| Condition | Code | HTTP | Retryable |
|---|---|---|---|
| No or invalid token | `AUTHENTICATION_REQUIRED` | 401 | No |
| Company or data not permitted | `AUTHORIZATION_DENIED` | 403 | No |
| Schema or range violation | `INVALID_PARAMETER` | 400 | No |
| Company not supplied | `COMPANY_CONTEXT_REQUIRED` | 400 | No |
| Request would exceed limits (no tool returns this) | `RESULT_LIMIT_EXCEEDED` | 400 | No |
| D365 business validation error | `D365_VALIDATION_FAILED` | 422 | No |
| D365 unavailable or throttled, or token service failing | `UPSTREAM_UNAVAILABLE` | 503 | Yes |
| D365 call exceeded timeout | `TIMEOUT` | 504 | Yes |
| More pages exist | none | 200 with `isComplete=false` | n/a |

A missing delegated scope returns 403. D365 HTTP 500 and unusable responses map to `D365_VALIDATION_FAILED`. Retryable failures get one retry after one second; `Retry-After` is not read. `INCOMPLETE_DATA` is not emitted. Rate limiting is not implemented (**Author review**).

## 7. Observability

| Path | Available |
|---|---|
| Direct connector | Copilot Studio activity and D365 telemetry only |
| Catalogued query | `FCC_AgentAuditLog` |
| Three Finance Agent operations | `FCC_AgentAuditLog` |
| HR Agent | `FCC_AgentAuditLog` |
| API (not deployed) | `FinanceAgentAudit` log entries; correlation ID sent to D365 as `x-ms-client-request-id`, which the X++ service does not log |

For the API: send telemetry to Application Insights (**Author review:** workspace), and alert on error rate, authorization-denial spikes, timeouts, and incomplete data.

`FCC_AgentAuditLog.DurationMs` (deployed to DEV 2026-12-08) holds the time in D365: each of the four agent services starts a stopwatch in `new()`, which runs once per request, and passes the elapsed milliseconds to the log. Viewing, retention, and end-to-end timing are in [agent operations](services/agent-operations.md).

## 8. Non-functional targets

Proposed, not measured (**Author review**).

| Attribute | Proposed target |
|---|---|
| Response time | p95 < 10 s for one page of 100 records |
| API timeout to D365 | 30 s per attempt, one retry (implemented in the API) |
| Availability | Matches the D365 non-production SLA during the pilot |
| Throughput | Pilot group of 10 users or fewer |

## Related documents

- [Architecture](architecture.md), [functional specification](functional-specification.md), [data model](data-model.md)
- [Configuration](configuration.md), [deployment guide](deployment-guide.md)
- [Integrations](services/integrations.md), [security](services/security.md)
