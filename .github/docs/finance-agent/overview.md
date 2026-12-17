# Finance Agent: functional and technical overview

> Status: **Tested in development**, 2026-12-10. The agent runs through the direct connector and is published. The Azure API is not deployed. Not approved for production. Items marked **Author review** need confirmation.

**Contents:** [Functional](#1-functional-overview) · [Technical](#2-technical-overview) · [Security](#3-security) · [Setup and operations](#4-setup-and-operations) · [Test status](#5-test-status) · [Limitations and next steps](#6-limitations-and-next-steps)

## 1. Functional overview

### 1.1 Purpose

The Finance Agent lets authorized Dynamics 365 Finance users ask about vendor invoices in plain language. It only reads data. D365 Finance remains the system of record.

Users reach it in Copilot Studio or Teams, and through the [Finance Assistant](assistant.md) inside D365 (live test in progress). Wider goals that are not built are in [future scope](future-scope.md).

### 1.2 Users

| User | Typical need |
|---|---|
| AP or finance manager | Which invoices are overdue, and how much per vendor |
| Finance controller | Which vendors carry the largest open balances |
| Pilot test user | Validate answers against D365 |

Each user needs a D365 account and the **Finance Agent reader** role for the companies they may see.

### 1.3 What it can do

| Capability | Example question | Information needed |
|---|---|---|
| List overdue open invoices | *Find overdue vendor invoices above 1,000 USD for USMF as of today* | Company, as-of date, currency, minimum open amount; optionally one vendor |
| Summarize overdue balance by vendor | *…and summarize by vendor* | Same as above |
| Age open invoices | *Age open USD invoices for USMF in 30, 60 and 90 days* | Company, date, currency, bucket limits |
| Rank vendors by open balance | *Show the top 5 vendors by balance for USMF in USD* | Company, date, currency, number of vendors (default 10) |
| Ask for missing details | *Show overdue invoices* | The agent asks before showing figures |

### 1.4 What it will not do

It does not post journals, approve or create payments, settle invoices, change master data or periods, create purchase orders, adjust inventory, or query several companies in one request. It points the user to the normal D365 process.

### 1.5 Business rules

| Topic | Rule |
|---|---|
| Overdue | Open now, with a due date earlier than the as-of date. Lines without a due date are not overdue |
| Outstanding amount | The amount open now, in the invoice currency, shown as a positive number |
| Not net payables | Balances and aging are current open invoice amounts only |
| Threshold | Inclusive ("at least"), applied to each open line |
| Vendor balance | All posted vendor transactions (instruction changed 2026-12-10, not yet published). The open invoice summary covers all open invoice lines, **including those not yet due**, and is used only when open invoices are asked for |
| Credit notes and payments | Excluded and not netted, so a figure is not the net amount owed |
| History | Past open balances are not reconstructed; the as-of date only decides what is overdue |
| Counts | Open invoice lines; one invoice with a payment schedule can count more than once |
| Scope | One company and one currency per request |

The full list is in the [functional specification](../functional-specification.md#5-business-rules).

### 1.6 What an answer contains

A short summary; company, as-of date, currency, and filters; data source and retrieval time; record count and totals; a table; and limitations.

## 2. Technical overview

### 2.1 Architecture

Two integration paths exist. Both end in the same D365 service.

```mermaid
flowchart LR
    U[Finance user<br/>Entra ID] --> CS[Copilot Studio<br/>Finance Agent]
    CS -->|Test setup, in use| DC[Custom connector<br/>D365 Direct]
    CS -.->|Production option, not deployed| AC[Custom connector<br/>Read Only]
    AC -.-> API[Azure Function<br/>.NET 10]
    DC --> SVC[D365 custom service<br/>FCC_FinanceAgentService]
    API -.-> SVC
    SVC --> DB[(Open vendor<br/>transactions)]
```

| Topic | Direct (tested) | Through the API (not deployed) |
|---|---|---|
| Azure subscription | Not needed | Needed |
| Validation and company check | X++ | API and X++ |
| Audit log and correlation ID | D365 request log (deployed to DEV 2026-12-01); the correlation ID is not returned | API |
| Errors | `errorCode` inside a 200 response | HTTP status and error contract |
| Paging | `nextRecId` / `afterRecId` (unsigned) | Signed continuation token |

### 2.2 Request flow (direct)

```mermaid
sequenceDiagram
    actor U as Finance user
    participant A as Copilot Studio agent
    participant C as Custom connector
    participant D as D365 service

    U->>A: Question
    alt Details missing
        A-->>U: Clarification question
    else Complete
        A->>C: Call tool with validated inputs
        C->>D: HTTPS with the user's delegated token
        D->>D: Validate input, check role for the company
        D-->>C: Items, or errorCode
        C-->>A: Response
        A-->>U: Summary, filters, table, limitations
    end
```

### 2.3 Components

| Component | Location |
|---|---|
| X++ service, contracts, guard, security objects (`FCC_FinanceAgent*`) | `metadata/FCC_KFASCustomization/`, referenced by `testapp/testapp.rnrproj` |
| Direct connector definition | [`finance-agent-d365-direct.swagger.json`](../../../finance-agent/connector/finance-agent-d365-direct.swagger.json) |
| API connector definition | [`finance-agent.swagger.json`](../../../finance-agent/connector/finance-agent.swagger.json) |
| API, core library, unit tests | `finance-agent/api/` |
| Tool contracts for the API path | [`tool-contracts.json`](../../../finance-agent/tool-contracts.json) |
| Model source sync script | `scripts/sync-model.ps1` |
| Teams app icons | `finance-agent/assets/app-icons/`: `color.png` (192 x 192, made from `head-source.png`, the head picture the author supplied on 2026-12-08, which carries no Microsoft logo) and `outline.png` (32 x 32, dark blue lines because the Teams accent color is light, `#D2E6FD`; changed 2026-12-15, to be uploaded again), made by `scripts/build-agent-icons.ps1`. Made 2026-12-08; uploaded to the agent 2026-12-15 |

### 2.4 Service operations

Path: `POST /api/services/FCC_FinanceAgentServiceGroup/FCC_FinanceAgentService/<operation>` with the body `{"_request": {...}}`.

| Operation | Inputs | Returns |
|---|---|---|
| `getOverdueVendorInvoices` | `dataAreaId`, `asOfDate`, `minimumOutstandingAmount` (> 0), `currencyCode`, `pageSize` (1–100), `vendorAccount` (optional), `afterRecId` | Invoice lines: vendor, name, invoice, invoice date, due date, currency, open amount; `nextRecId` |
| `summarizeVendorBalances` | `dataAreaId`, `asOfDate`, `currencyCode`, `top` (1–100), `vendorAccounts` (optional, up to 100) | Vendors: rank, account, name, currency, open amount, open line count |
| `summarizeVendorAging` | `dataAreaId`, `asOfDate`, `currencyCode`, `bucketDays` (1–6 increasing limits) | Amount and line count per bucket, totals, calculation basis |
| `runFinancialQuery` (deployed to DEV 2026-12-01) | A catalogued dataset (open vendor or customer invoices, purchase review, or [payment journal review](priority-agents.md#9-build-step-d-payment-journal-review-deployed-to-dev)), grouping, `dataAreaId`, `asOfDate`, `currencyCode`, filters | Rows and totals for the dataset, with metric definitions (Draft). Purchase and payment review each need their own role. Pass-through to `FCC_FinIntelligenceService` |
| `runFinancialQuery` finance report datasets (deployed to DEV 2026-12-10) | As above plus `bankAccount`, `paymentMethod`, `status`, `agingBasis`, `invoiceNumber`; currency optional | Rows and `totals` per currency ([contract](tool-contracts.md#runfinancialquery-finance-report-datasets)) |
| `getFinancialCloseStatus` (deployed to DEV 2026-12-01; tests passed) | `dataAreaId`, `asOfDate`, `openOnly`, `top` (1–100) | Counts of tasks not started, in progress, complete, and past due; the next tasks; names tasks, never people |
| `getUserContext` (deployed to DEV 2026-12-04; tests passed) | None | `today`, `defaultCompany`, `companyCount`, and companies (ID, name, accounting currency, available areas). No `dataAreaId` or finance data |

All responses include `errorCode`, `errorMessage`, `dataAreaId`, `retrievedAtUtc`, and `isComplete`.

| `errorCode` | Meaning |
|---|---|
| `COMPANY_CONTEXT_REQUIRED` | No company supplied |
| `INVALID_PARAMETER` | A value failed validation |
| `AUTHORIZATION_DENIED` | The user may not read that company, or it does not exist |

General ledger expense comparisons and voucher lines are deployed to DEV (2026-12-11), not tried with the agent; unusual-transaction detection is not implemented; see [capability status](capabilities.md).

### 2.5 Data sources

`VendTransOpen` joined to `VendTrans` (invoice number present, negative open amount), with vendor names from `VendTable`. Overdue results are paged on `VendTransOpen.RecId`. No tables or data are created or changed. Field mapping is in the [data model](../data-model.md#3-contract-mapping).

## 3. Security

| Control | Implementation |
|---|---|
| Sign-in | Entra ID, delegated: calls run as the signed-in user |
| Connector credential | Managed identity federated credential; no client secret |
| Permission | `FCC_FinanceAgentReader` role → duty → privileges for the three operations, the close status, and the catalogued query `runFinancialQuery` |
| Company access | The service checks the role assignment and its company restriction |
| Input | Fixed queries; no caller-supplied tables, fields, filters, or wildcards |
| Data returned | Only the listed fields. The three vendor operations return no bank or payment details. The [finance report datasets](tester-findings.md) (deployed to DEV 2026-12-10) return payments and company bank data under the separate bank reader role; vendor and customer bank details are not read |
| Writes | No business data. The service writes only its request log |

The role must be assigned directly, not through a parent role. System administrators pass the company check. See [security services](../services/security.md#finance-agent-security-design).

## 4. Setup and operations

| Task | Guide |
|---|---|
| Direct setup (test) | [direct-setup.md](direct-setup.md) |
| Use the agent inside D365 | [assistant.md](assistant.md) (deployed to DEV, live test in progress) |
| API setup (production option) | [api-setup.md](api-setup.md) |
| Agent instructions | [instructions.md](instructions.md) |
| Tool contracts | [tool-contracts.md](tool-contracts.md) |
| Testing, governance, and release | [testing-and-release.md](testing-and-release.md) |
| Azure and Power Platform requirements | [environment-requirements.md](environment-requirements.md) |
| Technical design | [technical-design.md](../technical-design.md) |
| Build and deployment | [deployment-guide.md](../deployment-guide.md) |
| Problems and fixes | [troubleshooting.md](../troubleshooting.md) |

Deployment needs a model build **and** a database synchronization before the role can be assigned.

## 5. Test status

Development environment, test company `USMF`.

| Test | Result | Date |
|---|---|---|
| Connector sign-in with managed identity | Passed | 2026-11-29 |
| Vendor ranking and overdue invoices match the database | Passed | 2026-11-29 |
| Agent: overdue summary, ranking, asks for missing details | Passed | 2026-11-29 |
| Agent: other company and write request refused; off-topic not answered | Passed | 2026-11-29 |
| Aging and the rebuilt service, live | Confirmed by the author; results not captured | 2026-11-30 |
| X++ tests: service (31), assistant (5), payables query (11), receivables query (7), close status (4), pass-through (1) | 59 of 59 passed | 2026-12-01 |
| API unit tests, including connector contract checks | 283 of 283 passed (176 of 176 on 2026-12-03) | 2026-12-16 |
| Request log record of a real agent call | Recorded for real Finance agent calls ([agent operations](../services/agent-operations.md#2-what-is-tracked)); content not reviewed | 2026-12-08 |
| Agent with the [combined instructions](instructions.md) | **Not run** | |
| Paging beyond one page, timeouts, failures | Not run | |
| Second user, credit notes, part-paid invoices | Not run | |
| Finance Assistant live in D365 | In progress; see [open tests](assistant.md#live-tests-still-to-do) | |

## 6. Limitations and next steps

- The tested setup runs in a development environment and the default Power Platform environment.
- Request logging is deployed to DEV; a record from a real agent call has not been checked, and the log screen, call timing, and cleanup are [deployed to DEV](../services/agent-operations.md#2-what-is-tracked), and no retention period is decided.
- The [review of 2026-12-01](review-feedback.md#4-accepted-order-and-progress) sets the order of further work.
- The agent calculates vendor subtotals for overdue lists; check totals on large results.
- The agent is on the Microsoft Copilot harness ([confirmed 2026-12-08](../services/agent-operations.md#1-cost-and-speed)), not the standard harness of the design. **Author review:** keep it, and set a credit limit.
- **Author review:** finance approval of the invoice definition and totals; security approval of access control and audit.
- Before production: a controlled environment, a release process, named owners, and a decision on the API path.
