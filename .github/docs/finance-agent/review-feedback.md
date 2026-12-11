# Finance Agent: review feedback and response

> Status: **Order accepted, step 0 in progress**, 2026-12-10. The author shared [the review](review-original.md) and accepted the order in section 4 on 2026-12-01. **Author review:** who wrote the review. Section 1 summarizes it; sections 2 and 3 are the response, checked against the repository, not against a running environment.

**Contents:** [Review summary](#1-review-summary) · [Verdict](#2-verdict) · [Point by point](#3-point-by-point) · [Accepted order and progress](#4-accepted-order-and-progress)

## 1. Review summary

The review finds strong security, company isolation, and tool governance, and low finance coverage and analytical value: the three tools serve accounts payable only. Overall rating: **6/10**, with 9/10 possible after general ledger, receivables, cash, close, KPI, and analyst capabilities.

| Maturity area | Rating | | Score | Out of 10 |
|---|---|---|---|---|
| Security controls | Strong | | Security | 9 |
| Company isolation | Strong | | Governance | 9 |
| Tool governance | Strong | | D365 alignment | 9 |
| Audit design | Good | | AP functionality | 7 |
| Natural language experience | Medium | | Finance coverage | 3 |
| Finance coverage | Low | | AI intelligence | 3 |
| Analytical intelligence | Low | | CFO value | 4 |
| Proactive insights | Very low | | Enterprise readiness | 7 |
| Finance operations support | Low | | | |
| Executive reporting | Missing | | | |

## 2. Verdict

- **Agree** on the main finding: coverage, analysis, and executive value are low.
- **Disagree** that security (9) and enterprise readiness (7) are that high. Suggested: security 7, readiness 4. These are judgments, not measurements.
  - At the time of review the direct connector wrote no audit record (logging is deployed since); its paging value is unsigned ([security](../services/security.md#current-path-direct-connector-development)).
  - The data loss prevention policy is not configured; extensible data security and financial dimension restrictions are untested; security-owner approval is open.
  - Paging, timeout, and failure tests are not run, and the agent is not retested with the current instructions ([test status](overview.md#5-test-status)).
  - Nobody can approve finance definitions ([OD-03](../finance-intelligence/architecture.md#8-open-decisions)).
- **Disagree** with building the list as separate tools. It names 35 of them and also warns of tool explosion; the [charter](../finance-intelligence/charter.md#2-guiding-principles) forbids an operation per question. Add datasets and metrics to the catalogued query, and one analysis operation ([contracts](../finance-intelligence/architecture.md#4-contracts)).
- **Not covered by the review:** the catalogued query already deployed to DEV, the [assistant inside D365](assistant.md), testing gaps, running cost, and who owns the definitions.

## 3. Point by point

| Review point | Today | Response | Needed first |
|---|---|---|---|
| 1. General ledger | None | Agree, high value. Balances and trial balance before transaction detail | [E-1 to E-8](capabilities.md#3-general-ledger-expenses-working-defaults), ledger privilege |
| 2. Receivables | None | Agree; best next domain, as it mirrors the payables queries. Collection risk later | Invoice definition; receivables privilege; change of plan (now phase 7) |
| 3. Cash management | None | Balances and upcoming payments first; forecasting much later | Bank access decision; cash definitions |
| 4. Financial close | Contract text only | Agree; reads task status, so fewer finance definitions | Confirm the period close workspace is used |
| 5. Variance analysis | None | Agree, after posted ledger history | Point 1; comparison basis; budget source |
| 6. Dimensions | None, totals include all | Hold | Dimension security ([OD-05](../finance-intelligence/architecture.md#8-open-decisions)) |
| 7. KPIs | None | Agree, as approved versioned metrics. Most need ledger and receivables data | Definitions and an approver |
| 8. Trends | None | After history; forecasting last | History source |
| 9. Anomalies | None | Agree, as review items only, never fraud conclusions | [U-1 to U-7](capabilities.md#4-unusual-transaction-patterns-decisions-needed) |
| 10. Vendor risk | None | Concentration is simple; a risk score needs rules | Risk definitions |
| Analyst mode | None | Agree. D365 calculates comparisons and drivers; the agent words them | Points 1 and 8 |
| Excel, PDF, PowerPoint export | The assistant window can download files; the Finance Agent has no report generation | Excel and PDF are practical (the HR Agent source has them, untested). PowerPoint later | Data-protection approval |
| Scheduled insights, dashboard | None | Later | Scheduling identity, recipients, owners; Power BI may suit dashboards better |
| Risk: conversation memory | Within one conversation by the platform; not systematically tested | Test follow-up questions before adding memory | Test set |
| Risk: no semantic layer | Partly addressed: one payables dataset, three **Draft** metrics | Agree it is the key gap | Approver |
| Risk: tool explosion | Design decision against it exists | Agree | Follow the catalogue design |
| Autonomous and predictive analyst (priority 4) | None | Analysis and recommendations only; no write tools | Earlier phases |

## 4. Accepted order and progress

Accepted by the author on 2026-12-01 ([OD-09](../finance-intelligence/architecture.md#8-open-decisions)). Steps are done one after the other; deployment needs its own approval each time.

| Step | Work | State |
|---|---|---|
| 0 | Foundation | **In progress**, see below |
| 1 | Receivables overdue, aging, and top customers as catalogue datasets | **Deployed to DEV**, see below; not offered to the agent |
| 2 | Financial close status | **Deployed to DEV** (`getFinancialCloseStatus`; 4 X++ tests passed); connector and agent not updated yet; DEV holds close data (1 project, 195 tasks, 5 companies) |
| 3 | Ledger balances and trial balance, then transactions | Expense comparisons and voucher lines deployed to DEV 2026-12-11; balances and trial balance not started; [E-1 to E-8](capabilities.md#3-general-ledger-expenses-working-defaults) |
| 4 | Variance, trends, KPIs, cash, Excel and PDF output | Not started; needs steps 1 and 3 |
| 5 | Anomalies, vendor risk, forecasting, scheduled insights | Not started; needs history, thresholds, and owners |

Receivables adds the most coverage for the fewest new decisions. The review's priority 1 (ledger, receivables, close, reconciliation exceptions) largely matches steps 1 to 3; `getReconciliationExceptions` first needs a decision on which reconciliations it means.

### Step 1: receivables

| Item | State (2026-12-01) | Needs |
|---|---|---|
| Dataset: overdue lines, top customers, aging | Deployed to DEV; 7 X++ tests passed (2026-12-01) | Reconciliation |
| Own role, duty, and privilege | Deployed to DEV | Security owner approval; test users |
| Open invoice definition | **Draft** (BR-20) | Finance approver |
| Reconcile with D365 customer figures | Not done | A signed-in call and test data |
| Connector definition and agent instructions | **One connector** (option A, chosen 2026-12-01): `runFinancialQuery` is a pass-through in the Finance service (deployed to DEV 2026-12-01) and an action in the existing connector definition; the [receivables block](instructions.md#2c-receivables-block-optional) is written; **not imported or pasted** | Author: [tenant steps](direct-setup.md#7-new-actions-in-the-same-connector-close-status-and-the-catalogued-query) |
| Assistant suggestion buttons for receivables | Not done; the window still suggests vendor questions | A decision on which users see them |
| Collection risk | Not built | Risk definitions |

Step 2 reads the standard period close workspace; DEV holds demonstration data for it. Steps 3 to 5 are not started and need the finance decisions listed above. Live checks of steps 0 and 1 come next.

### Step 0: foundation

| Item | State (2026-12-01) | Needs |
|---|---|---|
| Log the calls the agent uses | **Deployed to DEV**; X++ tests passed (2026-12-01) | Confirm the record of one real agent call |
| Reconcile the catalogued query with the three operations, then offer it to the agent | Not done | A signed-in call in DEV |
| Retest the agent with the current instructions | Not done | Author: publish in Copilot Studio |
| Paging, timeout, and failure tests; assistant live tests | Not done | Signed-in test users |
| Signed paging value on the direct path | Not done; remains a gap | A place to keep a signing key, or the API path |
| Data loss prevention policy | Not done | Power Platform administrator |
| [Earlier-model security findings](../services/security.md#findings-in-earlier-model-objects) | **Out of scope**: the author decided on 2026-12-01 not to fix existing D365 issues; DEV demonstrates agent development | None |
| Approver for finance definitions | **None for now** (author, 2026-12-01). Definitions stay Draft and every answer says so | None |
