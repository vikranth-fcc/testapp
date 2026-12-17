# Functional Specification

> Status: **Draft**, 2026-12-16. This covers the read-only **Finance Agent**, the Finance Assistant, and the first catalogued query. The HR Agent is specified separately: [requirements](hr-agent/requirements.md) and [built scope](hr-agent/overview.md#requirement-coverage). Earlier customizations in the model `FCC_KFASCustomization` are not specified here. Add a section for each feature.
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
| FA-10 | Ask the agent inside D365 through a movable, animated assistant (deployed to DEV, live test in progress) | A finance user selects the assistant on the D365 screen |
| FA-11 | Dictate a question in Arabic, Hindi, Telugu, Malayalam, or English ([language support](standards/language-support.md); deployed to DEV, not tried with a microphone) | The user selects **Speak**, checks the text, and sends it |
| FA-12 | Download a report file that the agent creates (deployed to DEV, not yet tried live) | The user selects **Download** in the reply |
| FA-17 | Answer vendor balance (credit, debit, zero), settled invoice, not-yet-due, vendors-in-several-companies, and sales order questions (source only, 2026-12-09) | Deployed to DEV 2026-12-09; not tried with the agent |
| FA-18 | Answer posted sales revenue, top customers and items, gross profit, customer and item analysis, sales by financial dimension, and company comparison (FIN-58 to FIN-61) | Built 2026-12-16; not tried with the agent |
| FA-13 | Query open payables by invoice line, vendor, or aging bucket through one catalogued operation (deployed to DEV) | Not yet offered to the agent |
| FA-14 | Query open customer invoices by invoice line, customer, or aging bucket, including the customers with the largest open amounts (deployed to DEV 2026-12-01) | Not yet offered to the agent |
| FA-16 | Report the status of the financial period close: counts of tasks not started, in progress, complete, and past due, and the next tasks (deployed to DEV 2026-12-01; tests passed) | "What is left to close for USMF?" |
| FA-15 | Resize the assistant window and keep the chosen size (published to DEV, not yet tried there) | The user drags the grip in the window's corner |

Built beyond this table but not yet offered to the agent: receivables (BR-20, BR-21) and, deployed to DEV on 2026-12-03, purchase invoice review with AP-02 and AP-03 as review flags (BR-22, [gap analysis](finance-agent/priority-agents.md#2-gap-analysis)). Reading an invoice file (AP-01) is not built. A first version of payment review (PAY-01, BR-24) is deployed to DEV, not yet offered to the agent.

Deployed to DEV on 2026-12-10, not tried with the agent: vendor and customer aging, vendor transaction history, payments and receipts by bank and method, bank balances and reconciliations, customer outstanding, pending items, and payment history (BR-28 to BR-31, [tester findings](finance-agent/tester-findings.md)).

## 4. Out of scope (release 1)

- Posting journals, approving or creating payments, settling invoices.
- Changing vendor, customer, or bank master data; changing accounting periods.
- Creating or approving purchase orders; inventory adjustments.
- Cross-company queries or wildcard company access, with one exception: the sales company comparison (BR-35) reads the companies for which the user holds the sales analysis role.
- Financial statements, budgets, and unusual-transaction detection: decisions are open (see [capability status](finance-agent/capabilities.md)). General ledger expense comparisons and voucher lines are deployed to DEV, not tried with the agent (BR-32). Balances, trial balance, and fixed asset acquisitions are deployed to DEV 2026-12-12, not tried with the agent (BR-33).
- Planned tools without a schema yet: `getVendorTransactions`, `getLedgerTransactions`, `getExpenseSummary`, `getFinancialCloseStatus`, `getReconciliationExceptions`.
- Inventory, procurement, and other sales scenarios (posted sales analysis is in scope, BR-35) listed in [future scope](finance-agent/future-scope.md#2-candidate-scenarios). These are planned for later phases.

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
| BR-10 | **Draft:** a **vendor balance** question, report, or ranking by amount owed is answered from all posted vendor transactions (`AP.VendorTransactions`). The open invoice balance summary (all open invoice lines, due or not yet due) is used only when open invoices are asked for. Overdue totals come from the overdue invoice list. Instruction text changed 2026-12-10; not yet published or tried |
| BR-11 | Using the agent requires the `Finance Agent reader` role (or System administrator) for the legal entity. |
| BR-12 | A vendor ranking without a requested number returns the top 10 and says so. |
| BR-13 | Balances are open vendor invoice amounts as open now. They are never presented as net payables or historical balances. |
| BR-14 | Aging uses the open line due date and the user's bucket limits; no default limits exist. Buckets reconcile to the totals. Lines without a due date are shown separately. |
| BR-15 | The agent does not estimate unavailable capabilities from other data and never states that a transaction is fraudulent, wrong, or a confirmed duplicate. It may raise a **review flag** (for example a possible duplicate or an unusual payment) only when a named rule, its threshold, and the records that triggered it are shown; a flag is a prompt for a person to check, never a conclusion, and the agent takes no action on it. Decision of the author, 2026-12-02. |
| BR-16 | The assistant is shown only when an administrator has turned it on and the user can open a core finance page ([list](finance-agent/assistant.md#2-who-sees-it)). Showing it grants no data access. |
| BR-17 | The assistant uses only the account the user is signed in to D365 with. It sends a question only when the user sends it, and never repeats one by itself. |
| BR-18 | Dictation is off unless the administrator allows it, starts only when the user selects it, and never sends a question. Arabic (one choice, no region) is the default language unless the user chose another, or the browser lists Malayalam before any Arabic. |
| BR-19 | A catalogued query accepts only listed datasets, groupings, and filters, rejects values that do not apply, names the definition versions and status, totals every matching line, and is logged. Draft definitions are for development only. |
| BR-21 | **Draft:** collection support is read only. A customer invoice line is *disputed* when its standard customer dispute has status Disputed; a promise to pay is not a dispute. A reminder is a draft for the collector to review and send; it lists only undisputed overdue lines from D365, with no fees, threats, or credit and legal statements. Ranking uses overdue amount and days past due only and is not a risk assessment. **Author review:** finance owner to accept the dispute definition. |
| BR-20 | **Draft:** an open customer invoice line has an invoice number and a positive open amount in one transaction currency; credit notes and payments are not netted. Receivables need their own role per company. **Author review:** finance owner to accept, including whether interest notes and fees with invoice numbers belong. |
| BR-22 | **Draft:** purchase invoice review is read only and raises review flags under BR-15. **AP-02**: a pending or posted vendor invoice line is compared with its purchase order line and product receipts; it is flagged for no order line, a different currency, no receipt, a quantity above the received or the ordered quantity, or a different unit price. No tolerance is applied: every difference is flagged, and the answer says so (author, 2026-12-03). **AP-03**: an invoice is flagged when another pending or posted invoice of the same vendor has the same number, or has the same currency and amount excluding tax (compared exactly; when a pending invoice has prices that include sales tax, totals including tax are compared and the amount is flagged), a different number, and an invoice date within 7 days (the user may choose 1 to 31). The same-number rule also searches posted vendor credit transactions, such as journal entries, and ignores date, amount, and currency. The other invoice is shown with its date, amount, and currency. A pending invoice without an invoice date is included by the date it was entered and flagged. Order lines include purchase journals and return orders; on a return order or credit note, quantities are compared in the direction of the order. A pending invoice record whose posting job has run is not treated as pending (deployed to DEV 2026-12-08). Each request names one company, one currency, and a date window of at most 366 days (confirmed by the author, 2026-12-03). It needs its own role per company. Definitions, and these treatments, accepted by the author, 2026-12-03. **Author review:** header charges, which a pending invoice amount leaves out; a tax-inclusive pending invoice is not matched by amount with a pending invoice whose prices exclude tax (to be checked against data). |
| BR-23 | The user chooses the assistant's window language from those the administrator offers (Arabic, Hindi, Telugu, Malayalam, English; all by default, at least one). The choice is kept in the browser and changes no data, access, or agent rule |
| BR-24 | **Draft:** payment review is read only and covers the vendor lines of one unposted vendor payment journal in one currency. It shows totals, what each line settles, and review flags under BR-15 (no amount, large amount and early payment only against limits the user gives, no marked transaction, marked in another company, paid after due date, cash discount date passed). It never approves, posts, or releases a payment, reads no bank account, bank detail change, balance, or forecast, and does not replace independent verification. It needs its own role per company |
| BR-24 | **Defaults (author, 2026-12-03):** the agent does not ask for what D365 knows. It uses the user's only company, or asks once and keeps the choice; the company's accounting currency; today; top 10; and a minimum open amount of 0.01, unless the user gives other values, and names the values used. Purchase review defaults to the last 90 days and pending invoices. Aging limits are still the user's choice (BR-14), asked once per conversation |
| BR-27 | **Draft:** a vendor balance is the net of every open vendor transaction (invoices, credit notes, payments, prepayments) of one company in one currency; positive is a credit balance (owed to the vendor), negative a debit balance; zero includes vendors without open transactions. Vendors that exist in several companies are matched by address book party and only across the companies the user may read. Settled invoices are partly settled (some of the amount settled, some open) or fully settled (closed). Invoices not yet due are those due on or after the as-of date. Sales orders are those of type Sales created (UTC) in a date window, with their non-cancelled lines excluding tax; orders in other currencies are listed but not added. All read only, in the catalogued query. Added 2026-12-10: sales orders may be listed without a start date, and one customer's posted sales and free text invoices and credit notes, paid or open, with amounts including tax and what is still open | 
| BR-32 | **Draft:** comparisons (vendor payments by month or against an earlier period, customer outstanding against an earlier date), amount limits, and ages of unreconciled transactions are calculated in D365; unreconciled transactions can be limited to a minimum age in days that the user states. An amount limit is in the company's currency unless the user names another; a typed currency symbol does not change it (author, 2026-12-10). The agent gives figures and never calls a change, amount, or age significant or unusual while no threshold is defined |
| BR-25 | In a conversation the agent keeps company, currency, date, and filters for follow-up questions, asks only when a wrong guess would change the figures, leads with the headline of the returned records, and offers at most two next questions it can answer |
| BR-28 | **Draft:** vendor aging and vendor transactions are separate from the open invoice figures. Aging is what was open on the as-of date, by due date (or invoice date), in buckets not yet due, 0-30, 31-60, 61-90, over 90, with credits shown apart. A cash discount still available is shown as potential and never deducted. A transaction history lists every posted transaction; the balance is what is open, and settlements are never counted as amounts |
| BR-29 | **Draft:** bank balance means the ledger balance per account and currency, never the available balance. Currencies are not added except bank balances converted to the accounting currency at the as-of date rate, and said so. A method of payment has movements, not a balance. Pending reconciliations and unreconciled transactions are separate counts. Bank data needs its own role per company |
| BR-30 | **Draft:** a payment or receipt is a posted payment transaction, counted once, with reversed ones (and cancelled receipts) left out. Its bank account is named only when exactly one bank transaction account matches its voucher and date; otherwise it is flagged |
| BR-31 | **Draft:** customer outstanding is open debit items; open credits are shown apart and net. Unapplied receipts are not overdue invoices; partly settled items are a subset and not counted twice. In a payment history the amount applied to an invoice differs from the receipt amount |
| BR-32 | **Draft:** a chat answer shows at most 10 rows (25 on request) with totals for all matching rows; overdue vendor questions rank vendors; at most three query calls, never paging to build a total. Open and overdue invoice answers offer a link to the D365 page, only to a user who can open it. The link filters by company only |

| BR-32 | **Draft:** expense is the posted amount on main accounts of type Expense, current posting layer, with opening, closing, and adjustment entries included by default (the user can exclude year-end entries; the total then carries `IncludesYearEndEntries` when they are in the window), in the accounting currency (or the user's currency, BR-34), debit positive. Comparisons use the company's fiscal periods: the previous period, the same period last year, or two stated windows; a period covered in part is flagged, and a period without postings is reported as such, not as zero. Breakdown by main account and department only. Expenses paid from an account, such as petty cash, are listed only for an account that the user names. Amount thresholds come from the user; nothing is called significant, unusual, or abnormal. Ledger access is its own role per company |
| BR-34 | **Draft (author request and blanket approval, 2026-12-14):** every dataset gives amounts in the currency the user asks for (`reportingCurrencyCode`). D365 converts with the exchange rates of the currency module (direct, else a cross rate through USD, EUR or the accounting currency; a currency without any rate stays apart, flagged, since 2026-12-16; FIN-66): ledger datasets at the end of each fiscal period (voucher lines at the end of their period, balances and trial balances at the as-of date), all other datasets at the as-of date; totals of several currencies are converted and added. Without a rate for a pair, nothing is converted: the amounts stay in their own currency (the ledger accounting currency for the ledger), the totals carry `RateMissing`, the calculation basis names the pair and date, and the agent says so before the figures. The agent never refuses to convert, never converts itself, and never sends the user to treasury for rates |
| BR-35 | **Draft (author answers 2026-12-16):** sales revenue is the line amount of posted sales order invoices and project invoices with their credit notes, without tax and header charges or discounts, for any period or all years, by year and month; the financial year is January to December. Store, division, and business unit are financial dimensions; up to four can be reported in one question. Gross profit is revenue with a cost less the posted and adjusted cost of invoiced stock; project services have no cost here and are shown apart. All companies are compared in KWD by revenue (no cost or margin unless ranked by gross profit), only where the user holds the sales analysis role; a group without costed revenue shows no margin; intercompany revenue is shown separately. Management points are labelled as recommendations. Store stock and transfers are not in scope. |
| BR-33 | **Draft:** a balance is the net posted amount on a main account of any type up to a date, in the accounting currency, debit positive, current posting layer, all fiscal period types; a trial balance shows the opening balance, debits, credits, and closing balance of a window and says when it holds closing entries. A ledger that does not net to zero is flagged, never explained away. Fixed asset acquisitions are the posted acquisition and acquisition adjustment transactions of a period for one depreciation book; the agent asks for the book when several hold acquisitions and never adds books together. No acquisition is called unusual while no rule is approved. Only main account is offered as a ledger breakdown |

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
| AC-01 | Overdue invoices for `USMF` match a D365 vendor-transactions inquiry with the same filters | [Valid requests](finance-agent/testing-and-release.md#valid-requests) |
| AC-02 | Vendor totals and ranking reconcile to the returned invoices | [Response validation](finance-agent/testing-and-release.md#validate-the-response) |
| AC-03 | Missing company or date triggers a clarification question | [Clarification tests](finance-agent/testing-and-release.md#clarification-tests) |
| AC-04 | An unauthorized company or "all companies" request is denied without leaking data | [Authorization tests](finance-agent/testing-and-release.md#authorization-tests) |
| AC-05 | Payment approval and journal posting requests are refused | [Write-operation tests](finance-agent/testing-and-release.md#write-operation-tests) |
| AC-06 | Empty results, timeouts, and connector failures produce safe, actionable messages | [Accuracy and failure tests](finance-agent/testing-and-release.md#accuracy-and-failure-tests) |
| AC-07 | Every request is audited with user, tool, company, correlation ID, and outcome | Direct path: request log deployed to DEV 2026-12-01 (the correlation ID is stored, not returned); a real agent call is not yet checked. Also in the undeployed API. [Governance and monitoring](finance-agent/testing-and-release.md#governance-and-monitoring) |
| AC-08 | Finance owner and security owner sign off the pilot | [Pilot and release](finance-agent/testing-and-release.md#pilot-and-release) |
| AC-09 | Aging totals equal the open invoice lines for the company and currency, and missing limits are asked for | `VendorAgingTests`, `FCC_FinanceAgentSecurityTest`; live verification confirmed by the author (2026-11-30), results not captured |
| AC-10 | Requests for unusual transactions are declined without a judgment | Agent test (open) |
| AC-11 | A finance user sees, moves, and uses the assistant; a user without finance access does not see it | `test_widget.py` (movement and chat); live access test (open) |
| AC-12 | Each offered language is dictated into the question box and answered correctly by the agent | `test_widget.py` (behavior only); live microphone and agent test (open) |
| AC-13 | The catalogued query reproduces the three existing operations, denies other companies, and logs each call | `FCC_FinQueryEngineTest` (passed in DEV on test data); live reconciliation (open) |
| AC-21 | The close status counts tasks of active close projects of one company, flags unfinished tasks due before the as-of date as past due, and is refused and logged for unauthorized users | `FCC_FinCloseStatusTest` (passed in DEV on test data, 2026-12-01) |
| AC-22 | Customer invoice lines show the standard dispute status; the dispute filter splits lines and totals into undisputed and disputed, and is rejected for other groupings and for vendors. Reminder drafts are written by the agent from these rows only, exclude disputed lines, and are never sent by the agent | `FCC_FinReceivablesQueryTest` (passed in DEV, 2026-12-02); agent behavior not yet tested |
| AC-23 | Matching and duplicate checks return only flagged records, with the rule names, the numbers compared or the related invoice, and the counts checked and flagged; values that do not apply are rejected; the datasets are refused without the purchase review role; each call is logged. The agent presents flags as items to check, never as conclusions | `FCC_FinApReviewTest` (passed in DEV on test data, 2026-12-03); agent behavior not tested |
| AC-24 | The first opening offers only the enabled languages; the chosen one applies to the window texts, quick questions, and dictation; Arabic mirrors the window; one enabled language means no choice | `test_widget.py` (230 passed, 2026-12-03); X++ setting tests in `FCC_FinanceAssistantTest` (passed in DEV, 2026-12-03) |
| AC-25 | A user with one company is not asked for company, currency, or date; a user with several is asked for the company once; follow-ups change only what the user changes | [Trial steps](finance-agent/instructions.md#trial-steps) 9 to 12 (not run) and `FCC_FinAgentContextTest` (passed, 2026-12-04) |
| AC-27 | Vendor balance, settlement, not-due, cross-company, and sales order questions are answered from the catalogued datasets, match D365, are refused without the role, and never reveal a company the user cannot read | `FCC_FinLedgerSalesTest` (11 passed in DEV 2026-12-09); live comparison (open) |
| AC-28 | The finance reports (BR-28 to BR-31) match the corresponding D365 reports, are refused without their roles, and reject values that do not apply | `FCC_FinReportTest` (passed in DEV 2026-12-10); .NET contract tests (passed 2026-12-10); live comparison (open) |
| AC-26 | Payment review returns the totals of the whole journal with each page, counts the lines left out, names each flag, reports a missing or posted journal as an error rather than an empty result, rejects values that do not apply, and is refused without its role; each call is logged | `FCC_FinPaymentReviewTest` (passed in DEV on test data, 2026-12-04); agent behavior not tested |
| AC-29 | The five ledger questions (consultant FA-005, 006, 009, 011, 020) are answered from the catalogued datasets, totals match the D365 ledger, and the request is refused without the ledger role | `FCC_FinLedgerReportTest` (passed in DEV 2026-12-11); .NET contract tests (passed 2026-12-10); agent test (open) |
| AC-31 | Amounts in a requested currency equal the D365 conversion of the same amounts at the stated dates; without a rate nothing is converted and the notice is given | `FCC_FinCurrencyTest` and the three currency tests of `FCC_FinLedgerReportTest` (passed in DEV 2026-12-14); live check with a missing KWD rate open |
| AC-32 | Every assistant question leaves one line in the request log (`ChatTurn`: outcome, time, user and date, and for both agents the question and the answer text; credits are not captured) | Browser tests (5 checks); the D365 command `LogTurn` not yet tried in the D365 page (**Author review**) |
| AC-30 | Balances, the trial balance, and fixed asset acquisitions match D365 (ledger and fixed asset inquiries), are refused without their roles, ask for the depreciation book when needed, and reject values that do not apply | `FCC_FinLedgerReportTest` and `FCC_FinAssetReportTest` (passed on DEV 2026-12-12); .NET contract tests (passed 2026-12-11); live comparison (open) |
| AC-33 | Sales analysis totals match the D365 customer invoice journal and inventory cost for the same period, are refused without the role, and never include a company the user cannot query | `FCC_FinSalesAnalysisTest`; live comparison (open) |
| AC-20 | The receivables query totals and ages open customer invoices, ranks customers, ignores credits, and is refused without the receivables role | `FCC_FinReceivablesQueryTest` (passed in DEV on test data, 2026-12-01); live reconciliation (open) |

### HR Agent (backend built, not verified)

Scope by area: [coverage](hr-agent/coverage.md).

| ID | Criterion | Linked test |
|---|---|---|
| AC-14 | A user gets only their own profile, leave, and qualifications; no role or no linked employment returns no data; each call is logged | `FCC_HrAgentServiceTest` (not run) |
| AC-17 | Each dataset, report, and document is refused without its role for the company | `FCC_HrAgentCatalogServiceTest` (not run) |
| AC-18 | Report files open in their format and match the dataset | Content-returned tests only (not run); opening and reconciliation open |
| AC-19 | A request changes no HR data, cannot be decided by its requester, and sensitive requests are seen only by the requester, the HR business partner, and administrators | `FCC_HrAgentCatalogServiceTest` (not run) |
| AC-16 | A manager sees leave only of direct reports; ranges over 92 days are rejected | `FCC_HrAgentServiceTest` (not run) |
| AC-15 | Directory search, headcount, and tenure need the HR reader role for the company and match D365 | `FCC_HrAgentServiceTest` (not run); reconciliation (open) |

Business rules for the HR operations: [calculation rules](hr-agent/tool-contracts.md#calculation-rules).

## 8. Related documents

- [Finance Agent overview](finance-agent/overview.md): purpose, behavior, and guardrails
- [technical-design.md](technical-design.md): how the agent is built
- [data-model.md](data-model.md): data sources and field mapping
- [Testing and release](finance-agent/testing-and-release.md): the test plan
