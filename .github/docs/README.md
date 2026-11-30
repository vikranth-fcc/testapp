# testapp — Project Documentation

This is the entry point for the repository's documentation. It explains what the repository contains, how it is laid out, and where to find each topic.

## What this repository is

`testapp` is a Microsoft Dynamics 365 Finance & Operations (D365 F&O) workspace with two parts:

1. **An X++ extension project.** `testapp.sln` / `testapp/testapp.rnrproj` targets the model **`FCC_KFASCustomization`** (USR layer, .NET Framework 4.6, Dynamics build tasks 17.0). The project references the **Finance Agent service objects** (`FCC_FinanceAgent*`). The source of the whole model, including earlier customizations, is under `metadata/` (see [data-model.md](data-model.md#1-custom-objects)).
2. **The read-only Finance Agent and its knowledge base.** The agent answers natural-language questions about D365 Finance vendor invoices through Copilot Studio. The repository holds its .NET API, connector definition, and tool contracts, plus engineering standards, architecture, module guidance, and prompts under `.github/docs/`.

## Repository layout

```text
testapp/
├── testapp.sln                     Visual Studio solution (VS 17.14)
├── testapp/
│   └── testapp.rnrproj             D365 F&O project → model FCC_KFASCustomization
├── finance-agent/
│   ├── tool-contracts.json         JSON Schema for the Finance Agent's read-only tools
│   ├── connector/                  OpenAPI 2.0 definition for the Power Platform custom connector
│   ├── api/                        .NET 10 solution parts: Core library, Azure Functions app, tests
│   ├── assets/                     Source artwork of the Finance Assistant
│   └── assistant-tests/            Browser tests of the Finance Assistant
├── metadata/                       X++ source of the FCC_KFASCustomization model
├── scripts/
│   ├── sync-model.ps1              Copies model source between the package store and Git
│   └── build-assistant-images.ps1  Makes the Finance Assistant images used by D365
├── CONTRIBUTING.md                 Contribution standards summary
└── .github/docs/                   All documentation (this folder)
    ├── README.md                   This index
    ├── instructions.md             Engineering, testing, review, deployment, and PR rules
    ├── architecture.md             Solution architecture baseline
    ├── functional-specification.md Scope, business rules, acceptance criteria
    ├── technical-design.md         Components, runtime flow, API design
    ├── data-model.md               Custom objects and Finance Agent field mapping
    ├── configuration.md            Settings and where each value is stored
    ├── deployment-guide.md         Build, package, deploy, and rollback steps
    ├── troubleshooting.md          Known symptoms, causes, and fixes
    ├── release-notes.md            Change history
    ├── skill.md                    Repository skill: domain and technical scope for AI assistants
    ├── agents/                     Agent roles and the Finance Agent design
    ├── modules/                    Per-module guidance (Finance, Procurement, Inventory, Sales, Production, HR)
    ├── services/                   Batch, data management, integration, and security services
    ├── prompts/                    Reusable prompts for design, review, testing, and investigation
    └── skills/                     Working conventions (file management, documentation sync)
```

## Building the X++ project

Prerequisites: a D365 F&O development VM, or a Unified Developer Environment, with Visual Studio 2022 and the Dynamics 365 development tools installed.

1. Open `testapp.sln` in Visual Studio.
2. Make sure the `FCC_KFASCustomization` model exists in the local package store.
3. Build the solution (Debug | Any CPU). Database sync during build is turned off (`DBSyncInBuild=False`), so run it separately when tables change.

Current project settings: cross-references are generated, App Checker rules are off, and online deployment is off. Before release, consider turning on `RunAppCheckerRules` to match the quality gates in [instructions.md](instructions.md).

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

The full rules are in [instructions.md](instructions.md) and [CONTRIBUTING.md](../../CONTRIBUTING.md).

- **Extend, never overlayer.** Use extensions, Chain of Command, event handlers, and delegates.
- Use the **SysOperation Framework** for long-running and batch work, and make it restartable and idempotent.
- **No direct SQL.** Use Data Entities, OData, DMF, Dual-write, and approved Azure integration patterns.
- Keep secrets, tokens, and personal or payment data out of code, logs, and documentation. Use Key Vault or managed identity.
- Every change needs unit, integration, security, and regression tests, with the evidence attached to the PR.
- Changes are promoted DEV → UAT → PROD through the approved LCS pipeline, each with a rollback plan.

## Documentation map

### Repository-wide

| Document | Purpose |
|---|---|
| [instructions.md](instructions.md) | Documentation placement, engineering rules, testing, review checklist, deployment process, PR standards |
| [architecture.md](architecture.md) | Solution overview, modules, environments, integration and security architecture, extension model, risks, roadmap |
| [functional-specification.md](functional-specification.md) | Finance Agent scope, personas, business rules, acceptance criteria |
| [technical-design.md](technical-design.md) | Components, sequence diagram, API processing, identity, errors, non-functional targets |
| [data-model.md](data-model.md) | Custom objects (none yet), D365 source tables, contract field mapping, open data decisions |
| [configuration.md](configuration.md) | Project, D365, Azure, Power Platform, and Entra settings (names and stores only, no secrets) |
| [deployment-guide.md](deployment-guide.md) | DEV → UAT → PROD steps for the X++ model and the Finance Agent, with rollback |
| [troubleshooting.md](troubleshooting.md) | Build and Finance Agent symptoms, causes, fixes, and escalation |
| [release-notes.md](release-notes.md) | Release history and template |
| [skill.md](skill.md) | Domain and technical knowledge, and the behavior expected of AI assistants working in this repository |

### Modules — `modules/`

Each module file covers processes, key tables, data entities, forms, batch jobs, integrations, security roles, and extension patterns.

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
| [data-management.md](services/data-management.md) | DMF, Data Entities, data quality, and reconciliation |
| [integrations.md](services/integrations.md) | Integration principles and when to use each pattern |
| [security.md](services/security.md) | Roles, duties, privileges, SoD, and secrets handling |
| [third-party-notices.md](services/third-party-notices.md) | Libraries copied into the model |

### Agent roles — `agents/`

| Document | Role |
|---|---|
| [solution-architect.md](agents/solution-architect.md) | End-to-end design and architecture governance |
| [solution-architecture-agent.md](agents/solution-architecture-agent.md) | Keeps architecture docs and diagrams in line with the implementation |
| [functional-consultant.md](agents/functional-consultant.md) | Process analysis, fit-gap, and configuration |
| [xpp-developer.md](agents/xpp-developer.md) | X++ development, review, and testing |
| [integration-specialist.md](agents/integration-specialist.md) | OData, DMF, Dual-write, and Azure integration design |
| [release-management-agent.md](agents/release-management-agent.md) | Release notes, deployment, and rollback documentation |
| [documentation-synchronization-agent.md](agents/documentation-synchronization-agent.md) | Updates docs whenever code changes |

### AI agent for D365 F&O — `agents/`

| Document | Purpose |
|---|---|
| [ai-agent-requirements.md](agents/ai-agent-requirements.md) | Objectives, users, and scenarios for a natural-language ERP assistant |
| [ai-agent-architecture.md](agents/ai-agent-architecture.md) | Context diagram: user → agent → approved tools → integration layer → D365 |
| [ai-agent-integration-security.md](agents/ai-agent-integration-security.md) | Integration patterns and security controls for the agent |
| [ai-agent-implementation-prompt.md](agents/ai-agent-implementation-prompt.md) | Master prompt for designing and implementing the agent |

### Finance Agent — `agents/` and `finance-agent/`

| Document | Purpose |
|---|---|
| [finance-agent-overview.md](agents/finance-agent-overview.md) | **Start here:** functional and technical overview, test status, and limitations |
| [finance-assistant.md](agents/finance-assistant.md) | The agent inside D365: access, setup, security, and tests |
| [finance-agent-capabilities.md](agents/finance-agent-capabilities.md) | Which capabilities exist, what the figures mean, and open decisions |
| [finance-agent.md](agents/finance-agent.md) | Mission, scope, data rules, guardrails, response format, acceptance tests |
| [finance-agent-instructions.md](agents/finance-agent-instructions.md) | System instructions to paste into Copilot Studio |
| [finance-agent-tool-contracts.md](agents/finance-agent-tool-contracts.md) | Readable tool contracts, error contract, orchestration rules |
| [tool-contracts.json](../../finance-agent/tool-contracts.json) | JSON Schema (draft 2020-12) for the tools |
| [finance-agent-copilot-studio-setup.md](agents/finance-agent-copilot-studio-setup.md) | Setup path for the current cloud environment: custom connector → API → D365 |
| [finance-agent-environment-requirements.md](agents/finance-agent-environment-requirements.md) | Azure, Entra ID, Power Platform, and D365 specifications to request |
| [finance-agent-direct-setup.md](agents/finance-agent-direct-setup.md) | Test setup without the Azure API: connector straight to D365 |
| [finance-agent-implementation-guide.md](agents/finance-agent-implementation-guide.md) | Step-by-step build, test plan, governance, pilot, and completion criteria |
| [finance-agent-implementation-artifacts.md](agents/finance-agent-implementation-artifacts.md) | Artifact list, configuration order, and current limitations |

### Prompts — `prompts/`

| Document | Use for |
|---|---|
| [feature-design.md](prompts/feature-design.md) | Turning a requirement into a supportable extension design |
| [functional-analysis.md](prompts/functional-analysis.md) | Fit-gap and functional design |
| [code-review.md](prompts/code-review.md) | Senior-level X++ code review |
| [testing.md](prompts/testing.md) | Test strategy and test case generation |
| [bug-investigation.md](prompts/bug-investigation.md) | Production incident root-cause analysis |
| [enterprise-documentation-governance.md](prompts/enterprise-documentation-governance.md) | Keeping documentation current with every change |

### Skills — `skills/`

| Document | Purpose |
|---|---|
| [file-management.md](skills/file-management.md) | Where new documentation goes, naming, and validation |
| [documentation-synchronization.md](skills/documentation-synchronization.md) | Keeping docs in sync with source code |

## Finance Agent at a glance

The Finance Agent is a **read-only** assistant for authorized D365 Finance users. Its first milestone scenario is:

> Find overdue vendor invoices above ₹1,00,000 and summarize the outstanding balance by vendor.

**Current flow (cloud-hosted environment):**

```mermaid
flowchart LR
    U[Finance user<br/>Entra ID] --> CS[Copilot Studio<br/>Finance Agent]
    CS --> CC[Power Platform<br/>custom connector]
    CC --> API[Azure Function<br/>finance-agent/api]
    API --> D365[D365 Finance<br/>custom service]
```

**Tools in `tool-contracts.json`:**

| Tool | Required input | Returns |
|---|---|---|
| `getOverdueVendorInvoices` | `dataAreaId`, `asOfDate`, `minimumOutstandingAmount` (> 0), `currencyCode`, `pageSize` (1–100); optional `vendorAccount`, `continuationToken` | Paged overdue invoice lines plus common response metadata |
| `summarizeVendorBalances` | `dataAreaId`, `asOfDate`, `currencyCode`, `top` (1–100); optional `vendorAccounts` | Top vendors by current open invoice amount, including invoices not yet due |
| `summarizeVendorAging` | `dataAreaId`, `asOfDate`, `currencyCode`, `bucketDays` (1–6 increasing limits) | Open invoice amounts by days past due, with totals and calculation basis |

Every response includes `correlationId`, `sourceSystem` (`"D365 Finance"`), `dataAreaId`, `retrievedAtUtc`, and `isComplete`. Company IDs must be explicit (1–5 alphanumeric characters, no wildcards). The other planned tools (`getVendorTransactions`, `getLedgerTransactions`, `getExpenseSummary`, `getFinancialCloseStatus`, `getReconciliationExceptions`) are described in the contracts document only and have no schema yet.

**Guardrails:** the agent never posts journals, approves payments, or changes master data or periods. It uses the caller's D365 roles and legal-entity access. It reconciles totals to the records it retrieved and never invents data.

**Status:** tested in development through the [direct connector](agents/finance-agent-direct-setup.md): the X++ service is deployed there and the Copilot Studio agent passed its core tests. The Azure API is written and unit tested but **not deployed**. The [Finance Assistant](agents/finance-assistant.md) inside D365 is deployed to development and **not yet tried live**. Nothing is approved for production. See the [overview](agents/finance-agent-overview.md).

## Known issues and gaps

Issues found in the repository review were resolved on 2026-11-26:

1. **Removed `testapp/requirements.txt`.** It held an older, shorter copy of `agents/release-management-agent.md` and no real requirements.
2. **The Finance Agent docs now agree on one integration path.** `finance-agent-implementation-guide.md` (Recommended approach, prerequisites, Step 4, and test cases) and `finance-agent.md` now use the **custom connector → API** path. MCP remains a future option under "When to add MCP".
3. **Fixed the encoding.** Five agent files were re-saved from Windows-1252 as UTF-8, and the broken `?` characters were restored as ₹, →, ↓, and `├──`/`└──` tree lines.
4. **Updated the inventory in `architecture.md`.** It now records the verified repository state, the known environment facts, and a customization inventory of "none".
5. **Added the Production module document:** [modules/production.md](modules/production.md).

Still open (these are real work, not documentation errors):

- The earlier objects in the model are in Git but not documented, and have [security findings](services/security.md#findings-in-earlier-model-objects).
- Environment topology and versions are still **TBD**.

## Keeping documentation current (automated)

Claude Code keeps these docs in sync without being asked:

- **`.claude/CLAUDE.md`** maps each kind of change to the docs it affects.
- **`/sync-docs` skill** (`.claude/skills/sync-docs/SKILL.md`) finds changed files, updates the affected docs and `release-notes.md`, checks links, and marks the docs as synced.
- **Hooks** (`.claude/settings.json` → `.claude/hooks/docs_sync_check.py`) compare file timestamps with `.claude/docs-sync.stamp`:
  - *SessionStart* hook: when Claude Code opens, it reports files changed since the last sync, including edits made by hand in Visual Studio, and starts a sync.
  - *Stop* hook: Claude cannot finish a task while changed files have not been synced.

Requires Python on `PATH`. To check links by hand: `python .claude/hooks/docs_sync_check.py links`.

## Adding or changing documentation

Follow [skills/file-management.md](skills/file-management.md):

- Put new Markdown under `.github/docs/`, in the most specific folder, with a lowercase kebab-case filename.
- Update the existing document on a topic instead of creating a duplicate.
- Never commit credentials, tokens, environment URLs, or real financial data.
- Add new documents to this index.
