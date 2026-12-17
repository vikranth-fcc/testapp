# Integration Services

> Status: **Draft**, 2026-12-16.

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
| INT-007 | Finance Intelligence: catalogued query (sales analysis, built 2026-12-16; payables, receivables, purchase invoice review, payment journal review; vendor ledger and sales orders, deployed to DEV 2026-12-09; customer invoice list, deployed to DEV 2026-12-10; finance reports for vendor, customer, and bank data, deployed to DEV 2026-12-10; amount limits, period comparisons, ageing, and all bank transactions, deployed to DEV 2026-12-10) | D365 → Agent | Custom service, reached through the direct connector pass-through | On demand | Entra ID OAuth 2.0, delegated | **Author review** | Deployed to DEV; not yet called over HTTP. The tenant connector needs a re-import |
| INT-008 | HR Agent: data, files, and documents; read-only, no request actions since 2026-12-09 ([contract](../hr-agent/tool-contracts.md)) | D365 ↔ Agent | Custom connector → custom services | On demand | Entra ID OAuth 2.0, delegated | **Author review** | Deployed to DEV (20 actions after the 2026-12-09 connector change, which is not yet re-imported; the X++ side is deployed to DEV). File download in chat needs a flow |
| INT-009 | HR Assistant: chat from D365 | D365 browser ↔ Agent | Shared assistant control, as INT-005 | On demand | Entra ID OAuth 2.0, delegated (`CopilotStudio.Copilots.Invoke`) | **Author review** | Source built; not deployed |

No other interfaces have been confirmed. The candidate external systems listed in [architecture.md](../architecture.md#external-systems) need discovery.

General ledger datasets (`GL.Expenses`, `GL.Transactions`) travel over the same `runFinancialQuery` interface; **deployed to DEV 2026-12-11; 172 of 172 model X++ tests passed**; the author confirmed the connector re-import on 2026-12-11. The `PaidFromAccount` grouping and the `minimumAgeDays` value (bank datasets) are deployed to DEV (2026-12-11) and need another re-import. The request value `outputFormat` and the response values `fileName`, `fileMimeType`, `fileContent` (report files, FIN-38, deployed to DEV 2026-12-14) are used only by the flow `Save finance report` ([setup](../finance-agent/direct-setup.md#13-report-files-fin-38-to-fin-40)); the connector needs a re-import. The request value `excludeYearEndEntries` (FIN-33, deployed to DEV 2026-12-14) needs a connector re-import.

## Illustrative integration approaches from the consultant workbook

**Illustrative and desired; nothing here is built or confirmed.** These are the consultant's suggestions (workbook sheet 4, column "D365 integration approach (illustrative)"), kept here so the interface designer sees them. None is an interface yet, so none has an INT entry above; each needs one, with the [specification template](#interface-specification-template), before UAT. Full scenario rows: [consultant workbook](../finance-agent/consultant-workbook.md#5-sheet-4-ai-scenarios). IDs carry the `WB-` prefix.

| Scenario | Approach suggested by the workbook | Reads / writes | Fit with the [principles](#principles) |
|---|---|---|---|
| WB-AP-01 | Document intake + approved invoice automation/API or staging integration; do not write directly to production tables | Reads documents; writes a draft or staging record | Needs a write design. The reader sits outside D365 as a working default ([P-3](../finance-agent/priority-agents.md#5-decisions)) |
| WB-AP-02 | Read D365 data via supported entities/APIs; create draft through supported business process integration | Reads; writes a draft | Read part exists in DEV as typed read-only datasets; the draft needs a write design |
| WB-AP-03 | Query vendor invoice history and staging records; integrate duplicate alert into invoice work queue | Reads; writes an alert | Read part exists in DEV; the work-queue alert needs a write design |
| WB-PAY-01 | Read open vendor transactions and proposal output; payment remains in D365 workflow and bank approval chain | Reads only | Fits; a [first version](../finance-agent/priority-agents.md#9-build-step-d-payment-journal-review-deployed-to-dev) reads unposted payment journals (deployed to DEV) ([gap](../finance-agent/priority-agents.md#2-gap-analysis)) |
| WB-AR-01 | Read customer transactions and collection data; create activity/draft via supported integration | Reads; writes an activity or draft | Read part exists (receivables dataset); the activity needs a write design |
| WB-AR-02 | Bank import and customer payment journal integration; AI produces match suggestions | Reads bank and remittance data; suggestions only | Fits if the agent only suggests; the journal stays with the accountant |
| WB-BANK-01 | Use advanced bank reconciliation data/results or supported entities; do not bypass reconciliation process | Reads only | Fits; depends on which reconciliation feature is on ([P-6](../finance-agent/priority-agents.md#5-decisions)) |
| WB-GL-01 | Journal staging / supported data entities / workflow integration; preserve D365 validation and workflow | Reads journals; may write to staging | Review fits as read-only; staging needs a write design |
| WB-CLOSE-01 | Financial period close workspace data or controlled task register; Teams/email notifications | Reads; sends notifications | Reading fits (a close status operation exists); notifications are outbound and need approval, event pattern preferred over polling |
| WB-BUD-01 | Read budget control and ledger reporting data; create alerts/report only | Reads; alerts and report | Reading fits; alerts are outbound; business events could trigger them |
| WB-FA-01 | Read asset data and ledger postings; provide review queue | Reads only | Fits; the review queue lives outside D365 or needs a write design |
| WB-INV-01 | Read close and settlement results; link to standard inventory close process | Reads only | Fits |

The workbook states the same limits in several cells: do not write directly to production tables, do not bypass the reconciliation process, preserve D365 validation and workflow, and keep payment inside the D365 workflow and bank approval chain. They agree with the principle that integrations never write to the database directly. **Author review:** which interface pattern (custom connector, data entity, business event, staging) is chosen per scenario; none has been decided.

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
