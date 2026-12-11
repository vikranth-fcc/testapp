# Finance Intelligence: capability map

> Status: **Draft**, 2026-12-10. Compares [the charter](charter.md) with what exists. "Partial" means usable for a narrow case only. Phases are in [the delivery plan](architecture.md#7-delivery-plan), which records that receivables comes before the rest of phase 7.

| Charter capability | State | What exists | Gap | Phase | Blocked by |
|---|---|---|---|---|---|
| Copilot Studio agent, intent, orchestration | Partial | Agent with three payables tools | Wider intents; evaluation of follow-up questions | 4 | None |
| Context and reference resolution | Partial | Within one conversation, by the agent platform; not systematically tested | Test set for follow-ups; memory policy | 4 | Memory is a preview feature |
| Experience in D365 | Partial | Finance Assistant deployed to DEV | Live verification items | Now | [Open tests](../finance-agent/assistant.md#live-tests-still-to-do) |
| Orchestration layer | None | Fixed operations | Analysis orchestrator | 4 | Phase 3 |
| Universal query engine | Partial | Payables and receivables queries deployed to DEV | Other domains; live reconciliation; agent tool | 2 | None |
| Semantic model | Partial | Two datasets and six **Draft** metrics (both in DEV) | Approval; more metrics | 1 | No approver (OD-03) |
| Revenue, margins, EBITDA, cash, DSO, DPO, ratios, budget variance | None | Nothing | Definitions, account mapping, sources | 7 | Finance definitions |
| Knowledge layer | None | Nothing | Library, ownership, versions | 5 | Approved policies, OD-06 |
| Analytics: aging | Partial | Open vendor invoice aging | Other subjects | 3 | None for payables |
| Analytics: variance, trend, KPI, comparison | Expense by account, department, and month (deployed to DEV 2026-12-11) | `GL.Expenses`; no KPI | Engine and posted history | 3, 7 | [Ledger working defaults](../finance-agent/capabilities.md#3-general-ledger-expenses-working-defaults) |
| Change analysis | None | Only current open items are read | History or daily snapshots | 3 | History source |
| Root cause analysis | None | Nothing | Driver calculation | 4 | Phase 3 |
| Recommendations | None | Agent separates suggestions from facts | Rules, owners, policy grounding | 5 | Policies |
| Risk analysis | None | Nothing | Risk definitions and thresholds | 5 | [Pattern decisions](../finance-agent/capabilities.md#4-unusual-transaction-patterns-decisions-needed) |
| Executive summaries | None | Short answers only | Briefing templates and metrics | 8 | Phases 3 to 5 |
| Role and company security | Partial | One role, checked per company | Per-domain privileges | 2 | None |
| Dimension and row-level security | None | Not designed or tested | Rule and tests | 2 | OD-05 |
| Approval checkpoints | Not needed yet | No write tools exist | Design when an action is approved | None | An approved action |
| Data quality engine | None | Reply validation in the API only | Checks and thresholds | 3 | Materiality thresholds |
| Explainability and evidence | Partial | Source, company, filters, completeness; aging basis | Evidence trail and metric versions | 2 to 4 | Phase 1 |
| Confidence framework | None | Completeness flag only | Rules | 4 | Rule approval |
| Standard response model | None | Per-operation shapes | One contract | 4 | Phase 3 |
| Cost optimization and tracking | Partial | Figures calculated in D365 | Credit reporting and limits; cache | 6 | OD-08 |
| Prompt governance | Partial | Instructions version-controlled in Git | Catalog, approval, rollback record, metrics | 4 | OD-03 |
| Observability | Partial | Request log for the query and the three operations (DEV) | Log viewing and retention, dashboards, feedback | 2, 6 | None |
| Proactive monitoring | None | Nothing | Batch jobs, alerting, recipients | 8 | Scheduling identity, owners |
| Multi-agent and MCP | None | JSON Schema tool contracts | Shared contracts, supported environment | 9 | Environment |
| Performance, reliability, audit targets | Unknown | Not measured | Load and timing tests | 6 | Test environment |

## Deliverables

| # | Charter deliverable | State |
|---|---|---|
| 1 | Solution architecture | Proposed: [architecture.md](architecture.md) |
| 2 | Capability map | This page |
| 3 | Domain model | Not started (phase 1) |
| 4 | Semantic model | Draft payables and receivables definitions |
| 5 | API contracts | `runFinancialQuery` schema; analysis operation outlined |
| 6 | MCP tool definitions | Not started |
| 7 | Copilot Studio design | Existing agent documented |
| 8 | Security design | Payables query built; full design pending |
| 9 | Prompt catalog | Not started |
| 10 | Telemetry design | Not started |
| 11 | Test strategy | Not started |
| 12 | Deployment architecture | Development steps only |
