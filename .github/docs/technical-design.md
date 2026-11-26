# Technical Design

> Status: **Draft**, 2026-11-26. This covers the X++ project baseline and the read-only Finance Agent. No API, connector, or agent code is in this repository yet. This is the design those components must follow.
>
> Items marked **Author review** need confirmation.

## 1. Components

| Component | Technology | Location | Status |
|---|---|---|---|
| X++ extension project | D365 F&O, model `FCC_KFASCustomization` (USR) | `testapp/testapp.rnrproj` | Empty |
| Tool contracts | JSON Schema draft 2020-12 | `finance-agent/tool-contracts.json` | Defined |
| Finance Agent | Microsoft Copilot Studio custom agent | Power Platform environment | Not in repo |
| Custom connector | Power Platform custom connector `Finance Agent Read Only` | Power Platform environment | Not in repo |
| Orchestration / API | CrewAI service, Azure Function, or approved REST API | Azure | Not in repo |
| System of record | D365 Finance OData / custom service | Cloud-hosted environment | Available (test user set up) |

## 2. Runtime flow

```mermaid
sequenceDiagram
    actor U as Finance user
    participant CS as Copilot Studio agent
    participant CC as Custom connector
    participant API as API (CrewAI / Azure Function)
    participant D as D365 Finance

    U->>CS: "Overdue vendor invoices above ₹1,00,000 for USMF"
    CS->>CS: Classify request, check company / date / currency
    alt Required value missing
        CS-->>U: Clarification question
    else Request complete
        CS->>CC: getOverdueVendorInvoices(dataAreaId, asOfDate, ...)
        CC->>API: HTTPS + OAuth 2.0 (Entra ID, delegated)
        API->>API: Validate token, scope, schema, limits
        API->>D: OData query (bounded, user context)
        D-->>API: Open vendor transactions
        API-->>CC: items + correlationId + isComplete
        CC-->>CS: Typed response
        CS->>CS: Group, total, rank, reconcile
        CS-->>U: Summary, filters, table, limitations
    end
```

## 3. API design

### 3.1 Operations

| Operation | Method / path (**Author review**) | Contract |
|---|---|---|
| `getOverdueVendorInvoices` | `POST /finance/vendor-invoices/overdue` | `#/definitions/getOverdueVendorInvoices` |
| `summarizeVendorBalances` | `POST /finance/vendor-balances/summary` | `#/definitions/summarizeVendorBalances` |

POST with a JSON body is used so that callers cannot build arbitrary query strings. Both operations are read-only and safe to retry.

### 3.2 Request processing

1. **Authenticate.** Validate the Entra ID token: issuer, audience, tenant, required scope, and user identity.
2. **Validate the schema.** Reject unknown properties (`additionalProperties: false`), bad `dataAreaId` patterns, `pageSize`/`top` outside 1–100, and non-positive thresholds. Return `INVALID_PARAMETER`.
3. **Authorize the company.** Confirm the user can access `dataAreaId` in D365. Otherwise return `AUTHORIZATION_DENIED` without saying whether the company exists.
4. **Query D365.** Build the OData query on the server from validated inputs only. Never pass through model-supplied filters, entity names, or fields.
5. **Map.** Convert D365 fields to the contract (see [data-model.md](data-model.md)). Normalize the sign so `outstandingAmount` is positive.
6. **Page.** Pass the OData continuation link back in an opaque `continuationToken`, at most 2048 characters. Set `isComplete=false` when more pages exist.
7. **Respond.** Add `correlationId`, `sourceSystem="D365 Finance"`, `dataAreaId`, and `retrievedAtUtc`.
8. **Audit.** Log the correlation ID, user object ID, operation, company, result count, duration, and outcome. Never log tokens or amounts tied to a person.

### 3.3 Identity

- **Delegated (on-behalf-of) access is preferred.** D365 then applies the user's own roles and legal-entity restrictions.
- If the API must use an app identity, it has to enforce the user's company access itself. This needs security-owner approval. **Author review:** pick one model and record it in [services/security.md](services/security.md).
- Secrets go in Azure Key Vault, or use managed identity. None go in code or connector definitions.

### 3.4 Errors

Use the error contract in [agents/finance-agent-tool-contracts.md](agents/finance-agent-tool-contracts.md#error-contract):

| Condition | Code | HTTP | Retryable |
|---|---|---|---|
| No or invalid token | `AUTHENTICATION_REQUIRED` | 401 | No |
| Company or data not permitted | `AUTHORIZATION_DENIED` | 403 | No |
| Schema or range violation | `INVALID_PARAMETER` | 400 | No |
| Company not supplied or resolvable | `COMPANY_CONTEXT_REQUIRED` | 400 | No |
| Request would exceed limits | `RESULT_LIMIT_EXCEEDED` | 400 | No |
| D365 business validation error | `D365_VALIDATION_FAILED` | 422 | No |
| D365 unavailable / throttled | `UPSTREAM_UNAVAILABLE` | 503 | Yes |
| D365 call exceeded timeout | `TIMEOUT` | 504 | Yes |
| Partial data returned | `INCOMPLETE_DATA` | 200 + `isComplete=false` | Yes |

### 3.5 Non-functional targets (**Author review**)

| Attribute | Proposed target |
|---|---|
| Response time | p95 < 10 s for one page of 100 records |
| D365 call timeout | 30 s, with one retry and exponential backoff for retryable errors |
| Availability | Matches the D365 non-production SLA during the pilot |
| Throughput | Pilot group of ≤ 10 users |

## 4. X++ project design

- The model `FCC_KFASCustomization` is in the USR layer. It uses extensions only, never overlayering.
- No X++ is needed for release 1 if a standard entity exposes open vendor transactions with due dates. If none does, add a **read-only custom data entity** over `VendTransOpen` / `VendTrans` / `VendTable` to this model (see [data-model.md](data-model.md#4-gaps-and-decisions)).
- Before the first release build, set `RunAppCheckerRules=True` in `testapp.rnrproj`, as the quality gates in [instructions.md](instructions.md) require.

## 5. Observability

- Pass the correlation ID from Copilot Studio through the connector and API to the D365 call logs.
- Send API telemetry to Application Insights. **Author review:** confirm the workspace.
- Alert on error rate, `AUTHORIZATION_DENIED` spikes, timeouts, and incomplete-data rates.

## 6. Related documents

- [architecture.md](architecture.md), [functional-specification.md](functional-specification.md), [data-model.md](data-model.md)
- [configuration.md](configuration.md), [deployment-guide.md](deployment-guide.md)
- [services/integrations.md](services/integrations.md), [services/security.md](services/security.md)

## Revision history

| Date | Change |
|---|---|
| 2026-11-26 | First draft. |
