# Finance Intelligence: solution architecture

> Status: **First build in progress**, 2026-12-09. The payables query layer is deployed to DEV and its X++ tests pass; it has not been called over HTTP or offered to the agent. Everything else beyond the "Exists today" column is proposed. Items marked **Decision** wait for an owner.
> Governing document: [the charter](charter.md). Current coverage: [the capability map](capability-map.md).

**Contents:** [Constraints](#1-constraints-that-shape-the-design) · [Architecture](#2-target-architecture) · [Design decisions](#3-design-decisions) · [Contracts](#4-contracts) · [Security](#5-security) · [Folder structure](#6-folder-and-naming-structure) · [Plan](#7-delivery-plan) · [Open decisions](#8-open-decisions)

## 1. Constraints that shape the design

| Constraint | Effect on the charter | Source |
|---|---|---|
| No Azure subscription | Azure AI, Azure Functions, Application Insights, and Key Vault are not available. The .NET API stays undeployed | Author |
| The development environment is a cloud-hosted environment | The Dynamics 365 ERP MCP server is not supported there; it needs Tier 2 or above, or a unified developer environment | [Microsoft](https://learn.microsoft.com/dynamics365/fin-ops-core/dev-itpro/copilot/copilot-mcp#prerequisites) |
| Extensible data security does not support financial dimensions | Dimension-level security has to be designed and enforced separately | [Microsoft](https://learn.microsoft.com/dynamics365/fin-ops-core/dev-itpro/sysadmin/extensible-data-security-policies#important-considerations) |
| The agent runs on a usage-billed Copilot Studio harness | Cost is tracked as Copilot Credits. Per-request token counts are not something this solution can currently read (**Author review**) | Current setup |
| Read-only boundary; no arbitrary query execution | The query engine accepts only catalogued datasets, fields, and operations | Standing project rule |
| No approved finance definitions or policies are recorded | Metrics beyond the current vendor invoice figures, and policy-based recommendations, cannot be built yet | [Open decisions](../finance-agent/capabilities.md) |

## 2. Target architecture

```mermaid
flowchart TB
    subgraph Experience
        D365UI[Finance Assistant in D365] --> Agent
        Teams[Teams / Microsoft 365] --> Agent[Copilot Studio agent]
    end
    Knowledge[(Governed policy library)] --> Agent
    Agent -->|few versioned tools| Gateway
    subgraph D365[D365 Finance, as the signed-in user]
        Gateway[Finance Intelligence service] --> Security[Security enforcement]
        Security --> Orchestrator[Analysis orchestrator]
        Orchestrator --> Quality[Data quality checks]
        Orchestrator --> Engines[Analytics, change, root cause, risk]
        Engines --> Query[Financial query engine]
        Query --> Semantic[Semantic model: approved metrics]
        Query --> Data[(Finance tables)]
        Gateway --> Audit[(Request and evidence log)]
    end
```

**Division of work**

| Layer | Does | Does not |
|---|---|---|
| Copilot Studio agent | Understands the question, keeps context, asks for missing values, picks a tool, words the answer, cites policy | Calculate figures, decide access, invent causes, confidence, or policy |
| D365 engines (X++) | Check access, read data, calculate, compare, rank drivers, check quality, score confidence, return evidence | Free-text reasoning; any change to business data |
| Policy library | Hold approved, versioned procedures | Hold calculations or permissions |

## 3. Design decisions

| ID | Decision (proposed) | Reason | Alternative and why not now |
|---|---|---|---|
| AD-01 | Deterministic engines run **in X++ inside D365** | Runs under the caller, no data copy, no new hosting, meets "cache and calculate before AI" | External service: needs Azure and its own security model |
| AD-02 | One **catalogued** query engine: dataset, metrics, filters, grouping, sort, top N are chosen from a published catalog | Reuse without endpoint-per-question and without arbitrary queries | Free-form query: unsafe. One API per question: forbidden by the charter |
| AD-03 | Metrics are **versioned definitions** with status Draft or Approved. Every response returns metric IDs, versions, and status. Draft figures are for development only | Single source of truth; auditable | Definitions in prompts: not auditable |
| AD-04 | **Confidence is calculated by rules** (completeness, data quality results, history length, evidence coverage), with the reasons returned | A model's own confidence statement is not evidence | Model-scored confidence |
| AD-05 | Root causes are **drivers calculated from data** (contribution to a change). The agent may word them, not add them | Explainability | Model-generated causes |
| AD-06 | Security is built **with** the query engine, not added later | A query engine without it would expose data. This moves charter step 10 ahead of step 3 | Charter order |
| AD-07 | Deliver **one domain end to end** (accounts payable) before widening | Proves the layers on data that already has a service and tests | Build each layer for all domains first: long before anything is verifiable |
| AD-08 | Custom service now; **MCP-shaped tool contracts** (name, JSON Schema, read-only flag) | Supported in this environment; portable later | ERP MCP server: unsupported here, and it also offers write tools |
| AD-09 | Policies live in a **versioned SharePoint library** used as agent knowledge | Version control, access control, search without building it | Policy text in instructions: forbidden by the charter |
| AD-10 | The platform **recommends only**. No write tools exist; approval workflows are designed only when an action is approved for building | Smallest safe surface | Prepared actions with approval |

## 4. Contracts

Two service operations replace growth by endpoint. The three existing operations stay until the new ones reproduce their results.

`runFinancialQuery` is built for payables, receivables, and purchase invoice review: see [built so far](#built-so-far). `runFinancialAnalysis` is not.

| Operation | Input | Output |
|---|---|---|
| `runFinancialQuery` | Dataset ID, company, period or as-of date, currency, metric IDs, catalogued filters and grouping, sort, top (1–100) | Rows, metadata, security context, completeness, data quality findings |
| `runFinancialAnalysis` | Analysis type (aging, variance, trend, change, drivers, risk), comparison basis, plus the query input | The standard response below |

**Standard response:** `executiveSummaryFacts`, `keyMetrics` (value, ID, version, calculation), `significantChanges`, `rootCauses` (driver, impact, evidence, confidence), `risks`, `recommendations` (action, horizon, priority, owner role, urgency, expected impact, evidence, policy reference), `confidence` (level and reasons), `evidence` (record keys, filters, retrieval time, correlation ID).

A section that has no approved rule or data returns empty **with the reason**, never a guess.

### Built so far

| Object | Role |
|---|---|
| `finance-agent/semantic-model/*.json` | Dataset and metric definitions (payables, receivables, purchase review), all **Draft** |
| `scripts/build-semantic-catalog.py` | Generates `FCC_FinSemanticCatalog`; `--check` detects drift |
| `FCC_FinIntelligenceService.runFinancialQuery` | Entry point: validate, authorize, run, log |
| `FCC_FinQueryValidator`, `FCC_FinSecurityGate`, `FCC_FinQueryEngine` | Rules, company access, shared query logic |
| `FCC_FinPayablesQueryEngine`, `FCC_FinReceivablesQueryEngine` | Table reads per domain (deployed to DEV 2026-12-01) |
| `FCC_FinQueryRequest` / `Response`, `FCC_FinQueryRow`, `FCC_FinMetric` | Contracts |
| `FCC_AgentAuditLog` (shared) | Request log; `FCC_FinAuditLog` holds earlier rows only |
| `FCC_FinPayablesInquire` | Privilege, in the existing duty |
| `FCC_FinQueryEngineTest` | 11 payables tests, passed in DEV after the restructuring (2026-12-01) |
| `FCC_FinReceivablesInquire`, `…InquireDuty`, `FCC_FinReceivablesReader` | Receivables access (deployed to DEV 2026-12-01) |
| `FCC_FinReceivablesQueryTest` | 9 tests passed in DEV (2026-12-02), including 2 for disputes |
| `FCC_FinVendorLedgerEngine`, `FCC_FinSalesEngine`, `FCC_FinSalesInquire`, `…InquireDuty`, `FCC_FinSalesReader`, `FCC_FinLedgerSalesTest` | Vendor balances, vendors in several companies, settled invoices, and sales orders; deployed to DEV 2026-12-09, tests passed ([design](../technical-design.md#4-catalogued-query)) |
| `FCC_FinApReviewEngine`, `FCC_FinApReviewRules` | Purchase review datasets and flag rules; the engine does not use the open-item base class ([design](../technical-design.md#4-catalogued-query)). Deployed to DEV 2026-12-03 |
| `FCC_FinApReviewInquire`, `…InquireDuty`, `FCC_FinApReviewReader`, `FCC_FinApReviewTest` | Purchase review access and 18 tests (deployed and passed 2026-12-03) |
| `finance-agent/contracts/run-financial-query.schema.json` | Tool contract |

| Grouping | Reproduces | `top` means |
|---|---|---|
| `InvoiceLine` | Overdue invoices (with `overdueOnly`), or all open lines; customer lines also carry `disputeStatus` and accept `disputeScope` | Page size; continue with `nextRecId` |
| `Vendor` | Vendor balances, or overdue by vendor | Number of vendors |
| `AgingBucket` | Aging | Not allowed; give `bucketDays` |

Differences from the existing operations: totals cover **every matching line**, not only the rows returned; `matchedRowCount` shows what the limit left out; a minimum amount is optional; aging can be limited to one vendor. For invoice lines, totals and the page are two reads, so data posted between them can differ.

Query results and denials are logged; if the log cannot be written, no data is returned.

## 5. Security

| Control | Design | Exists today |
|---|---|---|
| Caller context | Delegated sign-in; no app-only access | Yes |
| Company security | Role assignment checked per company on every call | Yes, for one role |
| Role security per domain | One privilege per domain (payables, receivables, purchase review, ledger, treasury, budget); a role grants only its domains | Payables and receivables deployed to DEV; purchase review deployed to DEV; other domains none |
| Row-level security | Extensible data security policies apply to X++ queries; engines must not bypass them | Not tested |
| Financial dimension security | **Decision** OD-05. Until decided, no dimension-level results are offered to restricted users | No |
| Filter before AI | Only rows that passed D365 checks leave D365 | Yes |
| Audit | Log caller, operation, dataset, grouping, company, metric versions, row count, outcome, correlation ID; no financial values | Deployed to DEV for `runFinancialQuery` and the three existing operations |
| Agent access | Organization-wide end user access, so D365 enforcement is the data boundary; tools must keep end-user credentials | Chosen by the author |
| Writes | None | Yes |

## 6. Folder and naming structure

Folders are created when their first file exists.

```text
finance-agent/
├── semantic-model/        Metric and dataset definitions (JSON), versioned
├── contracts/             Tool and response schemas
├── evaluation/            Question sets and expected facts
├── api/                   Existing .NET API (not deployed)
├── connector/             Existing connector definitions
├── assets/                Assistant artwork
└── assistant-tests/       Assistant browser tests
.github/docs/finance-intelligence/
├── charter.md  architecture.md  capability-map.md
└── (later) semantic-model.md, security-design.md, prompt-catalog.md, telemetry.md, test-strategy.md
```

| X++ prefix (model `FCC_KFASCustomization`) | Layer |
|---|---|
| `FCC_FinSemantic*` | Metric and dataset catalog |
| `FCC_FinQuery*` | Query engine |
| `FCC_FinSecurity*` | Enforcement and audit |
| `FCC_FinQuality*` | Data quality checks |
| `FCC_FinAnalysis*` | Analytics, change, root cause, risk engines |
| `FCC_FinanceAgent*`, `FCC_FinanceAssistant*` | Existing service and D365 assistant |

**Decision** OD-07: keep these in the current model or create a separate one.

## 7. Delivery plan

Each phase ends only when its exit criteria are met. On 2026-12-01 the author accepted the [order from the Finance Agent review](../finance-agent/review-feedback.md#4-accepted-order-and-progress): after the foundation work, receivables comes first (taken out of phase 7), then financial close status, then general ledger, then analysis. The phase contents below still apply within that order.

| Phase | Contents | Needs | Exit criteria |
|---|---|---|---|
| 0 | This architecture and capability map | Review | Decisions OD-01 to OD-04 answered |
| 1 | Payables semantic model: open balance, overdue amount, aging | OD-02, OD-04 | Definitions approved and versioned |
| 2 | Security enforcement, audit log, query engine for payables datasets | Phase 1 | Reproduces the three current operations; denial tests per role, company, and policy; every call logged |
| 3 | Analytics and change analysis; data quality checks | Phase 2; history source | Figures reconcile to D365 inquiries; quality findings shown before conclusions |
| 4 | Drivers, confidence rules, standard response, tool contracts, agent design | Phase 3; thresholds | Every statement traces to evidence; evaluation set passes |
| 5 | Knowledge library and recommendation engine; risk rules | Approved policies and risk definitions | Each recommendation cites a rule or policy |
| 6 | Telemetry, credit cost tracking, performance measurement | Phase 2 onwards | Targets measured, not assumed |
| 7 | Receivables (brought forward), ledger, budgeting, treasury | Definitions per domain | Same criteria per domain |
| 8 | Executive briefings, proactive monitoring | Scheduling identity and alert owners | Alerts reconcile and are tested |
| 9 | MCP and other agents | Supported environment | Contract compatibility tests |

Performance targets in the charter (5, 15, and 20 seconds) are **unmeasured**; agent response time is partly outside this solution.

## 8. Open decisions

| ID | Question | Proposed answer | Owner |
|---|---|---|---|
| OD-01 | Engines in X++ without Azure (AD-01) | **Decided 2026-11-30: yes** | Author |
| OD-02 | First domain | **Decided 2026-11-30: accounts payable** | Author |
| OD-03 | Who approves metric definitions and policies | **No one at present** (2026-11-30, confirmed 2026-12-01). All definitions stay Draft, and agent answers say so | Author |
| OD-04 | Definitions for the first metrics: sign, currency, as-of treatment, default aging limits; days payable outstanding | **No answer.** Current behavior kept as Draft: positive amounts, transaction currency, open now, no default limits; days payable outstanding not built | Finance owner |
| OD-05 | Do any users have financial dimension restrictions? | **No answer.** No dimension filtering or grouping is offered. Totals include all dimensions, so confirm before production | Security owner |
| OD-06 | Where approved policies are kept | One SharePoint library | Finance owner |
| OD-07 | Separate X++ model for the platform | Separate model once it has its own release cycle | Architect |
| OD-08 | Copilot Credit budget and limit | Set before wider use | Platform administrator |
| OD-09 | Order of work after the review | **Decided 2026-12-01:** foundation, receivables, close status, ledger, analysis, then risk and forecasting | Author |
