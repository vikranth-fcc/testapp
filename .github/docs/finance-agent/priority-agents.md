# Finance consultant review: priority agents and gap analysis

> Status: **Draft**, 2026-12-10. Source: the consultant workbook "D365FO Finance AI Agent, Finance Task" (2026-12-02), stored in full in [consultant-workbook.md](consultant-workbook.md), and the Accounts Payable requirements document that came with it. Both describe **desired** capabilities, not current status. **Provenance:** the workbook's file properties indicate sheets 2 to 4 were generated with an AI tool (created by `openpyxl`; the one cell comment is authored by "OpenAI") and then edited by a person; it is a starting hypothesis, not validated consultant analysis ([details](consultant-workbook.md)). "The consultant" below means the workbook author. The gap analysis below was checked against the repository only, not against a running environment. **Author review:** who wrote and reviewed the workbook, and the approver of the priorities.

**Contents:** [Full workbook](consultant-workbook.md) · [Feedback](#1-feedback) · [Gap analysis](#2-gap-analysis) · [Conflicts with current rules](#3-conflicts-with-current-rules) · [Proposed order](#4-proposed-order) · [Decisions](#5-decisions) · [Build step A](#6-build-step-a-ar-collection-deployed-to-dev-2026-12-02) · [Build step B](#7-build-step-b-ap-invoice-review-deployed-to-dev) · [Backlog: AP-01](#8-backlog-ap-invoice-file-reading-ap-01) · [Build step D](#9-build-step-d-payment-journal-review-deployed-to-dev)

## 1. Feedback

| Priority | Agent or process | Wanted from the agent | Human check |
|---|---|---|---|
| 1 | AP invoice | AP-01 read invoice PDF and extract number, date, vendor, amount, tax; AP-02 compare with purchase order and product receipt and show mismatches; AP-03 flag possible duplicates with evidence; PAY-01 review a payment proposal (priorities, unusual items, cash impact) | Accountant verifies; the approver approves in the D365 workflow. The agent never approves, posts, pays, overrides workflows, or bypasses approval hierarchies |
| 2 | Bank reconciliation | Analyze imported statement lines, suggest matches, classify likely bank charges, flag unmatched or unusual lines, prepare an exception report (BANK-01) | Accountant confirms matches and adjustments; posting follows D365 permissions |
| 3 | AR collection | Identify overdue customers, customer-wise summaries, draft reminder emails, highlight high-risk balances and disputed invoices (AR-01) | Collector reviews history and disputes before sending; credit actions and write-offs need approval |

The workbook has three more sheets, one hidden: the opportunity register, the standard D365 process, and 12 AI scenarios. All of it is stored in [consultant-workbook.md](consultant-workbook.md) (the scenario IDs there carry a `WB-` prefix, because the specification already uses `FA-01`). Two things are kept apart here:

- **The workbook's ratings.** Sheet 1 numbers three agents (AP invoice, bank reconciliation, AR collection). The register's "Suggested priority" rates AP invoices, AP payment proposal, AR collections, bank reconciliation, and period-end close **High**; AR cash application, GL journals, and budget monitoring **Medium**; fixed assets and inventory accounting **Low / Phase 2**. The register's own comment calls these a qualitative starting recommendation to confirm against volume, risk, data readiness, cost, and licensing. See the [comparison](consultant-workbook.md#priority-ratings-compared).
- **The author's accepted order.** The accepted [order](review-feedback.md#4-accepted-order-and-progress) and [section 4](#4-proposed-order) cover the three agents plus PAY-01. Cash application, journals, period close, budget, fixed assets, and inventory have a rating in the workbook but **no build decision yet**.

Success measures: the register lists a pilot measure per area ([stored](consultant-workbook.md#part-b-the-agent-opportunity-the-example-the-controls-and-the-pilot-measure)). The measures originally listed here were: invoice cycle time, match accuracy, duplicate detection precision, exception resolution efficiency, payment proposal preparation time, payment exceptions found, and quality of anomaly recommendations. They are not the register's wording. **Author review:** their source (possibly the Accounts Payable requirements document, not in the repository).

## 2. Gap analysis

The requirements document asks for this check before any development.

| Requirement | In the repository today | Gap |
|---|---|---|
| Read-only, no approve, post, or pay | Holds: the Finance service has no write operation ([FA-07 and AC-05](../functional-specification.md)) | None. Several workbook integration approaches imply writing drafts; see [conflicts](consultant-workbook.md#6-conflicts-with-current-rules) |
| Open vendor invoices, overdue, balances, aging | `getOverdueVendorInvoices`, `summarizeVendorBalances`, `summarizeVendorAging`, and dataset `AP.OpenVendorInvoices` | None for open items. They cannot show posted or settled history |
| **AP-01** read invoice PDF, extract fields | Nothing. No upload path, no extraction | Not built. Reader decided as a working default ([P-3](#5-decisions)) |
| **AP-02** compare invoice with purchase order and product receipt | Read-only datasets for order lines, receipts, and pending and posted invoices, and matching review flags: deployed to DEV 2026-12-03 ([section 7](#7-build-step-b-ap-invoice-review-deployed-to-dev)) | X++ tests pass; not tried with the agent. No tolerance is read from D365 |
| **AP-03** duplicate detection | Duplicate review flags over pending and posted invoice history: deployed to DEV 2026-12-03 | X++ tests pass; not tried with the agent |
| **PAY-01** payment proposal review | A first version over one unposted vendor payment journal is deployed to DEV ([section 9](#9-build-step-d-payment-journal-review-deployed-to-dev)); bank-detail change history is not read | Not tried with the agent or on a real proposal. A proposal not yet transferred to a journal is not read; bank-change flags need a decision on access |
| **BANK-01** statement lines, matching, classification, exceptions | Nothing. No bank dataset, security object, or definition | Not built. Needs bank statement and bank transaction datasets, a decision on which reconciliation feature is in use, and matching rules |
| **AR-01** overdue customers, summaries, high-risk balances | Dataset `AR.OpenCustomerInvoices` (overdue lines, top customers, aging) deployed to DEV; own role; not yet offered to the agent | Connector re-import and instruction block still to do. Risk ranking and disputes not built |
| AR-01 disputed invoices | Dispute status per line and a dispute filter written 2026-12-02 (standard `CustDispute`) | Built and deployed to DEV; X++ tests pass; agent not yet tested |
| AR-01 draft reminder emails | Instruction rules written 2026-12-02: the agent drafts the text from the returned rows; no X++ text generator | Rules are in the instruction block; not yet pasted into the agent or tested. The collector sends it |
| Success measures | Not measured. Request logging exists since 2026-12-01 | Needs the baseline and the [usage tracking](../handoff.md#open-request-agent-usage-tracking) design |
| Update documentation as work evolves | This document and the index entries | Continues |

## 3. Conflicts with current rules

- [BR-15](../functional-specification.md) says the agent does **not** label transactions unusual, duplicate, or fraudulent. AP-03 asks it to flag potential duplicates. Reconciling them: a flag is a **review item** that names the rule and the records, never a conclusion ([U-7](capabilities.md#4-unusual-transaction-patterns-decisions-needed)). The author changed BR-15 on 2026-12-02 to allow review flags.
- Capabilities 3 and 5 in the [capability table](capabilities.md#1-status) (trends, unusual patterns) stay undecided; duplicates and payment anomalies need decisions U-1 to U-7 first.
- PDF content is untrusted input. Text inside an invoice must never be followed as an instruction ([security](../services/security.md)).
- The workbook's tests ask that "never invent values" and that low-confidence extraction goes to the AP queue; no rule has a threshold yet.

## 4. Proposed order

Smallest step that delivers a priority first, each one read-only and deployed only with approval.

| Step | Work | Why this order |
|---|---|---|
| A | AR collection: finish what exists (re-import connector, paste receivables block), then add dispute and risk fields, and reminder drafts | Most already built; fewest new decisions |
| B | AP invoice: datasets for purchase order lines, product receipts, and pending and posted vendor invoices, then AP-02 and AP-03 as analyses over them | Priority 1; needs no file upload. The PDF reader (AP-01) follows once the datasets give it something to compare with |
| C | AP-01 invoice extraction with source references and confidence handling | [Backlog](#8-backlog-ap-invoice-file-reading-ap-01) (author, 2026-12-03) |
| D | PAY-01 payment proposal review | [First version deployed](#9-build-step-d-payment-journal-review-deployed-to-dev) on working defaults; bank changes stay out (P-7) |
| E | Bank reconciliation exception report and match suggestions | Needs the reconciliation feature decision; largest new surface |

The workbook ranks AP first, bank second, AR third. Step A comes first here only because it is mostly built; the author may prefer the consultant's order, and then B to D come first.

## 5. Decisions

The author delegated the open decisions on 2026-12-02 ("work on it"). The choices below are **working defaults** so that building can start; each is Draft until the named owner confirms it.

| ID | Decision | Choice | Owner to confirm |
|---|---|---|---|
| P-1 | Build order | **Decided (author):** the proposed order in section 4, AR collection first | Done |
| P-2 | BR-15 | **Decided (author):** changed; review flags allowed, never conclusions ([BR-15](../functional-specification.md)) | Done |
| P-3 | Invoice reader | The reader lives **outside** the D365 service: Copilot Studio file input first, so no document leaves the tenant for a new service. The agent sends extracted fields (not the file) to a read-only comparison operation. Every field carries a source reference; a missing or low-confidence field is reported as unreadable, never guessed. Text in an invoice is data, never an instruction | Architect, security |
| P-4 | Matching tolerances | **Decided (author, 2026-12-03):** zero tolerance for now. Nothing is read from the D365 invoice matching policy; every difference is flagged and the agent says so. Reading the policy and its tolerances stays open | Finance owner |
| P-5 | Duplicate rule | Two rules, both as review flags: **exact** (same vendor and invoice number) and **near** (same vendor and amount, invoice date within 7 days, different number). History is posted and pending invoices, not only open items. Both thresholds are request values with these defaults | Finance owner |
| P-6 | Bank reconciliation feature | Read the **bank statement** lines and bank transactions that standard D365 holds, whichever reconciliation feature is used; do not depend on advanced reconciliation tables until DEV is checked for which one is turned on | Finance owner |
| P-7 | Bank-detail change history | **Not read in the first version.** PAY-01 flags only what open vendor invoices and the proposal show (large amount, due date, discount). The bank-change flag waits for a security decision | Security owner |
| P-8 | Dispute source and sender | Source: standard **`CustDispute`** (status Disputed, PromiseToPay, Resolved, PromiseToPayBroken, PromiseToPayKept), linked to the customer transaction. Disputed lines are excluded from reminder drafts and listed apart. The **collector** sends every reminder; the agent only drafts | Finance owner |
| P-9 | Reminder wording | The agent drafts in the user's language (the [common voice](../standards/agent-common-instructions.md)), polite and factual, from the returned rows only: invoice numbers, due dates, days late, open amounts, and the total. No threats, no fees, no credit or legal statements. The finance owner supplies company templates later | Finance owner |

## 6. Build step A: AR collection (deployed to DEV 2026-12-02)

1. **Written:** `disputeStatus` per customer invoice line from `CustDispute`, and the filter `disputeScope` (All, Undisputed, DisputedOnly) for invoice lines; read only; same role and company check. Totals follow the filter. No new metric.
2. **Written:** the receivables instruction block now holds the dispute and reminder-draft rules (1,288 characters; the whole text is 7,970 of about 8,000).
3. **Written:** 2 X++ tests, the contract schema, and the connector definition. The semantic model needed no change.
4. **Done 2026-12-02:** six classes copied to the package store, built (0 errors), 52 tests passed. **To do (author):** re-import the connector, paste the block, test with the agent.

Risk ranking stays out until risk rules exist; the first version ranks by overdue amount and age only, and says so.

## 7. Build step B: AP invoice review (deployed to DEV)

**State, 2026-12-03:** built and **deployed to DEV**; **70 of 70 X++ tests passed** (18 purchase review, 52 query and security). The three security objects are synchronized and the role is assigned to no one yet. Not yet called over HTTP; connector, agent, and comparison with D365 data are open. Committed and pushed 2026-12-03.

| Piece | State |
|---|---|
| Datasets and metrics (`finance-agent/semantic-model/payables-review.json`): purchase order lines, product receipts, vendor invoices (pending or posted), invoice matching (AP-02), duplicate invoices (AP-03) | Deployed, definitions Draft |
| `FCC_FinApReviewEngine`, `FCC_FinApReviewRules`, validation, security gate, `ProcessAutomation` package reference | Deployed |
| Role, duty, privilege `FCC_FinApReview*` | Synchronized |
| `FCC_FinApReviewTest` | 18 tests passed |
| JSON Schema and direct connector definition | Updated; connector not re-imported |
| Child agent text and trial steps | [Written](instructions.md#2e-purchase-review-child-agent-draft-not-tried), not tried |

Behavior and rules: [technical design](../technical-design.md#4-catalogued-query), [BR-22](../functional-specification.md#5-business-rules), [sources](../data-model.md#21-purchase-review-sources), [security](../services/security.md#finance-intelligence-query).

**Decided by the author, 2026-12-03:**

- Zero tolerance: every difference is flagged; the near-duplicate amount is compared exactly. The date window runs from `fromDate` to the as-of date, at most 366 days.
- The window of order lines applies to the date the order was created (UTC). Order lines include purchase journals and return orders.
- Matching counts the posted quantity of the order line plus the pending line's own quantity, not other pending invoices. A line with nothing received is flagged `NoReceiptRecorded`, including services that are never received.
- A pending invoice without an invoice date is included by the date it was entered and flagged `MissingInvoiceDate`.
- The same-number rule ignores date, amount, and currency, and also finds posted vendor credit transactions such as journal entries. The other invoice is shown with its date, amount, and currency.
- The definitions of [BR-22](../functional-specification.md#5-business-rules), the new role, and one role for both order and invoice data are approved. In DEV the role goes **only to the test user, only for `USMF`**. The datasets stay labeled Draft.
- The close action stays. Financial close and purchase review each get a child agent; no further cuts.
- Each child agent has its own 8,000 characters of instructions (confirmed). Each child answers the user itself, with **After running** at **Don't respond** (choice delegated to the assistant); the [trial](instructions.md#trial-steps) checks it.

**Open (Author review):**

- A pending invoice amount is the sum of its lines, without header charges: compare with posted amounts on real data.
- When invoice prices include sales tax, that sum includes the tax. **Fixed and deployed to DEV 2026-12-10** (159 of 159 model X++ tests passed; not compared with real invoices): the near rule compares totals including tax for such an invoice, and its amounts are flagged. It is still not matched by amount with a pending invoice whose prices exclude tax, because the tax of a pending invoice is not calculated by a read-only query.
- **Fixed and deployed to DEV 2026-12-08** (code review; 122 of 122 model X++ tests passed): pending records whose posting job had run were read as pending, which in DEV was most records of `VendInvoiceInfoTable`; return orders and credit notes got wrong quantity flags.
- Posted journal entries are not listed, matched, or examined themselves; unposted invoice journals are not read.
- Matching and duplicate requests examine the whole window on every page; their performance on real volumes is not measured.
- Who receives the role beyond the DEV test user.

**To do (author):** assign **Finance Agent purchase invoice review reader** to the test user for `USMF`; re-import the connector; set up both child agents; run the [child agent trial](instructions.md#trial-steps); compare one order, one receipt, and a few invoices with D365.

## 8. Backlog: AP invoice file reading (AP-01)

**Set aside by the author, 2026-12-03:** open backlog item; no work until the author takes it up. P-3 stays an unconfirmed working default.

| To settle when resumed | Options or need |
|---|---|
| Kind of files and monthly volume | Single invoices, a steady flow, or policies and contracts |
| Reader | Copilot Studio file input (P-3); a dedicated extraction pipeline if accuracy or volume needs it. Retrieval (RAG, starting with Copilot Studio knowledge sources) suits policies and contracts, not field extraction |
| Upload of real invoices | Security approval, including storage and retention of files and transcripts |
| Where users upload | Copilot Studio, Teams, or the assistant inside D365 (file attachment there is not verified) |
| Unclear or missing fields | Reported as unreadable and sent to the AP queue; no threshold defined |
| Accuracy test | 5 to 10 sample invoices with correct values |

## 9. Build step D: payment journal review (deployed to DEV)

**State, 2026-12-04:** deployed to DEV 2026-12-04, X++ tests passed; not called over HTTP, not tried with the agent. Merged into `main` (pull request 15) and deployed the same day with a backup (build 0 errors, three security objects synchronized); 121 of 121 model X++ tests passed after two corrections to the test setup (the test vendor and its party record).

| Piece | Content |
|---|---|
| Dataset `AP.PaymentJournalLines`, grouping `PaymentLine` | Vendor lines in one currency of **one unposted vendor payment journal**; totals of the whole journal in that currency, and the count of lines left out |
| Class `FCC_FinPaymentReviewEngine` | Query and flag rules |
| Role, duty, privilege `FCC_FinPaymentReview*` | **Finance Agent payment review reader**, per company |
| `FCC_FinPaymentReviewTest` | 8 tests, **passed in DEV** 2026-12-04 |
| Other changes | Request, row, and response values; `paymentReview` in `getUserContext`; JSON Schema (request rules and connector alignment checked by `QueryContractTests`; 190 of 190 .NET tests passed 2026-12-04); direct connector definition; semantic model `payment-review.json` |
| Child agent text | [Written](instructions.md#2f-payment-review-child-agent-draft-not-tried), not tried |

**Working defaults** (chosen by the assistant; none approved):

| ID | Default | Owner to confirm |
|---|---|---|
| D-1 | The source is an unposted vendor payment journal that the user names. A payment proposal not yet transferred to a journal is not read, and journals cannot be listed | Finance owner |
| D-2 | No fixed limit for a large payment: the user gives an amount on the request, or no flag is raised | Finance owner |
| D-3 | No fixed limit for paying early: the user gives a number of days, or no flag is raised | Finance owner |
| D-4 | No bank account, bank balance, or cash forecast is read | Treasury |
| D-5 | Bank-detail changes are not read (P-7) | Security owner |
| D-6 | A separate role, not the purchase review role | Security owner |
| D-7 | Duplicate and matching flags are not applied to payments in this version | Finance owner |

Flags: `NoPaymentAmount`, `LargeAmount`, `NoMarkedTransaction`, `MarkedInOtherCompany`, `PaymentAfterDueDate`, `PaymentBeforeDueDate`, `CashDiscountDatePassed`. Each is a review item under [BR-15](../functional-specification.md).

**Open (Author review):**

- A read-only count in DEV on 2026-12-04 found the 2 existing marked vendor payment journal lines stored as the query reads them (`SpecTrans` from `LedgerJournalTrans` to `VendTransOpen`, same company). Neither is in `USMF`, which has no marked payment line. Lines generated by a payment proposal and cash discount values are still unconfirmed: compare a real journal.
- Only settlement marking (`SpecTrans`) is read. Whether a payment line can name its invoice only in `MarkedInvoice`, and so be flagged `NoMarkedTransaction`, is not checked: include an imported or hand-entered line in the comparison.
- Every line of a page reads its marked transactions; performance on large journals is not measured.
- Without the bank-change check, a changed vendor bank account is not noticed: independent verification must continue.

**To do (author):** create a `USMF` payment journal with a payment proposal and leave it unposted; assign the role to a test user for `USMF`; re-import the connector; create the child agent; compare one journal with D365.
