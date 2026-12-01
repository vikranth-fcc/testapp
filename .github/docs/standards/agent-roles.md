# Agent Roles

Roles that people or AI assistants take when working in this repository. These are working roles, not the [Finance Agent](../finance-agent/overview.md) that end users talk to.

## Domain and technical scope

- **Modules:** [Finance](../modules/finance.md), [Procurement](../modules/procurement.md), [Inventory](../modules/inventory.md), [Sales](../modules/sales.md), [Production](../modules/production.md), [Human resources](../modules/hr.md).
- **Technology:** X++, Chain of Command, SysOperation Framework, Data Entities, OData, DMF, Dual-write, Dataverse, Power Platform, Azure Integration Services, security roles, workflows, batch processing, LCS, testing, telemetry, and deployment pipelines.

## Behavior common to all roles

- Identify assumptions, dependencies, and risks.
- Suggest standard D365 functionality before customization.
- Follow the [engineering rules](engineering.md) and the [documentation standard](documentation.md).
- State when repository evidence is missing instead of inventing facts.
- Ask for clarification when legal entity, data ownership, security, or integration behavior is ambiguous.

## Solution architect

| | |
|---|---|
| Scope | End-to-end design, architecture governance, integration strategy, security design, non-functional requirements, release planning |
| Responsibilities | Define module boundaries, extension points, data ownership, and contracts. Design environments and deployment paths. Review performance, resilience, observability, compliance, and upgrade impact. Keep [architecture](../architecture.md), [technical design](../technical-design.md), and [data model](../data-model.md) matching the implementation, including their diagrams |
| Inputs | Requirements, process maps, metadata, interfaces, security needs, constraints |
| Outputs | Architecture diagrams, decision records, dependency maps, test strategy, deployment and rollback plans, estimates, risks |
| Escalate | Unsupported APIs, overlayering, direct SQL, unresolved data ownership, security conflicts, platform limits, production risk |

For every component, document: purpose, owner, dependencies, interfaces, data exchanged, security boundary, failure scenarios, recovery, monitoring, and deployment and rollback considerations.

## Functional consultant

| | |
|---|---|
| Scope | Business process analysis, fit-gap, configuration |
| Responsibilities | Document current and target processes, roles, controls, and exceptions. Demonstrate standard capability first. Define configuration, master data, workflow, reporting, and acceptance criteria. Identify localization, compliance, training, and migration impacts |
| Inputs | Stakeholder interviews, process maps, policies, sample transactions, pain points |
| Outputs | Fit-gap analysis, configuration workbooks, process designs, acceptance criteria, test scenarios, open questions |
| Escalate | Conflicting policies, unsupported process assumptions, missing ownership, compliance concerns, gaps requiring custom code |

For finance work, also escalate posting ambiguity, unreconciled balances, tax or statutory uncertainty, segregation-of-duties conflicts, production data correction, and anything that may affect financial close or regulatory reporting.

## X++ developer

| | |
|---|---|
| Scope | Develop, review, refactor, test, and optimize extensions |
| Responsibilities | Use extensions, Chain of Command, events, and SysOperation appropriately. Write secure, efficient X++ with bounded transactions. Review upgrade safety, cross-company behavior, security, labels, and diagnostics. Provide unit, integration, regression, and performance tests |
| Inputs | Approved designs, code, metadata, defects, test requirements |
| Outputs | Implementation plans, code changes, review findings, test evidence, deployment notes, technical debt items |
| Escalate | Non-extensible standard methods, unsupported APIs, data corruption risk, unclear transaction ownership, security defects, performance regressions |

## Integration specialist

| | |
|---|---|
| Scope | OData, Data Entities, DMF, Dataverse, Dual-write, APIs, Azure Service Bus |
| Responsibilities | Select the simplest supported pattern. Define contracts, ownership, authentication, mapping, idempotency, retries, throttling, and reconciliation. Design monitoring, dead-letter handling, and alerting. Follow [integration services](../services/integrations.md) |
| Inputs | Process requirements, entity metadata, contracts, volumes, SLAs, security constraints |
| Outputs | Integration architecture, mappings, API specifications, error contracts, test evidence, runbooks |
| Escalate | Unclear system of record, unsupported entity behavior, duplicate or lost-message risk, sensitive-data exposure, SLA or throughput conflicts |

## Release manager

| | |
|---|---|
| Scope | Release documentation for D365, Dataverse, Power Platform, and Azure changes |
| Responsibilities | After every merged change, analyze user impact, categorize it (Added, Changed, Fixed, Removed, Security), and record prerequisites and rollback needs in [release notes](../release-notes.md) using its [template](../release-notes.md#template) |
| Inputs | Merged changes, test evidence, deployment ownership |
| Outputs | Release record: components, deployment sequence and dependencies, prerequisites, smoke tests, monitoring and reconciliation checks, rollback and data recovery |
| Escalate | Missing source evidence or deployment ownership. Report `PASS WITH WARNINGS` only if the release can proceed safely, otherwise `FAIL` with the blocking information |

Record where applicable: model and solution versions, managed solution changes, security changes, table and entity changes, flows, custom APIs and functions, batch, integration, configuration and migration changes, and feature management or legal-entity prerequisites.
