# Finance Agent and ERP assistant: future scope

> Status: **Vision, not implemented**, 2026-12-01. This records the wider goal and the rules any extension must follow. What exists today is in the [overview](overview.md) and [capability status](capabilities.md). The finance program, its design, and its delivery plan are in [Finance Intelligence](../finance-intelligence/architecture.md).

## 1. Objective

Give authorized D365 Finance & Operations users a natural-language interface for retrieving, analyzing, and later safely acting on ERP information. D365 stays the system of record. The agent assists and never bypasses ERP security, business logic, workflow, or approval controls.

**Users:** finance, procurement, warehouse and inventory, and sales managers; data governance teams; D365 administrators and technical consultants.

## 2. Candidate scenarios

| Area | Scenarios |
|---|---|
| Finance | Expense trends and unusual patterns for review; vendor and ledger transaction inquiry; financial close status; reconciliation exceptions; support for general ledger, receivables, fixed assets, budgeting, and cash and bank |
| Inventory | Stock below minimum; availability; slow-moving products and discrepancies; replenishment recommendations |
| Procurement | Delayed purchase orders by vendor; vendor delivery performance; pending requisitions and bottlenecks; vendor comparison |
| Sales | Pending orders; delayed deliveries; order status by customer; sales performance |
| Data governance | Incomplete master data; possible duplicates; validation failures |

Overdue vendor invoices, open balances, and aging are already built.

## 3. Target architecture

For finance, the [Finance Intelligence architecture](../finance-intelligence/architecture.md#2-target-architecture) is the proposed design. The general layering for any ERP domain is:

```mermaid
flowchart LR
    User[Business user] --> Agent[AI agent<br/>Copilot Studio]
    Agent --> Tools[Approved tools<br/>custom connector]
    Tools --> Integration[Integration layer<br/>services / OData / APIs]
    Integration --> FNO[D365 Finance & Operations]
    FNO --> Events[Business events]
    Events --> Integration
    Agent --> Audit[Audit, monitoring, tracing]
    Integration --> Audit
```

| Layer | Owns |
|---|---|
| D365 | Data, authorization, validation, transaction processing, business rules |
| Integration | Contracts, transformation, orchestration, retries, throttling, idempotency, reconciliation, failure handling |
| Agent | Understanding intent, selecting an approved tool, supplying validated parameters, explaining results |

Integration options, simplest supported first: OData and Data Entities; REST APIs and custom services for business logic; Business Events for notifications; Azure Functions for transformation and processing; Logic Apps or Power Automate for orchestration and approvals. For the Dynamics 365 ERP MCP server, see [When to add MCP](testing-and-release.md#when-to-add-mcp).

## 4. Rules for any new tool

- One business purpose, a strict input schema with limits, and an explicit read-only or write classification.
- No endpoint, query, table, or field chosen freely by the model. Unsupported operations are denied by default.
- The user's identity, role, and company boundaries enforced on every request.
- Output with source context and a correlation ID; pagination or aggregation for large results.
- A confirmed source entity or service, security behavior, and test evidence before implementation.
- Contracts define errors, timeouts, retries, idempotency, and reconciliation. Failed asynchronous messages go to dead-letter or exception handling.
- Audit the user, request, tool, endpoint, outcome, and approvals, without secrets or unnecessary personal data. Alert on authentication failures, denials, repeated errors, latency, and reconciliation mismatches.
- Answers separate D365 facts, calculations, and recommendations, and never invent data.

## 5. Write operations

None exist. Any future write must use an approved D365 business operation, enforce its validations and permissions, require explicit user confirmation, be audited and recoverable, and require human approval for journal posting, payment approval, master or vendor bank data changes, tax decisions, period changes, purchase-order approval, and inventory adjustments. The agent must never present a recommendation or draft as executed.
