# Finance Agent: agent instructions

The single source for the Copilot Studio agent instructions. The connector path decides how paging and errors work, so the instructions come in two parts.

**To configure an agent**, paste into its **Instructions** field, in this order:

1. The [common block](../standards/agent-common-instructions.md#the-common-block). It is the same for every agent and sets the voice.
2. [`agent-texts/main.md`](agent-texts/main.md). It is the text for the connector `Finance Agent D365 Direct`, which needs the actions `getUserContext` and `runFinancialQuery`.

For the `Finance Agent Read Only` (API) connector, replace the section **Paging and errors (direct connector)** with the [API path block](#2a-api-path-block) and remove **Customer invoices (receivables)**.

The Skill and child agent texts are in [`agent-texts/`](agent-texts/), one file each. Change a text there, then paste it again. Section 3 is the plan behind the length rules and is not pasted.

**Size.** The instructions field takes about 8,000 characters, and each child agent has its own 8,000 (confirmed by the author, 2026-12-03). There is little room left: a new rule needs a cut elsewhere or a Skill.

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
| When will this be used | The agent chooses, based on description: "Purchase order lines, product receipts, pending and posted vendor invoices, invoice matching against orders and receipts, and possible duplicate invoices. Not for open balances, overdue or aging." |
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

Skill `sales-orders`. Description: "Sales orders of a period or all of them, for all customers or one, and the list of one customer's posted invoices, paid or open. Not for overdue or open totals, balances, aging or collections." Tool: `runFinancialQuery` and `getUserContext`. Needs the role **Finance Agent sales order reader** for orders and **Finance Agent receivables reader** for invoices, for the company.

**Text:** [sales-orders.md](agent-texts/sales-orders.md)

## 2I. Vendor reports Skill (draft, not tried)

Skill `vendor-reports`. Description ("When will this be used"): "Vendor aging with cash discounts, vendor transaction history and balances, and vendor payments by bank account or method of payment. Not for overdue totals or rankings, purchase orders or payment journals." Tool: `runFinancialQuery` and `getUserContext` of `Finance Agent D365 Direct`. Contract: [tool contracts](tool-contracts.md#runfinancialquery-finance-report-datasets).

**Text:** [vendor-reports.md](agent-texts/vendor-reports.md)

## 2J. Customer reports Skill (draft, not tried)

Skill `customer-reports`. Description ("When will this be used"): "Customer outstanding, overdue and not yet due balances, customer aging, open and unapplied transactions, invoice payment history, and customer receipts by bank account or method of payment. Not for sales orders or the posted invoice list." Tool: `runFinancialQuery` and `getUserContext` of `Finance Agent D365 Direct`. Contract: [tool contracts](tool-contracts.md#runfinancialquery-finance-report-datasets).

**Text:** [customer-reports.md](agent-texts/customer-reports.md)

## 2K. Bank reports Skill (draft, not tried)

Skill `bank-reports`. Description ("When will this be used"): "Total and per account bank balances, receipts and payments by method of payment for each bank, bank reconciliation status and unreconciled bank transactions. Not for vendor or customer names per payment." Tool: `runFinancialQuery` and `getUserContext` of `Finance Agent D365 Direct`. Contract: [tool contracts](tool-contracts.md#runfinancialquery-finance-report-datasets).

**Text:** [bank-reports.md](agent-texts/bank-reports.md)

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
