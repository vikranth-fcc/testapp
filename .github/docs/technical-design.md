# Technical Design

> Status: **Draft**, 2026-11-29. The X++ service and direct connector are tested in development. The Azure API is implemented but not deployed. See the [overview](agents/finance-agent-overview.md).
>
> Items marked **Author review** need confirmation.

## 1. Components

| Component | Technology | Location | Status |
|---|---|---|---|
| X++ service | D365 F&O, model `FCC_KFASCustomization` (USR) | `testapp/testapp.rnrproj` | Deployed and tested in DEV |
| Tool contracts | JSON Schema draft 2020-12 | `finance-agent/tool-contracts.json` | Defined |
| API core | .NET 10 library: validation, token checks, on-behalf-of, D365 client, mapping, audit | `finance-agent/api/src/FinanceAgent.Core` | Unit tested |
| API host | Azure Functions v4, isolated worker | `finance-agent/api/src/FinanceAgent.Functions` | Starts locally and rejects unauthenticated calls; not deployed |
| Custom connector | OpenAPI 2.0 for `Finance Agent Read Only` | `finance-agent/connector/finance-agent.swagger.json` | Defined; not imported |
| Finance Agent | Microsoft Copilot Studio custom agent | Power Platform environment | Created; core tests passed; not published |
| System of record | D365 Finance custom service | Cloud-hosted environment | Available (test user set up) |

A separate CrewAI orchestration service is not part of release 1: Copilot Studio orchestrates the three tools.

## 2. Runtime flow

```mermaid
sequenceDiagram
    actor U as Finance user
    participant CS as Copilot Studio agent
    participant CC as Custom connector
    participant API as API (Azure Function)
    participant D as D365 Finance

    U->>CS: "Overdue vendor invoices above ₹1,00,000 for USMF"
    CS->>CS: Classify request, check company / date / currency
    alt Required value missing
        CS-->>U: Clarification question
    else Request complete
        CS->>CC: getOverdueVendorInvoices(dataAreaId, asOfDate, ...)
        CC->>API: HTTPS + OAuth 2.0 (Entra ID, delegated)
        API->>API: Validate token, scope, schema, limits
        API->>D: Custom service call (on-behalf-of token)
        D->>D: Check role for the company, query open items
        D-->>API: Open vendor transactions
        API-->>CC: items + correlationId + isComplete
        CC-->>CS: Typed response
        CS->>CS: Group, total, rank, reconcile
        CS-->>U: Summary, filters, table, limitations
    end
```

## 3. API design

### 3.1 Operations

| Operation | API method and path | D365 service operation | Contract |
|---|---|---|---|
| `getOverdueVendorInvoices` | `POST /finance/vendor-invoices/overdue` | `getOverdueVendorInvoices` | `#/definitions/getOverdueVendorInvoices` |
| `summarizeVendorBalances` | `POST /finance/vendor-balances/summary` | `summarizeVendorBalances` | `#/definitions/summarizeVendorBalances` |
| `summarizeVendorAging` | `POST /finance/vendor-aging/summary` | `summarizeVendorAging` | `#/definitions/summarizeVendorAging` |

D365 calls go to `POST /api/services/FCC_FinanceAgentServiceGroup/FCC_FinanceAgentService/<operation>` with the body `{"_request": {...}}`. POST with a JSON body prevents callers from building query strings. All operations are read-only and safe to retry.

### 3.2 Request processing

1. **Authenticate** (`EntraTokenValidator`): RS256 signature, v2.0 issuer, audience, tenant, expiry, `oid`, and the delegated scope. App-only tokens are rejected.
2. **Validate** (`RequestParser`): unknown properties, bad company or currency patterns, bad dates, `pageSize`/`top` outside 1–100, and non-positive thresholds are rejected. Bodies over 16,384 characters are rejected.
3. **Exchange the token** (`OnBehalfOfTokenProvider`) for a D365 token for the same user.
4. **Authorize the company** (X++ `FCC_FinanceAgentGuard`): the user needs the `FCC_FinanceAgentReader` or System administrator role, assigned directly, with no company restriction or one that includes `dataAreaId`. Otherwise `AUTHORIZATION_DENIED`, also when the company does not exist.
5. **Query** (X++ `FCC_FinanceAgentService`): fixed queries on `VendTransOpen` and `VendTrans`. The service repeats input validation because it can be called directly.
6. **Check and map** (`FinanceAgentOperations`): the request fails with `D365_VALIDATION_FAILED`, and nothing is dropped or defaulted, when a reply lacks `errorCode`, a row field, or (for invoices) `nextRecId`; contains an empty row; breaks the requested filters, including the vendor filter; repeats a vendor; or returns more vendors than `top`; marks a page or balance result inconsistently with `isComplete`; repeats a JSON property; or, for aging, returns buckets that do not match the requested limits or the totals. Vendor accounts may not contain leading or trailing white space or control or invisible characters; the API and X++ use the same expression. The API sends `top` to D365 and numbers the returned vendors.
7. **Page:** `continuationToken` holds the last record position and a fingerprint of the filters, signed with HMAC-SHA256 (see below). `isComplete=false` when more rows exist.
8. **Respond** with `correlationId`, `sourceSystem`, `dataAreaId`, and `retrievedAtUtc`. A safe `x-correlation-id` header from the caller is reused.
9. **Audit:** one `FinanceAgentAudit` log entry with correlation ID, user object ID, operation, company, outcome, result count, and duration. Tokens, amounts, vendor data, and bodies are not logged.

#### Continuation token integrity

Tokens **are meant to be tamper-proof**. Every page is authenticated and authorized again, so a token grants no access, but a changed position would silently skip invoices while the last page still reports `isComplete=true`, giving wrong totals.

- Format (opaque to callers): base64 of `2|position|filter fingerprint|HMAC`. Only the exact issued text is accepted.
- Rejected with `INVALID_PARAMETER`: a wrong or missing signature, another key, other filters, or the earlier unsigned format.
- Key: `Paging__SigningKey`, at least 32 random bytes, shared by all instances, from Key Vault. The app does not start without it.
- Rotation: move the old value to `Paging__PreviousSigningKey` (read only), set the new key, and remove the old one once open conversations have finished.
- Not covered: tokens have no expiry and are not bound to a user. The direct connector has no token; its `afterRecId` is unsigned.

#### Values longer than D365 fields

X++ cuts a string short when it is assigned to a typed field. The contract allows 40-character vendor accounts and 5-character company IDs, both longer than the standard fields. `FCC_FinanceAgentGuard` detects this: an over-long vendor account returns no rows, and an over-long company is denied. Without the check, another vendor's or company's data could be returned.

#### Vendor ranking cost

D365 still aggregates every matching open line, because ranking needs all vendor totals. X++ keeps only `top` vendors in memory, reads names only for those, and returns only those.

### 3.3 Identity

- Delegated on-behalf-of access only. There is no app-only fallback.
- The API app authenticates with a user-assigned managed identity as a federated credential, or a client secret held in Key Vault.
- The Functions HTTP authorization level is anonymous; the Entra ID token check replaces function keys.

### 3.4 Errors

Use the error contract in [agents/finance-agent-tool-contracts.md](agents/finance-agent-tool-contracts.md#error-contract):

| Condition | Code | HTTP | Retryable |
|---|---|---|---|
| No or invalid token | `AUTHENTICATION_REQUIRED` | 401 | No |
| Company or data not permitted | `AUTHORIZATION_DENIED` | 403 | No |
| Schema or range violation | `INVALID_PARAMETER` | 400 | No |
| Company not supplied or resolvable | `COMPANY_CONTEXT_REQUIRED` | 400 | No |
| Request would exceed limits (no current tool returns this) | `RESULT_LIMIT_EXCEEDED` | 400 | No |
| D365 business validation error | `D365_VALIDATION_FAILED` | 422 | No |
| D365 unavailable / throttled, or the token service failing | `UPSTREAM_UNAVAILABLE` | 503 | Yes |
| D365 call exceeded timeout | `TIMEOUT` | 504 | Yes |
| More pages exist | none | 200 + `isComplete=false` | n/a |

A missing delegated scope returns 403. D365 HTTP 500 and unusable D365 responses map to `D365_VALIDATION_FAILED`. Retryable failures get one retry after one second; `Retry-After` is not read. `INCOMPLETE_DATA` is not emitted.

### 3.5 Non-functional targets (**Author review**)

| Attribute | Proposed target |
|---|---|
| Response time | p95 < 10 s for one page of 100 records |
| D365 call timeout | 30 s per attempt (implemented), one retry for retryable errors |
| Availability | Matches the D365 non-production SLA during the pilot |
| Throughput | Pilot group of ≤ 10 users |

### 3.6 Direct connector variant (test only)

`finance-agent/connector/finance-agent-d365-direct.swagger.json` calls the D365 service without the API. X++ then provides validation, authorization, ranking (`top`), and the `dataAreaId`, `retrievedAtUtc`, and `isComplete` fields. There is no correlation ID or API audit entry, errors arrive as `errorCode` with HTTP 200, and paging uses `nextRecId`. See [the direct setup](agents/finance-agent-direct-setup.md).

### 3.7 Finance Assistant inside D365

A browser path beside the connector paths: the D365 home page adds the `FCC_FinanceAssistantControl` control, and the browser talks to the published agent as the signed-in user. It calls no new D365 operation; the agent still uses the same service through its tools. Design, flow, and limits: [the Finance Assistant](agents/finance-assistant.md).

## 4. X++ project design

- The model `FCC_KFASCustomization` is in the USR layer. It uses extensions only, never overlayering.
- Release 1 uses a read-only custom service (objects in [data-model.md](data-model.md#1-custom-objects)). It contains no insert, update, or delete.
- Known limit: the role check does not follow parent roles that include `FCC_FinanceAgentReader`.
- **Author review:** verify in DEV how organization-hierarchy role restrictions appear to the check, and how the platform's service-operation permission check behaves when the user's default company is outside the role's companies.
- No rate limiting is implemented in the API. **Author review:** decide whether API Management or a platform limit is needed.
- Before the first release build, set `RunAppCheckerRules=True` in `testapp.rnrproj`, as the quality gates in [instructions.md](instructions.md) require.

## 5. Observability

- The API sends the correlation ID to D365 in the `x-ms-client-request-id` header and returns it to the connector. The X++ service does not log it.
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
| 2026-11-26 | Documented the implemented X++ service, API, connector, authorization, and error behavior. |
| 2026-11-26 | Moved the API to .NET 10. |
| 2026-11-26 | Added the direct connector variant. |
| 2026-11-29 | Updated component status after development testing. |
| 2026-11-29 | Documented signed continuation tokens and bounded vendor ranking. |
| 2026-11-26 | Documented strict reply validation and over-long value handling. |
| 2026-11-26 | Added the aging operation and stricter input and reply checks. |
| 2026-11-30 | Added the Finance Assistant inside D365. |
