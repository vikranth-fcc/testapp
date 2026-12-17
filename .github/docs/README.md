# testapp — Project Documentation

This is the entry point for the repository's documentation. It explains what the repository contains, how it is laid out, and where to find each topic.

## What this repository is

`testapp` is a Microsoft Dynamics 365 Finance & Operations (D365 F&O) workspace.

| Part | What it is | State |
|---|---|---|
| Finance Agent | Read-only Copilot Studio agent for vendor invoice questions, calling a D365 custom service | Running in development through the direct connector |
| Finance Assistant | The same agent inside the D365 screen | Deployed to development; live test in progress |
| Finance Intelligence | Wider program; first catalogued payables query | Deployed to development; not offered to the agent |
| HR Agent | Second agent, same flow: HR data, reports, documents, requests | Backend source compiled; not deployed |
| Azure API | .NET API for the production option | Built and unit tested; not deployed |
| Earlier customizations | Vendor request, RFQ, and lookup objects in the same model | Not documented; [security findings](services/security.md#findings-in-earlier-model-objects) |

The X++ project `testapp/testapp.rnrproj` targets the model **`FCC_KFASCustomization`** (USR layer, .NET Framework 4.6, Dynamics build tasks 17.0) and references the objects of the Finance Agent, Finance Assistant, Finance Intelligence, and HR Agent. The source of the whole model is under `metadata/` (see [data model](data-model.md#1-custom-objects)).

## Repository layout

```text
testapp/
├── testapp.sln                     Visual Studio solution (VS 17.14)
├── testapp/
│   └── testapp.rnrproj             D365 F&O project → model FCC_KFASCustomization
├── finance-agent/
│   ├── tool-contracts.json         JSON Schema of the three tools (API path)
│   ├── connector/                  Two connector definitions: D365 direct and API
│   ├── api/                        .NET 10: core library, Azure Functions app, tests
│   ├── contracts/                  Schema of the catalogued query
│   ├── semantic-model/             Draft payables, receivables, and review metric definitions
│   ├── assets/                     Source artwork of the Finance Assistant and the Finance agent app icons; `logo/fcc-logo.png`, the company logo for reports and printouts
│   ├── assistant-text/             Draft window translations (Arabic, Hindi, Telugu, Malayalam, English)
│   └── assistant-tests/            Browser tests of the Finance Assistant (simulated, and live per test account)
├── hr-agent/
│   ├── assets/                     Source artwork of the HR Assistant and the HR agent app icons
│   └── connector/                  HR Agent direct connector definition
├── metadata/                       X++ source of the FCC_KFASCustomization model
├── scripts/
│   ├── sync-model.ps1              Copies model source between the package store and Git
│   ├── build-assistant-images.ps1  Makes the assistant images used by D365
│   ├── build-agent-icons.ps1       Makes the Finance and HR agent app icons
│   ├── build-assistant-text.py     Checks the draft window translations and writes them into the assistant script
│   └── build-semantic-catalog.py   Generates the semantic catalog class
├── CONTRIBUTING.md                 Contribution standards summary
└── .github/docs/                   All documentation (this folder)
    ├── README.md                   This index
    ├── (core documents)            Architecture, specification, design, data model, configuration,
    │                               deployment, troubleshooting, release notes, handoff, backlog
    ├── finance-agent/              Finance Agent and Finance Assistant: design, setup, testing, release,
    │                               consultant priorities and workbook
    ├── finance-intelligence/       Charter, architecture, and capability map of the wider program
    ├── hr-agent/                   HR Agent: requirements, design, contracts, instructions
    ├── modules/                    Finance, Procurement, Inventory, Sales, Production, HR
    ├── services/                   Agent operations, batch, data management, integration, security, third-party notices
    ├── standards/                  Engineering rules, documentation standard, agent roles
    └── prompts/                    Reusable prompts for design, review, testing, and investigation
```

## Building the X++ project

Prerequisites: a D365 F&O development VM, or a Unified Developer Environment, with Visual Studio 2022 and the Dynamics 365 development tools installed.

1. Open `testapp.sln` in Visual Studio.
2. Make sure the `FCC_KFASCustomization` model exists in the local package store.
3. Build the solution (Debug | Any CPU). Database sync during build is turned off (`DBSyncInBuild=False`), so run it separately when tables change.

Current project settings: cross-references are generated, App Checker rules are off, and online deployment is off. Before release, consider turning on `RunAppCheckerRules` to match the quality gates in the [engineering rules](standards/engineering.md).

## Model source control

D365 builds from the package store; Git holds a copy under `metadata/`.

```powershell
.\scripts\sync-model.ps1 Export   # after changes in Visual Studio, before committing
.\scripts\sync-model.ps1 Check    # list differences
.\scripts\sync-model.ps1 Import   # after pulling changes; add -WhatIf to preview. Never deletes
```

Import overwrites files that differ, so export and commit local work before pulling.

## Building and testing the API

Requires the .NET 10 SDK and access to nuget.org.

```powershell
cd finance-agent/api
dotnet test tests/FinanceAgent.Tests
dotnet publish src/FinanceAgent.Functions -c Release -o publish
```

To run the host locally, install Azure Functions Core Tools v4, make `local.settings.json` from `local.settings.sample.json` (ignored by Git), and run `func start` in `src/FinanceAgent.Functions`.

## Core standards (summary)

The full rules are in the [engineering rules](standards/engineering.md) and [CONTRIBUTING.md](../../CONTRIBUTING.md).

- **Extend, never overlayer.** Use extensions, Chain of Command, event handlers, and delegates.
- Use the **SysOperation Framework** for long-running and batch work, and make it restartable and idempotent.
- **No direct SQL.** Use Data Entities, OData, DMF, Dual-write, and approved Azure integration patterns.
- Keep secrets, tokens, and personal or payment data out of code, logs, and documentation. Use Key Vault or managed identity.
- Every change needs unit, integration, security, and regression tests, with the evidence attached to the PR.
- Changes are promoted DEV → UAT → PROD through the approved LCS pipeline, each with a rollback plan.

## Documentation map

### Core

| Document | Purpose |
|---|---|
| [architecture.md](architecture.md) | Solution overview, environments, integration and security architecture, extension model, risks, roadmap |
| [functional-specification.md](functional-specification.md) | Scope, personas, business rules, acceptance criteria |
| [technical-design.md](technical-design.md) | Components, sequence diagram, API processing, identity, errors, non-functional targets |
| [data-model.md](data-model.md) | Custom objects, D365 source tables, contract field mapping, data decisions |
| [configuration.md](configuration.md) | Project, D365, Azure, Power Platform, and Entra settings (names and stores only) |
| [deployment-guide.md](deployment-guide.md) | DEV → UAT → PROD steps and rollback |
| [troubleshooting.md](troubleshooting.md) | Symptoms, causes, fixes, and escalation |
| [release-notes.md](release-notes.md) | Current release state, open checklist, and template |
| [handoff.md](handoff.md) | **Taking over the work:** repository state, next steps, open requests, working rules |
| [backlog.md](backlog.md) | **Open agent work:** one list with ID, priority, status, and owner |

### Finance Agent — `finance-agent/`

| Document | Purpose |
|---|---|
| [overview.md](finance-agent/overview.md) | **Start here:** functional and technical overview, test status, limitations |
| [capabilities.md](finance-agent/capabilities.md) | Which capabilities exist, what the figures mean, open decisions |
| [demo-guide.md](finance-agent/demo-guide.md) | Presenter's guide: what the agent can do today, demo script, limits, expected questions |
| [marketing-brief.md](finance-agent/marketing-brief.md) | For digital marketing: positioning, key messages, approved and forbidden claims, FAQ, assets |
| [instructions.md](finance-agent/instructions.md) | How to set up the Copilot Studio instructions, the API path block, and trial results |
| [main.md](finance-agent/agent-texts/main.md) | Paste-ready main instructions (published) |
| [financial-close.md](finance-agent/agent-texts/financial-close.md) | Paste-ready text: Financial close |
| [purchase-review.md](finance-agent/agent-texts/purchase-review.md) | Paste-ready text: Purchase review |
| [payment-review.md](finance-agent/agent-texts/payment-review.md) | Paste-ready text: Payment review |
| [vendor-ledger.md](finance-agent/agent-texts/vendor-ledger.md) | Paste-ready text: Vendor ledger |
| [sales-orders.md](finance-agent/agent-texts/sales-orders.md) | Paste-ready text: Sales orders |
| [sales-analysis.md](finance-agent/agent-texts/sales-analysis.md) | Paste-ready text: Sales analysis |
| [exchange-rates.md](finance-agent/agent-texts/exchange-rates.md) | Paste-ready text: Exchange rates (common to every agent) |
| [vendor-reports.md](finance-agent/agent-texts/vendor-reports.md) | Paste-ready text: Vendor reports |
| [customer-reports.md](finance-agent/agent-texts/customer-reports.md) | Paste-ready text: Customer reports |
| [bank-reports.md](finance-agent/agent-texts/bank-reports.md) | Paste-ready text: Bank reports |
| [ledger-reports.md](finance-agent/agent-texts/ledger-reports.md) | Paste-ready text: Ledger reports |
| [fixed-asset-reports.md](finance-agent/agent-texts/fixed-asset-reports.md) | Paste-ready text: Fixed asset reports |
| [report-files.md](finance-agent/agent-texts/report-files.md) | Paste-ready text: Report files (PDF, XLSX, CSV, DOCX saved by a flow) |
| [built-files.md](finance-agent/agent-texts/built-files.md) | Paste-ready text: Built files (small Excel, Word, or PDF built by the agent, with the logo from its knowledge) |
| [tool-contracts.md](finance-agent/tool-contracts.md) | Readable tool contracts, error contract, orchestration rules |
| [tool-contracts.json](../../finance-agent/tool-contracts.json) | JSON Schema (draft 2020-12) for the tools |
| [environment-requirements.md](finance-agent/environment-requirements.md) | Azure, Entra ID, Power Platform, and D365 specifications; test user preparation |
| [direct-setup.md](finance-agent/direct-setup.md) | **Current setup:** connector straight to D365 |
| [api-setup.md](finance-agent/api-setup.md) | Production option: connector → Azure Function → D365 |
| [assistant.md](finance-agent/assistant.md) | The Finance Assistant inside D365: access, setup, security, tests |
| [testing-and-release.md](finance-agent/testing-and-release.md) | Tests, governance, pilot, completion criteria |
| [future-scope.md](finance-agent/future-scope.md) | Wider scenarios, rules for new tools and write operations |
| [priority-agents.md](finance-agent/priority-agents.md) | Consultant feedback of 2026-12-02: AP invoice, bank reconciliation, AR collection; gap analysis and decisions |
| [01-executive-assessment.md](finance-agent/evaluation/01-executive-assessment.md) | Evaluation: executive assessment of the Finance Agent (static audit) |
| [02-architecture-review.md](finance-agent/evaluation/02-architecture-review.md) | Evaluation: architecture review of the Finance Agent (static audit) |
| [03-functional-gap-analysis.md](finance-agent/evaluation/03-functional-gap-analysis.md) | Evaluation: functional gap analysis of the Finance Agent (static audit) |
| [04-financial-accuracy-review.md](finance-agent/evaluation/04-financial-accuracy-review.md) | Evaluation: financial accuracy review of the Finance Agent (static audit) |
| [05-security-and-ai-red-team.md](finance-agent/evaluation/05-security-and-ai-red-team.md) | Evaluation: security controls, red-team tests, and the evidence register (EV-01 to EV-26) (static audit, 2026-12-15) |
| [06-groundedness-and-hallucination.md](finance-agent/evaluation/06-groundedness-and-hallucination.md) | Evaluation: groundedness controls and hallucination risks (static audit, 2026-12-15) |
| [07-performance-and-reliability.md](finance-agent/evaluation/07-performance-and-reliability.md) | Evaluation: measurements on record, bottlenecks, failure handling (static audit, 2026-12-15) |
| [08-logging-and-observability.md](finance-agent/evaluation/08-logging-and-observability.md) | Evaluation: logging coverage and recommended telemetry (static audit, 2026-12-15) |
| [09-ai-tools-and-prompts.md](finance-agent/evaluation/09-ai-tools-and-prompts.md) | Evaluation: tool and prompt review (static audit, 2026-12-15) |
| [10-user-experience-and-business-value.md](finance-agent/evaluation/10-user-experience-and-business-value.md) | Evaluation: persona fit and business value (static audit, 2026-12-15) |
| [11-test-scenarios.md](finance-agent/evaluation/11-test-scenarios.md) | Evaluation: 148 designed test scenarios, not run (static audit, 2026-12-15) |
| [12-prioritized-improvement-roadmap.md](finance-agent/evaluation/12-prioritized-improvement-roadmap.md) | Evaluation: P0 to P3 proposals (static audit, 2026-12-15) |
| [13-evaluation-scorecard.md](finance-agent/evaluation/13-evaluation-scorecard.md) | Evaluation: weighted scorecard, coverage, release gates (static audit, 2026-12-15) |
| [14-implementation-backlog.md](finance-agent/evaluation/14-implementation-backlog.md) | Evaluation: work items proposed from the findings (static audit, 2026-12-15) |
| [tester-findings.md](finance-agent/tester-findings.md) | The 12 tester findings of 2026-12-10: vendor, bank, and customer reports; deployed to DEV, not tried with the agent |
| [consultant-workbook.md](finance-agent/consultant-workbook.md) | The workbook of 2026-12-02 stored in full (all four sheets, one hidden): priorities, opportunity register, standard D365 process, 12 AI scenarios; possibly AI-generated starting hypothesis (see its provenance note); **desired, not built** |
| [review-feedback.md](finance-agent/review-feedback.md) | Response to the 2026-12-01 review, **accepted order and progress** |
| [review-original.md](finance-agent/review-original.md) | The review as received |

### Finance Intelligence program — `finance-intelligence/`

| Document | Purpose |
|---|---|
| [charter.md](finance-intelligence/charter.md) | The program charter: intent and principles |
| [architecture.md](finance-intelligence/architecture.md) | Proposed architecture, design decisions, delivery plan, open decisions |
| [capability-map.md](finance-intelligence/capability-map.md) | What exists against the charter |

### HR Agent — `hr-agent/`

| Document | Purpose |
|---|---|
| [overview.md](hr-agent/overview.md) | **Start here:** design, status, requirement coverage, your next steps, open decisions |
| [requirements.md](hr-agent/requirements.md) | Requirements as received |
| [coverage.md](hr-agent/coverage.md) | Self-assessment of the 40 requirement areas |
| [playbooks.md](hr-agent/playbooks.md) | Prompt templates, formats, quick actions, measures |
| [agent-setup.md](hr-agent/agent-setup.md) | Connector, agent, flows, and policy library setup |
| [tool-contracts.md](hr-agent/tool-contracts.md) | Operations, errors, calculation rules |
| [instructions.md](hr-agent/instructions.md) | Copilot Studio instructions |

### Modules — `modules/`

| Document | Module |
|---|---|
| [finance.md](modules/finance.md) | GL, AP, AR, fixed assets, budgeting, cash and bank, tax, financial reporting |
| [procurement.md](modules/procurement.md) | Requisitions, sourcing, purchase orders, receipts, invoice matching |
| [inventory.md](modules/inventory.md) | Products, dimensions, on-hand, costing, warehouse operations |
| [sales.md](modules/sales.md) | Customers, pricing, sales orders, shipment, invoicing, returns |
| [production.md](modules/production.md) | BOMs, routes, resources, production orders, master planning, shop floor |
| [hr.md](modules/hr.md) | Workers, positions, leave, benefits, payroll dependencies |

### Services — `services/`

| Document | Topic |
|---|---|
| [batch-jobs.md](services/batch-jobs.md) | SysOperation design checklist and batch operations |
| [data-management.md](services/data-management.md) | DMF, Data Entities, data quality, reconciliation |
| [integrations.md](services/integrations.md) | Integration principles, patterns, interface catalog |
| [agent-operations.md](services/agent-operations.md) | Agent cost, speed, request log, and retention; what is and is not tracked |
| [security.md](services/security.md) | Security model, Finance Agent controls, findings |
| [third-party-notices.md](services/third-party-notices.md) | Libraries copied into the model |

### Standards — `standards/`

| Document | Topic |
|---|---|
| [engineering.md](standards/engineering.md) | Engineering rules, testing, code review, deployment process, PR standards |
| [documentation.md](standards/documentation.md) | Where documentation goes and how it stays in sync |
| [file-management.md](standards/file-management.md) | Where each file goes, no copies, cleanup of stale files and backups |
| [agent-blueprint.md](standards/agent-blueprint.md) | The common flow every agent follows |
| [language-support.md](standards/language-support.md) | Arabic, Malayalam, Hindi, Telugu, and English in the chat window: requirements, state, open decisions |
| [agent-common-instructions.md](standards/agent-common-instructions.md) | The voice block pasted first into every agent: positive, Gulf Arabic, with scope and security taking precedence |
| [agent-roles.md](standards/agent-roles.md) | Solution architect, functional consultant, developer, integration, release roles |

### Prompts — `prompts/`

| Document | Use for |
|---|---|
| [feature-design.md](prompts/feature-design.md) | Turning a requirement into a supportable extension design |
| [functional-analysis.md](prompts/functional-analysis.md) | Fit-gap and functional design |
| [code-review.md](prompts/code-review.md) | Senior-level X++ code review |
| [testing.md](prompts/testing.md) | Test strategy and test case generation |
| [bug-investigation.md](prompts/bug-investigation.md) | Production incident root-cause analysis |
| [finance-assistant-evaluation.md](prompts/finance-assistant-evaluation.md) | Independent audit of the Finance Agent: 20 dimensions, scoring, red team, release gates (stored; run on request) |

## Finance Agent at a glance

The Finance Agent is a **read-only** assistant for authorized D365 Finance users. Its first milestone scenario is:

> Find overdue vendor invoices above ₹1,00,000 and summarize the outstanding balance by vendor.

**Current flow in development:**

```mermaid
flowchart LR
    U[Finance user<br/>Entra ID] --> CS[Copilot Studio<br/>Finance Agent]
    CS --> CC[Custom connector<br/>D365 Direct]
    CC --> D365[D365 Finance<br/>custom service]
```

The production option adds an Azure Function between the connector and D365; it is [not deployed](technical-design.md#6-api-path-built-not-deployed).

**Tools** (inputs as in `tool-contracts.json`; the direct connector pages with `afterRecId`):

| Tool | Required input | Returns |
|---|---|---|
| `getOverdueVendorInvoices` | `dataAreaId`, `asOfDate`, `minimumOutstandingAmount` (> 0), `currencyCode`, `pageSize` (1–100); optional `vendorAccount`, `continuationToken` | Paged overdue invoice lines plus common response metadata |
| `summarizeVendorBalances` | `dataAreaId`, `asOfDate`, `currencyCode`, `top` (1–100); optional `vendorAccounts` | Top vendors by current open invoice amount, including invoices not yet due |
| `summarizeVendorAging` | `dataAreaId`, `asOfDate`, `currencyCode`, `bucketDays` (1–6 increasing limits) | Open invoice amounts by days past due, with totals and calculation basis |

Every response includes `dataAreaId`, `retrievedAtUtc`, and `isComplete`; the API path adds `correlationId` and `sourceSystem`. Company IDs must be explicit (1–5 alphanumeric characters, no wildcards). The other planned tools (`getVendorTransactions`, `getLedgerTransactions`, `getExpenseSummary`, `getFinancialCloseStatus`, `getReconciliationExceptions`) are described in the contracts document only and have no schema yet.

**Guardrails:** the agent never posts journals, approves payments, or changes master data or periods. It uses the caller's D365 roles and legal-entity access. It reconciles totals to the records it retrieved and never invents data.

**Status:** running in development through the [direct connector](finance-agent/direct-setup.md); the agent is published. Nothing is approved for production. See the [overview](finance-agent/overview.md).

## Open gaps

- The agent has not been retested with the [combined instructions](finance-agent/instructions.md).
- The Finance Assistant has no verified live answer yet.
- Request log timing, a log screen, and a retention cleanup are [deployed to DEV](services/agent-operations.md#2-what-is-tracked) but not tried with a real agent call; no retention period is decided; the API path is not deployed.
- The earlier objects in the model are not documented and have [security findings](services/security.md#findings-in-earlier-model-objects).
- The HR Agent backend is deployed to DEV and its X++ tests pass, but no operation has been called over HTTP and there is no connector or agent; its requirements text is [incomplete](hr-agent/requirements.md).
- Environment topology, versions, and named owners are **TBD**.

## Keeping documentation current (automated)

Claude Code keeps these docs in sync without being asked:

- **`.claude/CLAUDE.md`** maps each kind of change to the docs it affects.
- **`/sync-docs` skill** (`.claude/skills/sync-docs/SKILL.md`) finds changed files, updates the affected docs and `release-notes.md`, checks links, and marks the docs as synced.
- **Hooks** (`.claude/settings.json` → `.claude/hooks/docs_sync_check.py`) compare file timestamps with `.claude/docs-sync.stamp`:
  - *SessionStart* hook: when Claude Code opens, it reports files changed since the last sync, including edits made by hand in Visual Studio, and starts a sync.
  - *Stop* hook: Claude cannot finish a task while changed files have not been synced.

Requires Python on `PATH`. To check links by hand: `python .claude/hooks/docs_sync_check.py links`.

## Adding or changing documentation

Follow the [documentation standard](standards/documentation.md).
