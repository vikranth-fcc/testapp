# Agent operations: cost, speed, and tracking

> Status: **D365 changes deployed to DEV; instructions not pasted into the agents; no usable baseline yet**, 2026-12-09. Applies to the Finance Agent and the HR Agent.

## 1. Cost and speed

Fewer tool calls and less text help both.

| Measure | State |
|---|---|
| Overdue totals and rankings through `runFinancialQuery` (one call, totals over all lines) instead of paging the invoice list | Not in the [published text](../finance-agent/agent-texts/main.md); to apply: for overdue totals and rankings, `runFinancialQuery`, `AP.OpenVendorInvoices`, `groupBy` Vendor, `overdueOnly` true, top 10; not tried |
| Invoice line lists at 100 per page (`pageSize` 100, up to 10 pages); customer overdue lines `top` 100 per call | Not in the published text; to apply |
| Company question offers the default and up to four others | HR text updated, not pasted. Finance: to apply |
| HR: remove five actions that `getHrData` or `getUserContext` already cover (`getMyRoles`, `getHeadcountByDepartment`, `getTenureDistribution`, `getWorkforceMovement`, `getSkillInventory`); 20 actions become 15 | HR text updated; actions not removed. Equal results are **not verified** |
| Lighter model instead of Auto | Offered, not tried |
| Monthly credit limit per agent | Not set. Waiting for the development head to give the number (asked; 2026-12-08) |
| New chat for a new topic (keeps history small) | Advice for users |

**Only cost figure so far** (2026-12-08, preview): one overdue list of 52 lines in 6 pages used about 41 Copilot credits. No response times have been measured.

**Confirmed 2026-12-08: both agents are on the Microsoft Copilot harness, model Auto**, in the default environment, although the [design](../finance-agent/environment-requirements.md) asks for the standard harness. So they are billed by model tokens, and building and testing them also uses credits. The model list offers Claude Sonnet 5.5, GPT 6.1 Terra, GPT 6.2 Luna, and Claude Haiku 5.5; none is tried. **Author review:** stay on this harness or rebuild on the standard one.

| Harness | Billing |
|---|---|
| Standard | Fixed rates, for example 5 credits per agent action and 2 per generative answer ([rates](https://learn.microsoft.com/microsoft-copilot-studio/requirements-messages-management)). Employee use by Microsoft 365 Copilot licence holders is included, within fair-use limits |
| Microsoft Copilot | Model tokens, tools, and the harness; building and testing also consume credits; the licence inclusion does not apply ([billing](https://learn.microsoft.com/microsoft-copilot-studio/agents-experience/billing-credit-overview)) |

**Prompt caching:** no setting for it was found. Microsoft documents unbilled cache reads only on the [standard harness rates page](https://learn.microsoft.com/microsoft-copilot-studio/requirements-messages-management), for reasoning models; nothing says whether this applies to the Microsoft Copilot harness. When comparing costs, run each question at least twice and compare like with like (first run with first run), since a repeat can be much cheaper.

## 2. What is tracked

| Question | Where | State |
|---|---|---|
| Who called which operation, company, outcome, rows | `FCC_AgentAuditLog`, both agents | Deployed to DEV |
| Time spent in D365 per call (`DurationMs`) | Same table | Deployed to DEV; X++ tests passed; recorded for real Finance agent calls on 2026-12-08 |
| Viewing the log | **System administration → Agent request log** (read-only, newest first); role **Agent request log reader** (all companies) | Deployed; screen checked, role not assigned |
| Retention | **System administration → Delete old agent log entries**: the person running it states the days to keep (at least 30). Nothing is scheduled and there is no default | Deployed; never run on real rows. **Author review:** retention period and who gets the reader role |
| End-to-end response time | [Environment-level Application Insights](https://learn.microsoft.com/microsoft-copilot-studio/advanced-environment-level-agent-telemetry) (preview) | **Low-priority backlog** (author, 2026-12-08); not set up. Application Insights is an Azure service, so it needs a resource in an Azure subscription, billed by the data stored. Nothing else here depends on it |
| Credits per agent | Copilot Studio **Monitor** page and Power Platform admin center | Available; not reviewed |
| Questions and answers | Copilot Studio transcripts in Dataverse (30 days by default) | **Not confirmed** in this tenant |

Log screen checked 2026-12-08: it opens, newest rows are first, nothing can be edited, and the quick filter works. Cosmetic: the Company and Duration headings are cut off at the default width, an Edit button is shown, and page search did not find the menu item.

Not tracked: questions the agent refuses without calling D365, and credits per question.

`DurationMs` runs from the creation of the service object to the log write. It excludes sign-in, the connector, the model, and writing the log record itself. Rows written before the deployment of 2026-12-08 show 0.

## 3. Measuring a change

**Test identity:** D365 sees the account of the agent's **connector connection**, not the account signed in to Copilot Studio. Use the Finance test user for the Finance agent and the HR test user for the HR agent, never a system administrator, and confirm the user on the newest log row before measuring.

Ask the same question twice in new chats before and after the change, and record seconds to answer, tool calls, and credits. Check that the totals still match the invoice list. Roll back the text if they do not.

| Date | Question | Seconds | Tool calls | Credits |
|---|---|---|---|---|
| 2026-12-08 | Finance, overdue vendor invoices in USMF (before the change; the account had no vendor invoice role, so refusal only) | about 25–50 | 1 | 13.08 |
| 2026-12-08 | Same, run 2 | about 11–30 | 1 | 3.59 |
| 2026-12-08 | Finance, warm-up after a role change (the connection was signed in as a user without the vendor invoice role) | not timed | 1 | 12.53 |

These two runs are **not a baseline for the change**: no invoice tool was called. The request log shows the one call (`getUserContext`) took 27.6 seconds in D365 in run 1 and 0.4 seconds in run 2. Run 1 was the first agent call seen after the web server restart, so the likely cause is warm-up (not proven). Discard the first call after a restart when timing, and use an account that holds **Finance Agent reader** for the company.

The tenant steps are listed in `Documents\FinanceAgent\browser-tasks-20261208-run.md` (not in Git).
