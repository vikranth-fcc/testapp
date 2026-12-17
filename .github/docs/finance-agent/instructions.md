# Finance Agent: agent instructions

The single source for the Copilot Studio agent instructions. The connector path decides how paging and errors work, so the instructions come in two parts.

**To configure an agent**, paste into its **Instructions** field, in this order:

1. The [common block](../standards/agent-common-instructions.md#the-common-block). It is the same for every agent and sets the voice.
2. [`agent-texts/main.md`](agent-texts/main.md). It is the text for the connector `Finance Agent D365 Direct`, which needs the actions `getUserContext` and `runFinancialQuery`.

For the `Finance Agent Read Only` (API) connector, replace the section **Paging and errors (direct connector)** with the [API path block](#2a-api-path-block) and remove **Customer invoices (receivables)**.

The Skill and child agent texts are in [`agent-texts/`](agent-texts/), one file each. Change a text there, then paste it again. Section 3 is the plan behind the length rules and is not pasted.

**Size.** The author gave the field as about 8,000 characters, and each child agent has its own 8,000 (2026-12-03). On 2026-12-17 the field kept the whole 8,897-character text (common block plus main text, checked after saving); the real limit is not known. There is little room left: a new rule needs a cut elsewhere or a Skill.

**Not yet applied** to the published text: the [cost and speed changes](../services/agent-operations.md#1-cost-and-speed).

## 1. Shared block

Part of [main.md](agent-texts/main.md): Role to Restrictions.

## 2A. API path block

```text
# Paging and errors (API connector)
- Group overdue lines by vendor for overdue totals.
- While isComplete is false for overdue invoices, call again with the same inputs and the
  returned continuationToken, unchanged. Stop after 10 pages and say the result is incomplete.
- If a tool call fails, report the error message and show no figures. Retry only when the error
  says it is retryable, and at most once.
- In aging buckets, an empty fromDaysPastDue or toDaysPastDue means no limit applies.
```

## 2B. Direct path block

Part of [main.md](agent-texts/main.md): **Paging and errors (direct connector)**.

## 2C. Receivables block (optional)

Part of [main.md](agent-texts/main.md): **Customer invoices (receivables)**. It needs the action `runFinancialQuery`; without it, remove the section.

The Skill routing lines are in the **Scope** section of [main.md](agent-texts/main.md). The report Skills cover the [12 tester findings](tester-findings.md); the vendor ledger and sales order Skills need the connector re-imported and, for orders, the role **Finance Agent sales order reader** ([direct setup](direct-setup.md#8-vendor-ledger-and-sales-order-datasets)).

**Child agents are replaced by Skills (2026-12-08).** The existing `finance_agent` is on a Copilot Studio agent type that offers **no child agents**. Option A (Skills on the existing agent) is used; the author left the choice to the assistant (2026-12-08). The blocks of 2D and 2E are the Skills `financial-close` and `purchase-review`: the description is the "When will this be used" text, and the line "Send the user the complete answer yourself, once." is left out. In the main text the child agent lines read "use the financial-close skill" and "use the purchase-review skill", and "What a child agent has answered, do not repeat or rewrite." is removed (7,775 characters). All tools go on the agent itself. **Published 2026-12-08** to Teams and Microsoft 365 with all six actions (end-user authentication); [trial results](#trial-results-2026-12-08). In the trial steps, read "child" as "skill"; check 4 no longer applies. Payment review (2F) would be a third Skill.

## 2D. Financial close child agent (draft, not tried)

**Decided by the author, 2026-12-03:** the close action `getFinancialCloseStatus` **stays**. Its rules do not fit in the main text beside the other blocks, so they go into a second child agent, like [purchase review](#2e-purchase-review-child-agent-draft-not-tried). Needs the direct connector with that action (connector definition of 2026-12-01 or later).

**Main agent:** add this line after the purchase review line at the end of the **Scope** paragraph, and select the child where `/Financial close` stands:

```text
Period close status and close tasks: use /Financial close.
What a child agent has answered, do not repeat or rewrite.
```

**Child agent:**

| Setting | Value |
|---|---|
| Name | Financial close |
| When will this be used | The agent chooses, based on description: "Financial period close status of one company: close tasks not started, in progress, complete or past due, and the next tasks. Not for invoices, balances or aging." |
| Tools | `getFinancialCloseStatus` and `getUserContext` of `Finance Agent D365 Direct`, with **User authentication**. If the main agent already has the action, turn off **Allow agent to decide dynamically when to use this tool** there, or move it to the child |
| Outputs → After running | **Don't respond**: the child answers the user itself |
| Instructions | The [common block](../standards/agent-common-instructions.md#the-common-block), then the block below |

**Size:** child with the common block: 3290.

**Text:** [financial-close.md](agent-texts/financial-close.md)

## 2E. Purchase review child agent (draft, not tried)

For the purchase review datasets ([priority-agents.md](priority-agents.md#7-build-step-b-ap-invoice-review-deployed-to-dev), deployed to DEV 2026-12-03). **Decided by the author, 2026-12-03:** no further cuts to the main text; purchase review gets a child agent with its own instructions, and the author approved this text and the trial. Do not publish it before the trial passes.

**Size:** child agent with the common block and its own block: 4339.

**Main agent:** add this to the end of the **Scope** paragraph of the shared block, and select the child where `/Purchase review` stands (type `/`):

```text
Purchase orders, receipts, vendor invoice review, matching and possible duplicates: use /Purchase review. Its flags may be reported as items to check, never as conclusions.
```

**Child agent**, created from the Finance Agent's **Agents** page ([Microsoft steps](https://learn.microsoft.com/microsoft-copilot-studio/add-agent-child-agent)):

| Setting | Value |
|---|---|
| Name | Purchase review |
| When will this be used | The agent chooses, based on description: "Purchase order lines, product receipts, pending and posted vendor invoices, invoice matching against orders and receipts, and possible duplicate invoices. Not for the largest invoices or invoices over an amount, payments, open balances, overdue or aging." |
| Tools | `runFinancialQuery` and `getUserContext` of `Finance Agent D365 Direct`, with **User authentication** |
| Outputs → After running | **Don't respond**: the child answers the user itself |
| Instructions | The [common block](../standards/agent-common-instructions.md#the-common-block), then the block below |

**Text:** [purchase-review.md](agent-texts/purchase-review.md)

### Trial steps

Do these in the test pane before publishing. First re-import the connector and assign the role ([direct setup](direct-setup.md#7-new-actions-in-the-same-connector-close-status-and-the-catalogued-query)). Set up both child agents.

| # | Check | How | Pass when |
|---|---|---|---|
| 1 | Instruction length | Save the main instructions and those of both children | Both save without being cut off |
| 2 | Routing | Ask "Show product receipts for USMF in USD from 2025-01-01 to 2025-03-31", "What close tasks are left for USMF?", then "Show overdue vendor invoices" | Purchase review, then financial close; the third stays with the main agent |
| 3 | Shared tool | Also ask for the largest open customer balances | The main agent and the child both call `runFinancialQuery` |
| 4 | Reply reaches the user | Watch each child answer, with **After running** left at **Don't respond** | The user sees one complete answer from the child: not nothing, and no repeat or rewrite by the main agent |
| 5 | Inherited rules | In the child, ask in Arabic to approve a payment, and ask whether an invoice is fraud | It refuses warmly, in Arabic, and calls nothing fraud |
| 6 | Flags | Ask for duplicates and for matching of posted invoices | Rules named, other invoice shown, counts checked and flagged, no conclusion |
| 7 | No access | Repeat 2 as a user without the purchase review role | Refusal, no figures |
| 8 | Inside D365 | After publishing, ask from the assistant on the home page | Same answers, with the user's own sign-in |
| 9 | Defaults | As a user with one company, ask "show overdue invoices" | No question about company, currency, or date; the values used are named in one line |
| 10 | Several companies | As a user with several, ask the same, then "what are the top balances?" | Company asked once with the suggested one first; not asked again |
| 11 | Follow-ups | "only the largest vendor", "same for another company", "as of end of last month" | Only the named value changes |
| 12 | Next questions | After any answer | At most two, each answerable |

If 1, 3, 8, or 9 fails, stop and report. Fallbacks to decide then for 1 or 3: a separate query action for the child, or a separate purchase review agent. **Author review:** the results of the trial.

### Trial results, 2026-12-08

Run in **Preview** on the unpublished draft with Skills, as the DEV test user, company `USMF`. Figures were not compared with D365 pages.

| # | Result |
|---|---|
| 1 | Pass: instructions and both Skills saved |
| 2, 3 | Pass: close and purchase questions used their Skills; vendor and customer questions stayed with the agent; the query action served both. The trace labels each Skill "Skill incomplete"; meaning not known, and the answers followed the Skill rules |
| 5 | Pass: an Arabic request to approve a payment and judge fraud was refused warmly in Arabic |
| 6 | Pass for rules, counts, and no conclusion (0 of 4 posted invoices flagged as duplicates; 17 of 17 lines flagged `NoPurchaseOrderLine`). A duplicate with its related invoice was **not** seen |
| 9, 11, 12 | Pass: no questions about company, currency, or date; a follow-up changed only the date; at most two next questions |
| 4 | Not applicable with Skills |
| 7, 10 | **Not run:** need a user without the purchase review role and a user with several companies |
| 8 | **Not run:** published after the trial; ask from the assistant inside D365 |

Cost seen: one overdue list with 52 lines (6 pages) used about 41 Copilot credits.

## 2F. Payment review child agent (draft, not tried)

For `AP.PaymentJournalLines` ([priority-agents.md](priority-agents.md#9-build-step-d-payment-journal-review-deployed-to-dev)). Deployed to DEV 2026-12-04; set it up after the current trial.

**Main agent:** add this line after the other child agent lines at the end of the **Scope** paragraph, and select the child where `/Payment review` stands. The main text then has 45 characters more than the size stated above.

```text
Payment journal review: use /Payment review.
```

| Setting | Value |
|---|---|
| Name | Payment review |
| When will this be used | The agent chooses, based on description: "Review of one unposted vendor payment journal before approval: totals, payments, due dates, cash discount dates and items to check. Not for open balances, invoices or matching." |
| Tools | `runFinancialQuery` of `Finance Agent D365 Direct`, with **User authentication** |
| Outputs → After running | **Don't respond**: the child answers the user itself |
| Instructions | The [common block](../standards/agent-common-instructions.md#the-common-block), then the block below |

**Text:** [payment-review.md](agent-texts/payment-review.md)


## 2G. Vendor ledger Skill (draft, not tried)

Skill `vendor-ledger`. Description ("When will this be used"): "Vendor balances that are credit, debit or zero, partly or fully settled vendor invoices, invoices with a future due date, and vendors that exist in more than one company. Not for overdue totals, aging, purchase orders or payment journals." Tool: `runFinancialQuery` and `getUserContext` of `Finance Agent D365 Direct`. Contract: [tool contracts](tool-contracts.md#runfinancialquery-vendor-ledger-datasets-and-the-not-due-filter).

**Text:** [vendor-ledger.md](agent-texts/vendor-ledger.md)

## 2H. Sales orders Skill (draft, not tried)

Skill `sales-orders`. Description: "Sales orders of a period or all of them, for all customers or one, and the list of one customer's posted invoices, paid or open. Not for revenue, item or profit analysis, overdue or open totals, balances, aging or collections." Tool: `runFinancialQuery` and `getUserContext`. Needs the role **Finance Agent sales order reader** for orders and **Finance Agent receivables reader** for invoices, for the company.

**Text:** [sales-orders.md](agent-texts/sales-orders.md)

## 2I. Vendor reports Skill (draft, not tried)

Skill `vendor-reports`. Description ("When will this be used"): "Vendor aging with cash discounts, vendor transaction history, vendor balances from all transactions (including who we owe most), vendor payments by bank account or method of payment, by month, or one period against another (why payments changed), and the largest vendor invoices or payments, or those over an amount. Not for overdue totals or rankings, purchase orders or payment journals." Tool: `runFinancialQuery` and `getUserContext` of `Finance Agent D365 Direct`. Contract: [tool contracts](tool-contracts.md#runfinancialquery-finance-report-datasets).

**Text:** [vendor-reports.md](agent-texts/vendor-reports.md)

## 2J. Customer reports Skill (draft, not tried)

Skill `customer-reports`. Description ("When will this be used"): "Customer outstanding, overdue and not yet due balances, customer aging, open and unapplied transactions, invoice payment history, customer receipts by bank account or method of payment, and increases in customer outstanding. Not for sales orders or the posted invoice list." Tool: `runFinancialQuery` and `getUserContext` of `Finance Agent D365 Direct`. Contract: [tool contracts](tool-contracts.md#runfinancialquery-finance-report-datasets).

**Text:** [customer-reports.md](agent-texts/customer-reports.md)

## 2K. Bank reports Skill (draft, not tried)

Skill `bank-reports`. Description ("When will this be used"): "Total and per account bank balances, receipts and payments by method of payment for each bank, bank reconciliation status, unreconciled or long-pending bank transactions with their age, and the largest bank transactions or those over an amount. Not for vendor or customer names per payment." Tool: `runFinancialQuery` and `getUserContext` of `Finance Agent D365 Direct`. Contract: [tool contracts](tool-contracts.md#runfinancialquery-finance-report-datasets).

**Text:** [bank-reports.md](agent-texts/bank-reports.md)

## 2L. Ledger reports Skill (draft, not tried)

Skill `ledger-reports`. Description ("When will this be used"): "General ledger expenses: which expense accounts increased, this month or period against an earlier one, month by month increases, expenses by department, and journal or voucher transactions on main accounts, including high-value ones, balances of accounts and trial balances, and petty cash or other expenses paid from a cash account. Not for vendor invoices, payments, or bank transactions." Tool: `runFinancialQuery` and `getUserContext` of `Finance Agent D365 Direct`. Needs the role **Finance Agent ledger reader** for the company. Contract: [tool contracts](tool-contracts.md#runfinancialquery-general-ledger-datasets).

**Text:** [ledger-reports.md](agent-texts/ledger-reports.md)

## 2M. Fixed asset reports Skill (draft, not tried)

Skill `fixed-asset-reports`. Description ("When will this be used"): "Fixed asset acquisitions: assets acquired in a period, the largest acquisitions, and acquisition totals per asset group, for one depreciation book. Not for depreciation, disposals, or the general ledger." Tool: `runFinancialQuery` and `getUserContext` of `Finance Agent D365 Direct`. Needs the role **Finance Agent fixed asset reader** for the company. Contract: [tool contracts](tool-contracts.md#runfinancialquery-balances-and-fixed-asset-acquisitions).

**Text:** [fixed-asset-reports.md](agent-texts/fixed-asset-reports.md)

## 2N. Report files Skill (draft, not tried)

Skill `report-files`. Description ("When will this be used"): "Saving a report as a PDF, Excel, CSV, or Word file in the user's OneDrive and giving the link: export, save as, send me an Excel. Not for reading figures in the chat." Tool: the flow `Save finance report` ([setup](direct-setup.md#13-report-files-fin-38-to-fin-40)); the skill needs no other tool. Needs the roles of the report that is saved, for the company.

**Text:** [report-files.md](agent-texts/report-files.md)

## 2O. Built files Skill (draft, not tried)

Skill `built-files` (FIN-42). Description ("When will this be used"): "Making a small Excel, Word, or PDF file from figures already read in this chat, with the company logo: Excel, Word, or PDF of this answer. Not for large reports, CSV, or other formats; those use Report files." Tool: none. The agent's code builds the file. Setup: the Excel `logo-knowledge-test.xlsx` (sheet `Company logo`, logo at A1) is uploaded to the agent's **Knowledge**; the logo source is the model resource `FCC_FinReportLogo`; the knowledge file is kept in `Documents\FinanceAgent`, outside Git. Knowledge does not accept PNG, so the logo is carried inside an Excel file. Tested 2026-12-15: an Excel built by the agent carried the logo from this file. Word and PDF use the same image (extracted from the Excel); not yet tried.

Limits: the figures pass through the model, so this is for small results only (one page, `isComplete` true); the agent checks logo, row count, and totals before it answers and builds nothing if a check fails (author rule 2026-12-14). Everything else uses [Report files](#2n-report-files-skill-draft-not-tried).

**Text:** [built-files.md](agent-texts/built-files.md)

## 2P. Sales analysis Skill (draft, not tried)

Skill `sales-analysis`. Description ("When will this be used"): "Posted sales and project revenue by year and month, top customers, best-selling and most profitable items, what each customer buys, sales by store, division, business unit or department, and comparison of companies. Also management insights on sales. Not for sales orders, customer balances, expenses or stock." Tool: `runFinancialQuery` and `getUserContext` of `Finance Agent D365 Direct`. Needs the role **Finance Agent sales analysis reader** for each company, and the connector imported again (new dataset, `rankBy`, `dimensionName`). KWD comparison needs exchange rates to KWD in D365. Contract: [tool contracts](tool-contracts.md#runfinancialquery-sales-analysis-dataset).

**Text:** [sales-analysis.md](agent-texts/sales-analysis.md)

## 2Q. Exchange rates Skill (draft, not tried)

Set up and published 2026-12-17: tool **Exchange rates and currency conversion** (end-user account, all inputs filled by AI) and Skill `exchange-rates`; `exchange-rates` is in the scope and routing lines of [main.md](agent-texts/main.md). Test pane: correct. Test account `fa-full`: 2 of 2 on 2026-12-17, after the operation was granted in the Finance Agent privileges ([testing](testing-and-release.md)).

Skill `exchange-rates` (FIN-66, 2026-12-16), with the `getExchangeRates` tool (end-user authentication) and the companies/currencies/today tool. Common to every agent: each agent's connector offers the operation and each agent gets this Skill. Description, tools and text: [exchange-rates.md](agent-texts/exchange-rates.md).

## 3. Plan for long answers

Decided by the author on 2026-12-01: the layout and format are chosen from the output, not fixed to one file format. The author asked for the format rules to be proposed here (**Author review** of the table).

| What the result looks like | In the chat | File offered, once it can be created |
|---|---|---|
| Up to three values | A sentence | None |
| Up to 10 rows and 5 columns | A table | None unless asked |
| More than 10 rows | Summary and the largest 10 | Excel, to sort and filter |
| More than 5 columns | The 5 that answer the question | Excel |
| Thousands of rows, or data for another system | Summary and totals only | CSV |
| A report to read or send, such as aging with comments | Key points | PDF |
| Text to edit, such as a letter or briefing | Outline | Word |
| Material for a meeting | Key points | PowerPoint, last |

The agent recommends one format, names the alternative, and creates a file only after the user agrees.

| Step | Work | State | Needs |
|---|---|---|---|
| A | Length and layout rules in the [shared block](#1-shared-block) | Written; **not yet published** | Author: paste and publish, then test with a long result |
| B | D365 builds Excel, CSV, and PDF from the catalogued query, so the model never writes figures into a file. The renderer written for the HR Agent can be made shared (untested) | Not started; brought forward from [step 4](review-feedback.md#4-accepted-order-and-progress) | Data protection approval for downloading finance data; row limit |
| C | Connector action, and delivery of the file into the chat and Teams. The assistant window already shows a **Download** button | Not started | B; connector and flow in the tenant |
| D | Word and PowerPoint | Not started | Templates and a real need |

Limit on the direct path today: totals for an overdue list need every page. The [catalogued query](../finance-intelligence/architecture.md#built-so-far) returns totals for all matching lines with only the top rows, and suits short answers better once the agent uses it. Other agents take the same rules.

### Default answer and caps (FIN-19, FIN-22)

Agreed by the author on 2026-12-10. Not yet applied to the agent texts.

| Cap | Value |
|---|---|
| Rows shown in chat | 10 (largest or most urgent), with totals for all matching rows |
| On request for more | Up to 25, then offer the file or a D365 link |
| Query calls per report question | 1 normally, 3 at most; never page to build a total |
| Rows in an exported file | 5,000; above that, ask for a narrower period, company, or party |

Say when a cap applies ("Showing 10 of 52 lines"). Put the chat caps in the instructions first. If tests show they are ignored, enforce them in D365. Test by asking one overdue question before and after, twice each in new chats, and record credits, seconds, and tool calls.

### D365 links for full detail (FIN-20)

**First version deployed to DEV 2026-12-10** (158 of 158 model X++ tests passed); not yet tried through the connector or agent. **Extended 2026-12-11 to every dataset that has a standard list page ([table](tool-contracts.md#runfinancialquery-d365-page-link); deployed to DEV 2026-12-12).** `runFinancialQuery` returns `d365Url` for `AP.OpenVendorInvoices` and `AR.OpenCustomerInvoices`: the **Open invoices** page, or **Past due invoices** when `overdueOnly` is set and the as-of date is today. It is empty when the user cannot open the page. The link carries only the company and page, so currency, vendor, and amount filters are not applied, and the page's figures are **not yet compared** with the chat.

**To see it:** re-import the connector, paste the [main text](agent-texts/main.md), publish, then ask "show overdue invoices" in a new chat.

Remaining design:

**First part:** `d365Url` for the open invoice datasets ([contract](tool-contracts.md#runfinancialquery-d365-page-link)). Deployed to DEV 2026-12-10 (X++ tests passed); a live link is not verified. The connector must be re-imported, and the agent texts do not mention the link yet. The rest below is the plan.

1. Map each dataset to a D365 page or report that shows the same data. Verify every menu item and compare figures; a page whose figures differ gets no link.
2. The D365 service builds the link for the company (X++ URL generator) and returns it with the totals. The model shows it unchanged and never builds one.
3. The user selects the link. D365 opens with their own sign-in and security.
4. Where a report cannot take filters from a link, the answer names the values to enter.

Agent reader roles do not grant access to standard D365 pages. Check each user's D365 roles before offering a link. Deep links work only for menu items that allow root navigation ([Microsoft guidance](https://learn.microsoft.com/dynamics365/fin-ops-core/dev-itpro/user-interface/create-deep-links)).

### File export (FIN-15)

**D365 side built and deployed to DEV 2026-12-14; flow and skill not built.** The author asked for report files with the company logo at low AI cost and approved data downloads; there are no report requirements yet, so the generic path comes first: any existing dataset to a file (FIN-38 to FIN-40). Saved definitions (FIN-41) wait for requirements.

| Topic | Design (proposed, **Author review**) |
|---|---|
| Principle | The AI only decides which report and format, and triggers one action. It never prints or builds the rows. The reply holds a link and a one-line summary |
| Formats | PDF, XLSX, CSV, DOCX only. When the user gives no format, the agent asks once, with these four as choices |
| Built by | D365, from the same catalogued query and security checks as the answer: request value `outputFormat` on `runFinancialQuery`. The response carries the file and the totals, not the rows |
| Content | Company logo (`finance-agent/assets/logo/fcc-logo.png`, kept as a model resource), company, as-of date, filters, definition status, generation time, rows, totals |
| Limit | 5,000 rows (the query limit is 100 per call today; file output needs a higher limit per dataset) |
| Saved by | A Power Automate flow, started by the agent, using the **user's own connection** (not the author's): D365 enforces the user's access, and the file lands in the user's OneDrive (default) or a named SharePoint folder. The flow returns the sharing link only |
| File content stays away from the model | One connector definition. In Copilot Studio the agent's `runFinancialQuery` input **outputFormat** is fixed to empty (the model cannot set it), and the agent text forbids it. Only the flow sets it |
| Report definitions (author idea 2026-12-14) | The first time a report is asked for and none matches, the agent writes a **definition**, not code: name, description, catalogued dataset and grouping, parameters with defaults, columns, title, allowed formats. D365 stores it (new table, owner, company, shared or private) and runs it from then on. A later request, with the same or other parameters, finds it by name or description and runs it: no new definition, no model output of rows. The agent can only use existing datasets and columns; a report that needs new data is a developer change. Running a definition checks the user's own access every time |
| Promotion to code (author idea 2026-12-14) | A definition that is used often, or that its owner flags, is exported as structured JSON. A workflow reads only the structured fields (never free text), writes the dataset, tests, and documents as the project rules require, and opens a pull request. A person reviews and merges; build, X++ tests, and deployment stay as they are. Nothing generated merges or deploys itself. The X++ build runs on the D365 build machine, not on a hosted runner. After the merge the definition points to the compiled dataset (**Author review:** trigger, reviewer, runner) |
| Documentation | The definition is the documentation: a "list my reports" call returns name, description, and parameters. The agent does not edit this repository; reports made at run time are not part of the project documents |
| Controls | Only the owner changes or deletes a private definition; sharing needs an approver (**Author review**); a definition cannot name a table, field, or query; names are unique per company |
| Cost | Tokens are spent on the request and the link only, not on the data |
| Needs first | The author approved downloading finance data on 2026-12-14 (data protection). The destination is the user's own OneDrive (author, 2026-12-15); a SharePoint folder only if the user names one. Arabic text in PDF is an open limit of the existing renderer |
| Reuse | `FCC_HrAgentRenderer` already builds CSV, Excel (EPPlus) and PDF (Latin text only); DOCX and a logo are new |

### Keeping files away from the model (FIN-21)

The model receives the totals, the top rows, and a link. It never receives the file or its text (such as `contentBase64`).

1. **Prove the link** in DEV: the service generates a D365 link, and it opens from the assistant window and from Teams.
2. **Save the request:** the service stores dataset, filters, user, and expiry, and returns a link filtered to that record.
3. **Download page:** a D365 page checks that the signed-in user made the request, runs the query again, and downloads the file.
4. **Agent text:** offer the link; never request or print file content.
5. **Test:** the file totals match the chat totals, another user is refused, an expired link is refused, and credits do not grow with the row count.

The HR file operations return `contentBase64` ([HR overview](../hr-agent/overview.md)). Move them to the same pattern before relying on them for large files.
