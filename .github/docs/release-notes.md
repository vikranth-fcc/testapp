# Release Notes

Maintained according to the [release manager role](standards/agent-roles.md#release-manager). Shows the current release; earlier history is in Git.

---

## Unreleased

**Current as of:** 2026-12-01
**Environment Targets:** development only. Nothing is in UAT or production.

### What is in this release

| Component | State |
|---|---|
| Finance Agent: overdue invoices, vendor balances, aging | In use through the direct connector; agent published |
| Finance Assistant inside D365, with dictation and file downloads | Deployed and turned on; live test in progress. Dictation needs approval before it is turned on |
| Finance Intelligence: catalogued payables query (`runFinancialQuery`) | Deployed; not offered to the agent; metric definitions are Draft |
| Azure API and API connector | Built, 176 of 176 unit tests passed; not deployed |
| HR Agent backend: six read-only operations | Compiled from source (0 errors); not deployed, tests not run |

### Changes

**Added**
- X++ service `FCC_FinanceAgentService` with role, duty, privileges, and tests; direct and API connector definitions; .NET 10 API.
- Finance Assistant objects (`FCC_FinanceAssistant*`) with Microsoft sign-in and Copilot Studio client libraries.
- Catalogued query objects (`FCC_Fin*`), request log, JSON Schema, and draft semantic model.
- HR Agent: service `FCC_HrAgentService` with contracts, two roles, tests, direct connector definition, requirements, and instructions.
- Shared agent objects `FCC_AgentGuard` and `FCC_AgentAuditLog`; agent blueprint. Model reference to **Leave**.

**Changed**
- Agent instructions are one shared block plus one block per connector path.
- Documentation reorganized and brought up to the current state.

**Security**
- Per-company authorization in X++; delegated access only; no write tools.
- HR Agent: own-data operations take no worker input; pay, bank, tax, identity, protected, and performance data are never returned.
- Assistant shown only to users with finance access, off until an administrator turns it on.
- Organization-wide end user access to the agent chosen; D365 data access is unchanged.
- Unfixed [security findings](services/security.md#findings-in-earlier-model-objects) in earlier model objects.

### Done

- [x] Model deployed to DEV and database synchronized; 45 of 45 X++ tests passed (2026-11-30).
- [x] Finance Agent reader assigned to the test user for `USMF`; other company denied.
- [x] Direct connector and agent core tests; aging confirmed live by the author (results not captured).
- [x] Assistant app registration, published agent, and resource files in DEV.

### Open

- [ ] Paste the current instructions into the agent, publish, and rerun the agent tests.
- [ ] Paging, timeout, and failure tests.
- [ ] Run the [assistant live tests](finance-agent/assistant.md#live-tests-still-to-do) and check a real file download.
- [ ] Confirm organization-wide access is set, every tool uses end-user credentials, and test with a second user.
- [ ] Approve voice dictation, the assistant access list, name, artwork logos, and third-party notices.
- [ ] Reconcile the catalogued query with the three operations; name an approver for metric definitions.
- [ ] Fix or accept the findings in earlier model objects.
- [ ] Design [agent usage tracking](handoff.md#open-request-agent-usage-tracking) after the privacy decisions.
- [ ] HR Agent: approve DEV deployment, run its tests, assign roles, create connector and agent ([steps](hr-agent/overview.md#what-you-need-to-do)).
- [ ] HR Agent: supply the rest of the requirements, assistant name, images and colors, and answer HR-01 to HR-09.
- [ ] Make the assistant control shared before a second assistant is built.
- [ ] Finance and security approval before any pilot or higher environment.
- [ ] Decide on the API path (needs an Azure subscription) or close the audit and paging gaps in D365.

### Rollback

- [ ] Clear **Show the assistant to finance users** to hide the assistant.
- [ ] Unpublish the agent, or disable the connector in the data policy.
- [ ] Remove the role assignment and redeploy the previous package. No data correction is needed.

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
