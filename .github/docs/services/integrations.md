# Integration Services

## Principles

Use standard D365 Data Entities, OData, business events, Dual-write, and DMF before custom APIs. Use Azure Integration Services for orchestration, transformation, routing, retries, monitoring, and dead-letter handling. D365 is the system of record for ERP transactions. Integrations never write directly to the database.

## Patterns

| Need | Preferred pattern | Avoid |
|---|---|---|
| Interactive read/write | OData on a Data Entity, or a custom service | Unbounded `$filter` from callers; reads across companies without `dataAreaId` |
| Bulk or scheduled movement | DMF package, Recurring Integrations, or the Package REST API | OData for more than a few thousand records |
| Dataverse synchronization | Dual-write where supported | Custom bidirectional sync jobs |
| Event notification | Business events → Service Bus / Event Grid | Polling tables on a timer |
| Complex orchestration | Logic Apps, Functions, API Management, Service Bus | Orchestration logic inside X++ |
| AI agent access | Typed read-only tools behind a custom connector (see the Finance Agent below) | Giving the model raw OData, entity names, or SQL |

## Interface catalog

Every interface needs an entry here before it goes to UAT.

| ID | Interface | Direction | Pattern | Frequency | Auth | Owner | Status |
|---|---|---|---|---|---|---|---|
| INT-001 | Finance Agent: overdue vendor invoices (API) | D365 → Agent | Custom connector → Azure Function → custom service | On demand | Entra ID OAuth 2.0, delegated | **Author review** | Built, not deployed |
| INT-002 | Finance Agent: vendor balance summary (API) | D365 → Agent | Custom connector → Azure Function → custom service | On demand | Entra ID OAuth 2.0, delegated | **Author review** | Built, not deployed |
| INT-003 | Finance Agent: all three inquiries (direct) | D365 → Agent | Custom connector → custom service | On demand, test users | Entra ID OAuth 2.0, delegated | **Author review** | **In use in DEV**; aging confirmed live by the author (2026-11-30), results not captured |
| INT-004 | Finance Agent: open vendor invoice aging (API) | D365 → Agent | Custom connector → Azure Function → custom service | On demand | Entra ID OAuth 2.0, delegated | **Author review** | Built, not deployed |
| INT-005 | Finance Assistant: chat from D365 | D365 browser ↔ Agent | Microsoft 365 Agents SDK client → published Copilot Studio agent | On demand | Entra ID OAuth 2.0, delegated (`CopilotStudio.Copilots.Invoke`) | **Author review** | Deployed to DEV; live test in progress |
| INT-006 | Finance Assistant: voice dictation | D365 browser → browser vendor speech service | Browser speech recognition | On demand, when allowed | Managed by the browser | **Author review** | Deployed to DEV; off until allowed |
| INT-007 | Finance Intelligence: catalogued payables query | D365 → Agent | Custom service (not yet in a connector) | On demand | Entra ID OAuth 2.0, delegated | **Author review** | Payables and receivables deployed to DEV; not yet called over HTTP |
| INT-008 | HR Agent: data, files, documents, and requests ([contract](../hr-agent/tool-contracts.md)) | D365 ↔ Agent | Custom connector → custom services | On demand | Entra ID OAuth 2.0, delegated | **Author review** | Source built; not deployed. File download in chat needs a flow |
| INT-009 | HR Assistant: chat from D365 | D365 browser ↔ Agent | Shared assistant control, as INT-005 | On demand | Entra ID OAuth 2.0, delegated (`CopilotStudio.Copilots.Invoke`) | **Author review** | Source built; not deployed |

No other interfaces have been confirmed. The candidate external systems listed in [architecture.md](../architecture.md#external-systems) need discovery.

## Interface specification template

Each interface entry must state:

| Attribute | Description |
|---|---|
| Contract | Schema or entity, with a version (for example `finance-agent/tool-contracts.json`) |
| Authentication | Identity type (delegated / managed identity / app), scope, and where the secret is stored |
| Frequency & volume | Calls per day, peak, and record counts |
| SLA | Latency and availability targets |
| Idempotency key | The field or fields that make a retry safe |
| Retry policy | Retryable errors, number of attempts, backoff, and dead-letter destination |
| Reconciliation | How source and target counts and totals are compared, and how often |
| Monitoring & alerts | Metrics, thresholds, and the alert recipient |
| Data classification | Highest classification carried, and masking outside production |
| Failure handling | What the user or operator sees, and how to replay |

## Finance Agent integration rules

- Expose only the three read-only operations defined in the connector definitions.
- Both paths call fixed custom service operations. Callers never supply filters, entities, or fields.
- Always filter by a single explicit `dataAreaId`. Page with a maximum of 100 records.
- API path: log the `correlationId`; the API forwards it to D365 as `x-ms-client-request-id`.
- API path: throttling (HTTP 429) and 502/503 get one retry after one second, then `UPSTREAM_UNAVAILABLE`. `Retry-After` is not yet honored.
- See [technical design](../technical-design.md#2-current-design-direct-connector) for both paths.

## General rules

Use managed identity and Key Vault where supported. Never silently discard failed messages. Version contracts, and keep the previous version running until every consumer has migrated. Test each interface for duplicates, out-of-order delivery, partial failure, and replay.
