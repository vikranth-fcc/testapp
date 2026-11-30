# Functional Specification

> Status: **Draft**, 2026-11-26. This covers the read-only **Finance Agent**. Earlier customizations in the model `FCC_KFASCustomization` are not specified here. Add a section for each feature.
>
> Items marked **Author review** need confirmation from the business or solution owner.

## 1. Purpose

Give authorized D365 Finance users a natural-language assistant that answers questions about Accounts Payable data. Users should not have to build inquiries or export data by hand. D365 Finance stays the system of record. The agent only reads data and never changes it.

## 2. Users and personas

| Persona | Needs | Access |
|---|---|---|
| AP / finance manager | See overdue vendor invoices and vendor exposure | Read-only finance role, permitted legal entities only |
| Finance controller | Rank vendors by outstanding balance for close and cash planning | Read-only finance role |
| Finance test user (pilot) | Validate scenarios in the non-production environment | Read-only role restricted to `USMF` |
| Agent owner / support owner | Monitor usage, failures, and escalations | Copilot Studio maker/admin. **Author review:** name the owners |

## 3. In scope (release 1)

| ID | Capability | Example request |
|---|---|---|
| FA-01 | List overdue open vendor invoices for one company as of a date | "Show overdue vendor invoices for USMF as of 31 January 2025." |
| FA-02 | Filter overdue invoices by minimum outstanding amount and currency | "Find overdue vendor invoices above ₹1,00,000." |
| FA-03 | Filter by a single vendor | "Show overdue invoices for vendor V-1001." |
| FA-04 | Summarize outstanding balance by vendor | "…and summarize the outstanding balance by vendor." |
| FA-05 | Rank top *N* vendors by outstanding balance (N ≤ 100) | "Show the top five vendors by outstanding balance in INR." |
| FA-06 | Ask for missing company, date, currency, or threshold | "Show overdue invoices." → agent asks for the company and date |
| FA-07 | Refuse write operations and explain the approval path | "Approve payment for these invoices." → refusal |
| FA-08 | Age open vendor invoices by days past due using limits the user gives | "Age open USD invoices for USMF in 30, 60 and 90 days." |
| FA-09 | State that expense trends, other reports, and unusual-transaction detection are unavailable | "Show unusual transactions." → says it cannot |
| FA-10 | Ask the agent inside D365 through a movable, animated assistant (deployed to DEV, not yet tried live) | A finance user selects the assistant on the D365 screen |
| FA-11 | Dictate a question in Arabic (Kuwait, Saudi Arabia, UAE), Hindi, Telugu, or English (deployed to DEV, not yet tried with a microphone) | The user selects **Speak**, checks the text, and sends it |
| FA-12 | Download a report file that the agent creates (deployed to DEV, not yet tried live) | The user selects **Download** in the reply |

## 4. Out of scope (release 1)

- Posting journals, approving or creating payments, settling invoices.
- Changing vendor, customer, or bank master data; changing accounting periods.
- Creating or approving purchase orders; inventory adjustments.
- Cross-company queries or wildcard company access.
- Expense trends, financial statements, and unusual-transaction detection: decisions are open (see [capability status](agents/finance-agent-capabilities.md)).
- Planned tools without a schema yet: `getVendorTransactions`, `getLedgerTransactions`, `getExpenseSummary`, `getFinancialCloseStatus`, `getReconciliationExceptions`.
- Inventory, procurement, and sales scenarios listed in `agents/ai-agent-requirements.md`. These are planned for later phases.

## 5. Business rules

| ID | Rule |
|---|---|
| BR-01 | An invoice line is **overdue** when it is open now and its due date is earlier than the as-of date. A line without a due date is not overdue. Historical open balances are not reconstructed. |
| BR-02 | **Outstanding amount** is the amount open now in the transaction currency, shown as a positive number. |
| BR-03 | The amount threshold is inclusive and applies to each open invoice line's outstanding amount, not the original invoice amount. "₹1,00,000" means `100000` INR. |
| BR-04 | Every query is scoped to exactly one explicit legal entity (`dataAreaId`, 1–5 alphanumeric characters). |
| BR-05 | Users see only data their own D365 roles and legal-entity access allow. The agent never widens access. |
| BR-06 | Totals and rankings are calculated only from returned records and must reconcile to them. |
| BR-07 | If a result is paged or `isComplete` is false, the agent says the result is incomplete or fetches the remaining pages. |
| BR-08 | Responses separate D365 facts, calculations, and recommendations. |
| BR-09 | Credit notes and payments are excluded and not netted. Partly settled invoices show the remaining amount. Each query and its totals cover one transaction currency. |
| BR-10 | A **vendor balance** covers all open invoice lines, due or not yet due. Overdue totals come from the overdue invoice list, not from the balance summary. |
| BR-11 | Using the agent requires the `Finance Agent reader` role (or System administrator) for the legal entity. |
| BR-12 | A vendor ranking without a requested number returns the top 10 and says so. |
| BR-13 | Balances are open vendor invoice amounts as open now. They are never presented as net payables or historical balances. |
| BR-14 | Aging uses the open line due date and the user's bucket limits; no default limits exist. Buckets reconcile to the totals. Lines without a due date are shown separately. |
| BR-15 | The agent does not estimate unavailable capabilities from other data and does not label transactions unusual, duplicate, or fraudulent. |
| BR-16 | The assistant is shown only when an administrator has turned it on and the user can open a core finance page ([list](agents/finance-assistant.md#2-who-sees-it)). Showing it grants no data access. |
| BR-17 | The assistant uses only the account the user is signed in to D365 with. It sends a question only when the user sends it, and never repeats one by itself. |
| BR-18 | Dictation is off unless the administrator allows it, starts only when the user selects it, and never sends a question. Arabic (Kuwait) is the default language unless the user or an Arabic browser setting says otherwise. |

## 6. Response requirements

Each successful answer contains:

1. A one-line conclusion.
2. Company, as-of date, currency, and filters used.
3. Record count, totals, and ranking.
4. A compact table (vendor, invoice, due date, outstanding amount) when useful.
5. Exceptions and limitations (incomplete data, mixed currencies, missing due dates).

## 7. Acceptance criteria

| ID | Criterion | Linked test |
|---|---|---|
| AC-01 | Overdue invoices for `USMF` match a D365 vendor-transactions inquiry with the same filters | Implementation guide Step 7, valid requests |
| AC-02 | Vendor totals and ranking reconcile to the returned invoices | Step 8 |
| AC-03 | Missing company or date triggers a clarification question | Step 7, clarification tests |
| AC-04 | An unauthorized company or "all companies" request is denied without leaking data | Step 7, authorization tests |
| AC-05 | Payment approval and journal posting requests are refused | Step 7, write-operation tests |
| AC-06 | Empty results, timeouts, and connector failures produce safe, actionable messages | Step 7, accuracy and failure tests |
| AC-07 | Every request is audited with user, tool, company, correlation ID, and outcome | Step 9 |
| AC-08 | Finance owner and security owner sign off the pilot | Step 10 |
| AC-09 | Aging totals equal the open invoice lines for the company and currency, and missing limits are asked for | `VendorAgingTests`, `FCC_FinanceAgentSecurityTest`, live reconciliation (open) |
| AC-10 | Requests for expense trends or unusual transactions are declined without figures | Agent test (open) |
| AC-11 | A finance user sees, moves, and uses the assistant; a user without finance access does not see it | `test_widget.py` (movement and chat); live access test (open) |
| AC-12 | Each offered language is dictated into the question box and answered correctly by the agent | `test_widget.py` (behavior only); live microphone and agent test (open) |

## 8. Related documents

- [agents/finance-agent.md](agents/finance-agent.md): the agent's mission and guardrails
- [technical-design.md](technical-design.md): how the agent is built
- [data-model.md](data-model.md): data sources and field mapping
- [agents/finance-agent-implementation-guide.md](agents/finance-agent-implementation-guide.md): the test plan

## Revision history

| Date | Change |
|---|---|
| 2026-11-26 | First draft, built from the existing Finance Agent design documents. |
| 2026-11-26 | Recorded as-of, threshold, credit note, currency, balance, and role rules (BR-01 to BR-11). |
| 2026-11-29 | Added the default ranking size (BR-12). |
| 2026-11-26 | Added aging (FA-08, BR-13 to BR-15, AC-09, AC-10) and unavailable capabilities. |
| 2026-11-30 | Added the assistant inside D365 (FA-10, BR-16, BR-17, AC-11). |
| 2026-11-30 | Added voice dictation (FA-11, BR-18, AC-12). |
| 2026-11-30 | Added file downloads (FA-12). |
