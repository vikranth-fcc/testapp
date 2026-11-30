# Finance Agent: functional and technical overview

> Status: **Tested in development**, 2026-11-29. Not approved for production. Items marked **Author review** need confirmation.

**Contents:** [Functional](#1-functional-overview) · [Technical](#2-technical-overview) · [Security](#3-security) · [Setup and operations](#4-setup-and-operations) · [Test status](#5-test-status) · [Limitations and next steps](#6-limitations-and-next-steps)

## 1. Functional overview

### 1.1 Purpose

The Finance Agent lets authorized Dynamics 365 Finance users ask about vendor invoices in plain language. It only reads data. D365 Finance remains the system of record.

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
| Vendor balance | All open invoice lines, **including those not yet due** |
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
| Audit log and correlation ID | None from this solution | API |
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

### 2.4 Service operations

Path: `POST /api/services/FCC_FinanceAgentServiceGroup/FCC_FinanceAgentService/<operation>` with the body `{"_request": {...}}`.

| Operation | Inputs | Returns |
|---|---|---|
| `getOverdueVendorInvoices` | `dataAreaId`, `asOfDate`, `minimumOutstandingAmount` (> 0), `currencyCode`, `pageSize` (1–100), `vendorAccount` (optional), `afterRecId` | Invoice lines: vendor, name, invoice, invoice date, due date, currency, open amount; `nextRecId` |
| `summarizeVendorBalances` | `dataAreaId`, `asOfDate`, `currencyCode`, `top` (1–100), `vendorAccounts` (optional, up to 100) | Vendors: rank, account, name, currency, open amount, open line count |

Both responses include `errorCode`, `errorMessage`, `dataAreaId`, `retrievedAtUtc`, and `isComplete`.

| `errorCode` | Meaning |
|---|---|
| `COMPANY_CONTEXT_REQUIRED` | No company supplied |
| `INVALID_PARAMETER` | A value failed validation |
| `AUTHORIZATION_DENIED` | The user may not read that company, or it does not exist |

`summarizeVendorAging` takes `dataAreaId`, `asOfDate`, `currencyCode`, and `bucketDays`, and returns buckets, totals, and the calculation basis. Expense trends and unusual-transaction detection are not implemented; see [capability status](finance-agent-capabilities.md).

### 2.5 Data sources

`VendTransOpen` joined to `VendTrans` (invoice number present, negative open amount), with vendor names from `VendTable`. Overdue results are paged on `VendTransOpen.RecId`. No tables or data are created or changed. Field mapping is in the [data model](../data-model.md#3-contract-mapping).

## 3. Security

| Control | Implementation |
|---|---|
| Sign-in | Entra ID, delegated: calls run as the signed-in user |
| Connector credential | Managed identity federated credential; no client secret |
| Permission | `FCC_FinanceAgentReader` role → duty → privilege for the three operations only |
| Company access | The service checks the role assignment and its company restriction |
| Input | Fixed queries; no caller-supplied tables, fields, filters, or wildcards |
| Data returned | Only the listed fields; no bank or payment details |
| Writes | None; the service contains no insert, update, or delete |

The role must be assigned directly, not through a parent role. System administrators pass the company check. See [security services](../services/security.md#finance-agent-security-design).

## 4. Setup and operations

| Task | Guide |
|---|---|
| Direct setup, agent instructions | [finance-agent-direct-setup.md](finance-agent-direct-setup.md) |
| Use the agent inside D365 | [finance-assistant.md](finance-assistant.md) (deployed to DEV, not yet tried live) |
| API setup | [finance-agent-copilot-studio-setup.md](finance-agent-copilot-studio-setup.md) |
| Azure and Power Platform requirements | [finance-agent-environment-requirements.md](finance-agent-environment-requirements.md) |
| Build and deployment | [deployment-guide.md](../deployment-guide.md) |
| Problems and fixes | [troubleshooting.md](../troubleshooting.md) |

Deployment needs a model build **and** a database synchronization before the role can be assigned.

## 5. Test status

Development environment, test company `USMF`, 2026-11-29. Later service changes, including aging, were built into the environment afterwards. The author confirms that live verification was completed in DEV (2026-11-30); the results are not captured here.

| Test | Result |
|---|---|
| Connector sign-in with managed identity | Passed |
| Vendor ranking matches the database | Passed |
| Overdue invoices match the database | Passed |
| Agent: overdue summary and ranking | Passed |
| Agent: asks for missing details | Passed |
| Another company is refused | Passed |
| Write request is refused | Passed |
| Off-topic question is not answered | Passed |
| API unit tests | Passed (176) |
| Paging beyond one page, timeouts, failures | Not run |
| Second user, credit notes, part-paid invoices | Not run |
| X++ security, ranking, and aging tests | Passed (29) |

## 6. Limitations and next steps

- The tested setup runs in a development environment and the default Power Platform environment.
- It has no audit log of its own.
- The agent calculates vendor subtotals for overdue lists; check totals on large results.
- **Author review:** confirm the agent's Copilot Studio harness, billing, and credit limit.
- **Author review:** finance approval of the invoice definition and totals; security approval of access control and audit.
- Before production: a controlled environment, a release process, named owners, and a decision on the API path.

## Revision history

| Date | Change |
|---|---|
| 2026-11-29 | First version. |
| 2026-11-29 | Updated ranking, paging, and test status. |
| 2026-11-26 | Updated test status and the pending deployment. |
| 2026-11-26 | Added aging, capability status, and test status. |
| 2026-11-30 | Recorded the author's verification and added the in-D365 assistant. |
