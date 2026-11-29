# Release Notes

Maintained according to [agents/release-management-agent.md](agents/release-management-agent.md). Newest release first.

---

## Unreleased: Finance Agent read-only service and API

**Release Version:** n/a
**Release Date:** not released (written 2026-11-26)
**Environment Targets:** DEV first; nothing deployed

### Business summary

First implementation of the read-only Finance Agent tools: overdue vendor invoices and vendor open balances for one company and currency, using the signed-in user's access.

### Technical summary

**Added**
- X++ objects `FCC_FinanceAgent*` in `FCC_KFASCustomization`: service, service group, contracts, authorization guard; referenced by `testapp.rnrproj`.
- `.NET 10` API in `finance-agent/api/` (Azure Functions, core library, 176 unit tests).
- Custom connector definition `finance-agent/connector/finance-agent.swagger.json`.
- Direct test setup without Azure: `finance-agent-d365-direct.swagger.json` and `agents/finance-agent-direct-setup.md`.
- Operation `summarizeVendorAging` (X++, API, contracts, both connectors) with caller-supplied bucket limits.
- Capability status and decision list (`agents/finance-agent-capabilities.md`).
- X++ tests `FCC_FinanceAgentSecurityTest` and API tests for token validation, key rotation, company denial, and paging tokens.
- Settings `Paging__SigningKey` (required) and `Paging__PreviousSigningKey`.
- Service fields for the direct setup: `top`, `rank`, `dataAreaId`, `retrievedAtUtc`, `isComplete`.
- Source of the whole `FCC_KFASCustomization` model under `metadata/`, with `scripts/sync-model.ps1`.
- `agents/finance-agent-overview.md`: functional and technical overview.
- `agents/finance-agent-environment-requirements.md`: Azure, Entra ID, Power Platform, and D365 specifications.

**Changed**
- Agent instructions describe tool selection, paging, and data limitations.
- Release 1 uses an Azure Function and a custom service; no CrewAI layer or OData entity.

**Fixed**
- `tool-contracts.json` output schemas rejected every response because `commonResponse` disallowed the other fields. Outputs now use `unevaluatedProperties: false`.
- `vendorAccounts` entries must be non-empty.
- Blank or padded vendor accounts are rejected; repeated filters no longer repeat a vendor.
- Incomplete or inconsistent D365 replies are rejected instead of becoming zero amounts or complete results.
- The API now passes `top` to D365, which returns only that many vendors; the 10,000-vendor failure is removed. The service requires `top` 1–100.

**Removed**
- None.

**Security**
- Continuation tokens are signed; unsigned, altered, or re-encoded tokens are rejected.
- Vendor accounts with control or invisible characters are rejected, because the database treats some as equal to another or a blank value.
- Replies whose completeness flag is missing or contradictory, or with repeated properties, are rejected.
- Over-long vendor accounts and company IDs can no longer be shortened into another vendor or company.
- Recorded unfixed security findings in earlier model objects (`services/security.md`).
- New role `FCC_FinanceAgentReader`, duty, and privilege. Per-company authorization check in X++. Delegated on-behalf-of access only; audit log without financial values.

### Deployment checklist
- [ ] Fix or accept the findings in earlier model objects.
- [x] Build the model in DEV (2026-11-29).
- [x] Synchronize the database in DEV (2026-11-29).
- [x] Direct connector tests in DEV: balances and overdue invoices reconciled; second company denied.
- [x] Copilot Studio agent: overdue invoice summary matched D365 (2026-11-29).
- [x] Copilot Studio agent: ranking, clarification, authorization, write-refusal, and off-topic tests.
- [x] Model rebuilt in DEV; `FCC_FinanceAgentSecurityTest` passed, 19 of 19 (2026-11-29).
- [x] Model rebuilt in DEV, Finance Agent security objects synchronized, 29 of 29 X++ tests passed (2026-11-29).
- [ ] Reconcile the aging report with D365, update the connector and agent instructions, and test.
- [ ] Repeat the connector and agent tests on the rebuilt service.
- [ ] Paging, timeout, and failure tests.
- [ ] Finance and security approval; publish to a pilot group.
- [ ] Assign **Finance Agent reader** to the test user for `USMF`.
- [ ] Create app registrations, Function App, Key Vault, and settings.
- [ ] Import the connector, create the agent, and run the implementation guide tests.

### Rollback checklist
- [ ] Disable the connector (DLP) or unpublish the agent.
- [ ] Remove the role assignment and redeploy the previous package. No data correction is needed.

---

## Documentation baseline

**Release Version:** n/a (documentation only)
**Release Date:** 2026-11-26
**Environment Targets:** none (no deployable change)

### Business summary

Project documentation is now complete enough to start implementation. It covers the functional scope, technical design, data model, configuration, deployment, and troubleshooting for the read-only Finance Agent.

### Technical summary

**Added**
- `functional-specification.md`, `technical-design.md`, `data-model.md`, `configuration.md`, `deployment-guide.md`, `troubleshooting.md`, `release-notes.md`.
- `modules/production.md`.
- Automated documentation sync: `/sync-docs` skill, plus SessionStart and Stop hooks in `.claude/`.
- Repository inventory in `architecture.md`.

**Changed**
- `agents/finance-agent-implementation-guide.md` and `agents/finance-agent.md` now use the custom connector → API path instead of Dynamics 365 ERP MCP.
- Expanded `services/` documents and the short `prompts/`.
- `README.md` index updated.

**Fixed**
- Character encoding in agent documents: Windows-1252 converted to UTF-8, and the ₹, arrow, and tree characters restored.

**Removed**
- `testapp/requirements.txt`, an outdated duplicate of the release management agent definition.

**Security**
- None.

### Deployment checklist
- [x] No deployment required.

### Rollback checklist
- [x] Not applicable.

---

## Template

```text
## [version]: [title]

Release Version: [version]
Release Date: [YYYY-MM-DD]
Environment Targets: [DEV | UAT | PROD]

Business Summary
- [user-visible outcome]

Technical Summary
Added / Changed / Fixed / Removed / Security
- [components, models, solutions, integrations, configuration, security changes]

Deployment Checklist
- [ ] [prerequisite]
- [ ] [deployment step]
- [ ] [validation step]

Rollback Checklist
- [ ] [rollback trigger]
- [ ] [rollback action]
- [ ] [data recovery or reconciliation action]
```
