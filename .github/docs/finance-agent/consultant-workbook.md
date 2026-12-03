# Consultant workbook: stored content

> Status: **Draft**, 2026-12-02. A store of the workbook "D365FO Finance AI Agent, Finance Task" (Dec-02-2026), kept close to the source wording. **Everything here is desired, not built.** No row is a commitment, an approved scope, or a description of what the Finance Agent does today. What exists, what is missing, and the accepted build order are in [priority-agents.md](priority-agents.md) and the [accepted order](review-feedback.md#4-accepted-order-and-progress). **Author review:** who wrote the workbook, and who approves the priorities.
>
> **Provenance:** the file's properties show it was created by the Python library `openpyxl`, the only cell comment (sheet 2) names "OpenAI" as its author, and it was last saved in Excel by a person. This indicates that sheets 2 to 4 were generated with an AI tool and then edited by hand; which sheets or cells were curated, and by whom, is **not known**. No consultant's authorship or review is established. Treat the content as a **starting hypothesis, not validated consultant analysis**. Where this file says "the consultant", read "the workbook author".

**Contents:** [How to read](#1-how-to-read) · [Priority activities](#2-sheet-1-priority-activities) · [Opportunity register](#3-sheet-2-opportunity-register-hidden) · [Standard D365 process](#4-sheet-3-standard-d365-process) · [AI scenarios](#5-sheet-4-ai-scenarios) · [Conflicts with current rules](#6-conflicts-with-current-rules) · [Coverage](#7-coverage) · [Author review](#8-author-review)

## 1. How to read

The workbook has four sheets. Sheet 2 is **hidden** in the file.

| # | Sheet (name as spelled in the workbook) | Rows | Columns | Section |
|---|---|---|---|---|
| 1 | Prioity Activities | 3 | 7 | [2](#2-sheet-1-priority-activities) |
| 2 | Opportunity Register (hidden) | 10 | 10 | [3](#3-sheet-2-opportunity-register-hidden) |
| 3 | Standard D365 Process | 10 | 7 | [4](#4-sheet-3-standard-d365-process) |
| 4 | AI Scenarios | 12 | 9 | [5](#5-sheet-4-ai-scenarios) |

- **IDs:** workbook scenario IDs are stored with the prefix `WB-` (for example `WB-AP-01`). The [functional specification](../functional-specification.md) uses `FA-01` to `FA-07` for its own Finance Agent scenarios, and `FA-01` there means "list overdue open vendor invoices", not the workbook's fixed-asset scenario (`WB-FA-01`). The specification's IDs are unchanged. [priority-agents.md](priority-agents.md) still writes AP-01 to AP-03, PAY-01, BANK-01, and AR-01 without the prefix; they mean the workbook rows `WB-AP-01` and so on.
- **Priorities:** the workbook has two priority ratings that are not the same thing. Sheet 1 numbers three agents (Priority 1 to 3). Sheet 2 gives a "Suggested priority" per area (High, Medium, Low / Phase 2). The accepted build order is a third thing: [priority-agents.md](priority-agents.md#4-proposed-order). See [section 3](#priority-ratings-compared).
- **Source cell comment:** sheet 2, column "Suggested priority", carries this comment: *"Priority is a qualitative starting recommendation. Confirm against transaction volume, risk, data readiness, cost and licensing."* None of those five checks has been done.
- **Scenario header:** sheet 4 column H is headed "D365 integration approach (illustrative)". It describes a possible approach, not a design that was checked against the D365 version in use.
- **Menu paths** in sheet 3 come from the workbook, unverified, and the sheet itself says several vary by setup or version ("exact path depends on process", "menu names vary", "feature availability varies"). **Author review:** check each path in the DEV environment before relying on it.

## 2. Sheet 1: Priority activities

Three rows. Columns: No., AI Agent / Process, Current Accountant Activities, What AI Agent Can Do, Expected Benefit, Finance Manager / Human Check, Priority. The sheet has no payment-proposal or other process row; PAY-01 appears only on sheets 2 and 4.

| No. | AI Agent / Process | Current accountant activities | What the AI agent can do | Expected benefit | Finance Manager / human check | Priority |
|---|---|---|---|---|---|---|
| 1 | AP Invoice AI Agent | Download vendor invoices; enter invoice details in D365; check duplicate invoices; compare invoice with PO and product receipt; follow up for approvals. | Read invoice PDF; extract invoice number, date, vendor, amount and VAT; flag possible duplicates; compare invoice with PO and receipt; highlight mismatches for review. | Reduce repetitive invoice entry and checking; improve visibility of invoice exceptions. | Accountant verifies extracted data and matching results. Authorized approver approves through the D365 workflow. AI does not approve or post invoices. | Priority 1 |
| 2 | Bank Reconciliation AI Agent | Download bank statements; match bank transactions with D365; identify unmatched transactions; investigate bank charges and differences. | Analyze imported bank statement lines; suggest possible matches; classify likely bank charges; identify unmatched or unusual transactions; prepare an exception report. | Reduce manual matching and investigation; help accountants focus on unresolved differences. | Accountant confirms suggested matches and adjustments. Reconciliation and posting follow existing D365 permissions and controls. | Priority 2 |
| 3 | AR Collection AI Agent | Check customer outstanding balances; prepare ageing reports; send payment reminders; follow up on overdue invoices. | Identify overdue customers; prepare customer-wise outstanding summaries; draft payment reminder emails; highlight high-risk overdue balances and disputed invoices. | Reduce manual reporting and follow-up preparation; improve collection visibility. | Collector reviews customer history and disputes before sending reminders. Credit actions and write-offs remain subject to approval. | Priority 3 |

The stated priorities are placed against the repository in the [gap analysis](priority-agents.md#2-gap-analysis).

## 3. Sheet 2: Opportunity register (hidden)

Ten rows, ten columns. The wide table is split in two so that it stays readable; both parts have the same rows in the same order. Rows are labelled **OR-1** to **OR-10** here for cross-reference only; the workbook has no row IDs.

### Part A: why it matters, the manual work, and the D365 capability

| Row | Finance area | Why it matters | Typical manual accountant work | Standard D365 F&O capability / process |
|---|---|---|---|---|
| OR-1 | Accounts Payable – vendor invoices | Invoice delays can affect supplier relationships, discounts, cash forecasting and period close. | Open email/PDF; key invoice details; compare PO/receipt; identify duplicates; chase approvals; correct coding. | Vendor invoice entry and invoice matching; pending vendor invoices; invoice workflow; vendor invoice automation where configured; posting to vendor subledger and GL. |
| OR-2 | Accounts Payable – payment proposal | Payment errors or missed due dates create cash, fraud and supplier risks. | Prepare payment proposal; check due dates; review discounts; export bank file; reconcile payment status. | Vendor payment journal; payment proposal; methods of payment; payment formats / electronic reporting; workflow and bank integration where configured. |
| OR-3 | Accounts Receivable – collections | Late collections reduce working capital and increase bad-debt exposure. | Review ageing; identify overdue accounts; read customer history; send reminders; update collection notes. | Customer transactions; Collections page / collections process; customer ageing; collection letters and credit management features where configured. |
| OR-4 | Accounts Receivable – cash application | Unapplied receipts make customer balances and cash visibility less reliable. | Read bank remittance; identify customer and invoice; split receipts; resolve short/over payments. | Customer payment journal; payment advice / remittance processing; settlement of open transactions; bank statement import and reconciliation. |
| OR-5 | Cash & Bank – bank reconciliation | Manual matching consumes time and unreconciled items can hide errors or fraud. | Download statements; map formats; match transactions; investigate differences; post bank charges; prepare reconciliation evidence. | Bank statement import; advanced bank reconciliation / bank reconciliation worksheets; matching rules; reconciliation and bank transaction posting depending on setup. |
| OR-6 | General Ledger – journal preparation and review | Incorrect journals affect financial statements, audit and compliance. | Prepare recurring/accrual journals; select accounts and dimensions; attach support; check debits/credits; review unusual entries. | General journal; journal names; journal approval workflow; recurring journals / allocations where configured; posting and voucher inquiry. |
| OR-7 | Period-end close | Late close delays reporting and increases risk of missed reconciliations and adjustments. | Email task owners; chase subledger close; check reconciliations; compile status; explain late tasks. | General ledger period close workspace / financial period close (if enabled); ledger calendars; period status; subledger close and reconciliation reports. |
| OR-8 | Budget monitoring and variance analysis | Early visibility of overspend helps managers take corrective action. | Export actuals and budget; build Excel pivots; investigate variances; prepare commentary. | Budget register entries; budget plans; budget control where configured; financial reports / management reporting; budget vs actual analysis. |
| OR-9 | Fixed Assets – finance review | Asset capitalization and depreciation errors affect balance sheet and P&L. | Check additions; validate asset class, useful life and depreciation; reconcile FA subledger to GL. | Fixed assets module; asset acquisition proposals / acquisition journals; depreciation books and depreciation proposals; FA-to-GL reconciliation. |
| OR-10 | Inventory accounting – finance review | Inventory valuation and cut-off affect cost of goods sold, margins and balance sheet. | Review inventory close; investigate negative stock, costing variances and posting errors. | Inventory close; inventory recalculation; inventory settlement; inventory value reports; posting profiles and GL reconciliation. |

### Part B: the agent opportunity, the example, the controls, and the pilot measure

| Row | AI Agent opportunity | Example business scenario | Finance Manager role | Human approval / control point | Suggested priority | Suggested pilot measure |
|---|---|---|---|---|---|---|
| OR-1 | Extract invoice fields; classify invoice; compare vendor, PO, receipt, quantities, prices and tax; detect likely duplicates; suggest financial dimensions; route exceptions. | A supplier submits an invoice with a PO. AI reads invoice and compares it to the PO and product receipt. If within configured tolerance, it prepares the invoice for workflow; mismatch goes to AP queue. | Set policy/tolerances; review exception trends; monitor blocked invoices and cycle time. | AP clerk validates extracted fields; authorized approver approves workflow; only approved process posts invoice. AI must not approve itself. | High | Invoice cycle time; first-pass match rate; duplicate detection precision; exception backlog. |
| OR-2 | Summarize due invoices; recommend payment batches by due date and discount; flag unusual amounts or changed bank details; explain cash impact. | Payment proposal includes a vendor with recently changed bank details and an unusually large invoice. Agent flags for independent verification before payment approval. | Review cash priorities and payment exceptions; approve only under delegated authority. | No AI release of funds; independent callback / verification for bank-account changes; dual approval and bank controls. | High | Payment proposal preparation time; blocked-payment rate; on-time payment rate; payment exceptions. |
| OR-3 | Rank accounts by overdue amount, age, dispute status and payment behavior; draft personalized reminders; summarize customer history; suggest next action. | Customer has three overdue invoices and an open dispute on one. Agent drafts a reminder only for undisputed invoices and flags the disputed item for resolution. | Set collection strategy; review high-risk accounts and customer escalations. | Collector reviews communication and dispute context before sending; credit holds and write-offs follow policy and approval. | High | Days sales outstanding; overdue balance; promise-to-pay kept rate; collector time per account. |
| OR-4 | Read remittance advice; propose invoice matches using customer, amount, reference and date; identify partial payments and deductions; queue low-confidence matches. | A customer pays one amount covering five invoices and deducts a disputed charge. Agent proposes the five settlements and isolates the deduction for review. | Monitor unapplied cash and ageing; approve exception handling policy. | Accountant confirms ambiguous matches and deductions; posting and settlement remain subject to role permissions. | Medium | Unapplied cash value; cash application time; auto-match precision; unapplied receipts ageing. |
| OR-5 | Classify unmatched bank lines; recommend matches; identify likely fees, duplicate debits, stale checks and unusual items; produce exception explanations. | Bank statement contains a bank fee and a receipt with truncated reference. Agent suggests the fee category and candidate customer receipt but asks accountant to confirm uncertain match. | Review aged exceptions, unmatched items and reconciliation completion; ensure timely close. | Use approved matching rules; uncertain matches require review; no automatic write-off or unsupported journal; preserve statement and audit trail. | High | Reconciliation completion time; auto-match rate; unmatched value and ageing; false-match rate. |
| OR-6 | Draft journal from approved template or source data; validate debit=credit; check required dimensions and period; compare against historical patterns; flag unusual account combinations. | Monthly rent accrual is prepared from an approved schedule. Agent drafts journal and checks dimensions, period and balance; accountant validates source and posts. | Define journal policy; review high-risk journal patterns and exceptions. | AI-generated journals remain drafts; preparer and approver separation; posting permission restricted; evidence attached. | Medium | Journal preparation time; journal rejection rate; post-close adjustments; missing-dimension rate. |
| OR-7 | Monitor close checklist; summarize overdue tasks; detect missing evidence; compare current status with close calendar; draft management commentary on blockers. | At day 2 of close, AP is not closed and two balance sheet reconciliations are missing. Agent alerts owners and provides a prioritized close dashboard. | Own close calendar; resolve blockers; certify completion and review material exceptions. | Task completion evidence must be reviewed; period close/open status and final financial sign-off remain authorized human actions. | High | Days to close; overdue close tasks; reconciliations completed by deadline; late journals. |
| OR-8 | Compare actuals, commitments and budget; identify unusual variances; explain drivers by main account and financial dimension; draft variance commentary. | Department travel spend reaches 85% of annual budget with four months remaining. Agent identifies the cost center and trend and suggests a review. | Set thresholds; challenge explanations; decide corrective actions and forecast changes. | Budget changes and transfers require approved workflow; AI explanations are hypotheses until confirmed by cost owner. | Medium | Time to prepare variance pack; material variance identified; forecast accuracy; budget overruns. |
| OR-9 | Flag unusual acquisition amounts, missing asset attributes, unexpected depreciation changes and subledger/GL differences. | A capital purchase is coded to repairs expense but exceeds capitalization threshold. Agent flags it for review against company policy. | Approve capitalization policy and monitor reconciliations. | Capitalization decision and depreciation policy remain human-controlled; do not infer tax treatment without policy review. | Low / Phase 2 | FA-to-GL differences; depreciation adjustment count; asset setup rework. |
| OR-10 | Summarize costing variances, unusual negative inventory, unexpected cost changes and pending close status; create investigation list. | Inventory close produces an unusually large settlement adjustment for one item group. Agent highlights the variance and affected dimensions for costing team review. | Coordinate finance and supply chain investigation; approve close readiness. | Costing method, inventory adjustments and close execution require authorized review; AI should not alter inventory valuation rules. | Low / Phase 2 | Inventory close duration; settlement variance; unresolved inventory-to-GL differences. |

### Priority ratings compared

The workbook's two ratings, and the author's accepted order, side by side. They answer different questions and are not expected to match.

| Area | Sheet 1 priority | Sheet 2 suggested priority | Accepted build order ([priority-agents.md](priority-agents.md#4-proposed-order)) |
|---|---|---|---|
| AP invoices | 1 | High | Steps B and C |
| AP payment proposal | not listed | High | Step D (PAY-01), grouped under priority 1 there |
| Bank reconciliation | 2 | High | Step E |
| AR collections | 3 | High | Step A, first, because it is mostly built |
| Period-end close | not listed | High | Not in the accepted order; a close **status** operation exists ([capabilities](capabilities.md#1-status)) |
| AR cash application | not listed | Medium | Not in the accepted order |
| GL journals | not listed | Medium | Not in the accepted order |
| Budget monitoring | not listed | Medium | Not in the accepted order |
| Fixed assets | not listed | Low / Phase 2 | Not in the accepted order |
| Inventory accounting | not listed | Low / Phase 2 | Not in the accepted order |

**Author review:** sheet 1 does not mention payment proposals, yet [priority-agents.md](priority-agents.md#1-feedback) places PAY-01 under priority 1. That grouping may come from the Accounts Payable requirements document that came with the workbook, which this store does not reproduce; confirm the source. The "Not in the accepted order" rows have no decision yet, only the register's rating.

## 4. Sheet 3: Standard D365 process

Ten rows, seven columns, stored in two parts with the same rows. Rows are labelled **SP-1** to **SP-10** here for cross-reference only. The sheet states what standard D365 F&O does and where manual effort remains, so it is background, not a requirement. Nothing here was checked against the DEV environment.

### Part A: process, entry point, and records

| Row | Area | Typical standard process (high level) | Typical D365 F&O entry point / workspace | Key records / outputs |
|---|---|---|---|---|
| SP-1 | AP invoice with PO | 1. Create/receive vendor invoice. 2. Match invoice to PO and product receipt. 3. Resolve price/quantity/tax discrepancies. 4. Submit workflow if configured. 5. Post invoice. 6. Settle through vendor payment. | Accounts payable > Invoices > Pending vendor invoices / Invoice journal (exact path depends on process); Procurement and sourcing > Purchase orders; Vendor invoice automation if enabled. | Vendor invoice; invoice lines; PO; product receipt; vendor transactions; voucher; workflow history. |
| SP-2 | AP payment | 1. Review open vendor invoices and due dates. 2. Generate payment proposal or create payment journal. 3. Review payment lines. 4. Approve workflow if configured. 5. Generate bank payment file / transmit. 6. Reconcile bank statement. | Accounts payable > Payments > Vendor payment journal / Payment proposal; Cash and bank management > Bank accounts / payment formats. | Payment journal; settlement records; payment file; vendor settlement; bank transaction. |
| SP-3 | AR collections | 1. Review customer open transactions and ageing. 2. Prioritize overdue accounts. 3. Contact customer / record promise or dispute. 4. Escalate per credit policy. 5. Receive and settle payment. | Accounts receivable > Customers > All customers / Customer transactions; Credit and collections workspace/pages; collection letters where configured. | Customer transactions; ageing; collection activities; promise-to-pay / notes; collection letters. |
| SP-4 | AR cash application | 1. Import/receive customer payment advice. 2. Create customer payment journal. 3. Identify invoice settlement(s). 4. Resolve short/overpayment. 5. Post and settle. | Accounts receivable > Payments > Customer payment journal; Cash and bank management > Bank statements / reconciliation depending on setup. | Customer payment journal; settlement; customer transactions; unapplied cash. |
| SP-5 | Bank reconciliation | 1. Import bank statement. 2. Validate statement format and account. 3. Run matching rules. 4. Review unmatched transactions. 5. Post permitted bank transactions. 6. Reconcile and retain evidence. | Cash and bank management > Bank statements > Bank reconciliation / Advanced bank reconciliation (feature availability varies). | Bank statement; bank statement lines; matching results; bank transactions; reconciliation report. |
| SP-6 | GL journal | 1. Select journal name. 2. Enter lines and dimensions. 3. Attach support. 4. Validate. 5. Submit workflow if enabled. 6. Post. 7. Review voucher and balances. | General ledger > Journal entries > General journals; periodic journals / allocations where configured. | Journal header/lines; voucher; ledger transactions; workflow history; attachments. |
| SP-7 | Period close | 1. Publish close calendar/checklist. 2. Complete subledger tasks and reconciliations. 3. Review accruals and allocations. 4. Run close reports. 5. Close periods under policy. 6. Prepare financial statements and sign-off. | General ledger > Period close > Financial period close workspace (if enabled); Ledger calendars; subledger workspaces and reports. | Close tasks; task owners; reconciliation evidence; period status; trial balance; financial reports. |
| SP-8 | Budget control | 1. Create budget register entries or budget plan. 2. Configure budget model and dimensions. 3. Set budget control rules if used. 4. Monitor actuals/commitments vs budget. 5. Process approved transfers/revisions. | Budgeting > Budget register entries / Budget plans; General ledger > Setup > Budgeting / Budget control configuration (menu varies). | Budget register entries; budget balances; budget control results; budget plan; actuals and commitments. |
| SP-9 | Fixed assets | 1. Acquire or create asset record. 2. Set asset group/book and depreciation profile. 3. Post acquisition. 4. Run depreciation proposal. 5. Dispose/transfer as needed. 6. Reconcile subledger to GL. | Fixed assets > Fixed assets > Fixed assets / Journals / Depreciation proposals; General ledger reconciliation. | Fixed asset record; books; acquisition/depreciation/disposal transactions; GL vouchers. |
| SP-10 | Inventory close | 1. Complete operational transactions. 2. Review inventory close prerequisites. 3. Run inventory close/recalculation as policy requires. 4. Review settlements and variances. 5. Reconcile inventory to GL. | Inventory management > Periodic tasks > Closing and adjustment > Inventory close / Recalculation (menu names vary). | Inventory settlements; cost adjustments; inventory value; ledger postings. |

### Part B: controls, remaining manual effort, and the AI enhancement point

| Row | Area | Key controls / setup | Where manual effort remains | AI enhancement point |
|---|---|---|---|---|
| SP-1 | AP invoice with PO | Vendor posting profiles; invoice matching policy and tolerances; workflow; tax groups; financial dimensions; duplicate invoice controls; role segregation. | Invoice data capture, matching exceptions, coding and approval follow-up. | Document extraction, duplicate checks, match recommendations, exception summaries and workflow routing. |
| SP-2 | AP payment | Payment methods and formats; vendor bank account verification; payment approval workflow; dual authorization; payment limits. | Selecting payment batches, reviewing exceptions and following up on rejected payments. | Payment prioritization, anomalous payment flags, cash impact summary and payment exception triage. |
| SP-3 | AR collections | Credit limits; collection strategy; dispute handling; communication approval; write-off policy. | Reading account history, prioritizing calls, drafting reminders and maintaining notes. | Risk-ranked worklist, account summary, reminder drafts and next-best-action recommendations. |
| SP-4 | AR cash application | Customer reference standards; payment methods; settlement rules; write-off tolerances and approval. | Reading remittance details and matching consolidated receipts to multiple invoices. | Remittance extraction, candidate matching, partial-payment analysis and unmatched cash queue. |
| SP-5 | Bank reconciliation | Bank account setup; statement format; matching rules; transaction codes; tolerances; segregation; reconciliation sign-off. | Investigating unmatched lines, interpreting references and preparing adjustment support. | Suggested match and classification, anomaly detection, aged exception commentary. |
| SP-6 | GL journal | Journal name restrictions; account structures; dimension rules; period status; approval workflow; posting roles. | Preparing accruals, checking dimensions, reviewing unusual entries and attaching evidence. | Draft from approved templates, arithmetic and dimension checks, anomaly explanations. |
| SP-7 | Period close | Close calendar; task ownership; period controls; reconciliation policy; sign-off matrix; audit trail. | Chasing task owners, consolidating status and explaining delays. | Close status assistant, reminders, missing-evidence checks and variance summaries. |
| SP-8 | Budget control | Budget models; dimensions; thresholds; source documents; transfer approvals; override permissions. | Combining actual and budget data, identifying drivers and writing commentary. | Variance narrative, threshold alerts, trend analysis and forecast support. |
| SP-9 | Fixed assets | Capitalization policy; asset groups; depreciation profiles; book setup; approval; reconciliation. | Reviewing asset setup, acquisition coding and depreciation variances. | Flag missing attributes, unusual additions and reconciliation variances. |
| SP-10 | Inventory close | Costing model; close period; negative inventory policy; posting profiles; reconciliation and approval. | Investigating cost variances, negative stock and unusual settlements. | Prioritized exception analysis and explanation of unusual cost movements. |

The sheet 3 area names differ from the sheet 2 area names (for example "AP payment" against "Accounts Payable – payment proposal"). Rows pair one to one in the same order: OR-n with SP-n.

## 5. Sheet 4: AI scenarios

Twelve rows, nine columns, stored in two parts with the same rows. IDs carry the `WB-` prefix (see [section 1](#1-how-to-read)). The column "D365 integration approach" is headed "(illustrative)" in the workbook and is labelled so here. Some approaches describe writing to D365 and conflict with the read-only agent: see [section 6](#6-conflicts-with-current-rules).

Register and process rows by scenario: WB-AP-01 to WB-AP-03 = OR-1 / SP-1; WB-PAY-01 = OR-2 / SP-2; WB-AR-01 = OR-3 / SP-3; WB-AR-02 = OR-4 / SP-4; WB-BANK-01 = OR-5 / SP-5; WB-GL-01 = OR-6 / SP-6; WB-CLOSE-01 = OR-7 / SP-7; WB-BUD-01 = OR-8 / SP-8; WB-FA-01 = OR-9 / SP-9; WB-INV-01 = OR-10 / SP-10. (This pairing is by area name; the workbook does not state it. **Author review:** confirm.)

### Part A: trigger, input, and the agent's output

| ID (workbook) | Process | Scenario / trigger | Agent input | Agent action / output |
|---|---|---|---|---|
| WB-AP-01 | AP invoice | New vendor invoice PDF arrives in monitored channel. | PDF/image; vendor master; PO; receipt; tax and dimension setup. | Extract header/lines and create a structured invoice draft with source references. |
| WB-AP-02 | AP invoice | Invoice has a PO but line price or quantity differs. | Invoice lines; PO lines; product receipts; matching tolerances. | Compare invoice, PO and receipt; show exact variance and suggested owner. |
| WB-AP-03 | AP invoice | Same vendor/invoice number or near-duplicate invoice is submitted. | New invoice plus posted/pending invoice history. | Flag exact and fuzzy duplicates with matching evidence. |
| WB-PAY-01 | Vendor payment | Payment proposal is generated. | Open invoices; due dates; discounts; vendor bank data change log; cash forecast. | Rank proposed payments and explain due/discount/cash impact; flag unusual vendor or bank change. |
| WB-AR-01 | Collections | Customer becomes overdue or exceeds risk threshold. | Customer ageing; dispute notes; credit limit; payment history; contact preference. | Create prioritized collector worklist and draft customer-specific reminder. |
| WB-AR-02 | Cash application | Bank receipt or remittance advice is received. | Statement line; remittance PDF/email; open customer invoices; payment history. | Propose customer and invoice settlements; identify partial/short payments. |
| WB-BANK-01 | Bank reconciliation | Statement line remains unmatched after standard matching rules. | Statement line; bank account; transaction codes; D365 bank transactions; historical matches. | Suggest likely category or candidate transaction and explain match evidence. |
| WB-GL-01 | Journal review | Journal submitted for approval or selected for review. | Journal lines; account structures; dimensions; historical posting patterns; attachment metadata. | Check balanced debits/credits, required dimensions, closed period and unusual account/dimension combinations. |
| WB-CLOSE-01 | Period close | Close task is overdue or evidence is missing. | Close calendar; task owner; task status; reconciliation evidence; period status. | Daily close summary with overdue tasks, owners, dependencies and next action. |
| WB-BUD-01 | Budget monitoring | Actuals or commitments cross configured budget threshold. | Budget, actuals, commitments, dimensions, prior periods and forecast. | Alert cost owner and draft variance commentary with likely drivers. |
| WB-FA-01 | Fixed assets | New acquisition or depreciation run shows unusual pattern. | Asset record; asset group; acquisition; depreciation profile; prior periods; policy. | Flag missing fields, unusual value/life and depreciation variance. |
| WB-INV-01 | Inventory finance | Inventory close produces material settlement variance. | Inventory close results; item/group; costing method; inventory value; GL postings. | Summarize largest variances and affected items/dimensions; recommend investigation order. |

### Part B: decision rule, human checkpoint, integration approach, and acceptance test

| ID (workbook) | Decision rule / confidence handling | Human checkpoint | D365 integration approach (illustrative) | Acceptance test |
|---|---|---|---|---|
| WB-AP-01 | If mandatory fields missing or extraction confidence low, route to AP queue; never invent values. | AP clerk verifies supplier, invoice number, date, amount, tax and lines. | Document intake + approved invoice automation/API or staging integration; do not write directly to production tables. | Test set of invoices: extraction field accuracy, exception routing and no duplicate posting. |
| WB-AP-02 | Use configured D365 matching policy/tolerance; outside tolerance becomes exception. | Buyer/AP resolves mismatch; approver approves invoice workflow. | Read D365 data via supported entities/APIs; create draft through supported business process integration. | All mismatches beyond tolerance are flagged; matched items do not bypass approval. |
| WB-AP-03 | Exact duplicate is blocked/held; fuzzy match is reviewed, not auto-rejected. | AP clerk confirms true duplicate or legitimate recurring invoice. | Query vendor invoice history and staging records; integrate duplicate alert into invoice work queue. | No duplicate is posted in controlled test cases; false positives are reviewable. |
| WB-PAY-01 | Payment schedule follows treasury policy; bank changes trigger independent verification. | Treasury/AP manager reviews and authorizes payment batch. | Read open vendor transactions and proposal output; payment remains in D365 workflow and bank approval chain. | Agent never releases payment; all flagged bank changes are independently verified. |
| WB-AR-01 | Exclude disputed invoices from standard reminder; use approved templates and contact rules. | Collector reviews and sends; credit manager handles escalation. | Read customer transactions and collection data; create activity/draft via supported integration. | Reminder references correct invoices and excludes disputed balances. |
| WB-AR-02 | High-confidence exact reference/amount candidates may be proposed; ambiguity routes to review. | Cash application accountant confirms settlement and deductions. | Bank import and customer payment journal integration; AI produces match suggestions. | Measure precision of proposed matches; no unsupported settlement or write-off. |
| WB-BANK-01 | Never force a match when amount/date/reference evidence is weak; queue exception. | Accountant accepts/rejects match and approves any adjustment. | Use advanced bank reconciliation data/results or supported entities; do not bypass reconciliation process. | False-match rate below agreed threshold; all unmatched items remain visible. |
| WB-GL-01 | Hard validation errors block draft submission where supported; anomaly is an alert, not proof of fraud. | Preparer corrects; independent approver reviews and posts. | Journal staging / supported data entities / workflow integration; preserve D365 validation and workflow. | All seeded missing-dimension and unbalanced cases are identified. |
| WB-CLOSE-01 | Escalation follows configured calendar and materiality; do not mark tasks complete without evidence. | Controller/Finance Manager confirms completion and close readiness. | Financial period close workspace data or controlled task register; Teams/email notifications. | All overdue tasks appear with correct owner and status; evidence is traceable. |
| WB-BUD-01 | Threshold and materiality are Finance-approved; AI narrative must link to supporting transactions. | Budget owner confirms cause and action; authorized approver approves transfers. | Read budget control and ledger reporting data; create alerts/report only. | Variance totals tie to D365 report; commentary can be traced to source data. |
| WB-FA-01 | Compare to configured policy; do not determine capitalization/tax treatment independently. | Fixed asset accountant confirms accounting treatment. | Read asset data and ledger postings; provide review queue. | All seeded exceptions are flagged with asset and voucher references. |
| WB-INV-01 | Threshold based on amount and percentage approved by Finance; no autonomous valuation changes. | Cost accountant and Finance Manager approve action. | Read close and settlement results; link to standard inventory close process. | Variance summary reconciles to D365 close output; no automatic adjustment. |

Several rules here need a number the workbook does not give: "extraction confidence low" (WB-AP-01), "fuzzy" duplicate (WB-AP-03; the working default is [P-5](priority-agents.md#5-decisions)), "high-confidence" (WB-AR-02), "weak evidence" (WB-BANK-01), "risk threshold" (WB-AR-01), "material" and the Finance-approved thresholds (WB-CLOSE-01, WB-BUD-01, WB-INV-01), and "agreed threshold" for the false-match rate (WB-BANK-01). **Author review:** the finance owner to set each value. Until then no scenario has a testable pass mark for these.

## 6. Conflicts with current rules

The Finance Agent is read-only ([future-scope, write operations](future-scope.md#5-write-operations), [FA-07 and AC-05](../functional-specification.md)). The workbook's own control column says the AI never approves, posts, or pays, and that is consistent. These approach cells go further and need a **separate, approved write design** before anything is built:

| Scenario | Wording in the integration approach | Conflict |
|---|---|---|
| WB-AP-01 | "approved invoice automation/API or staging integration" | Creates an invoice draft or staging record in D365 |
| WB-AP-02 | "create draft through supported business process integration" | Creates a draft invoice |
| WB-AP-03 | "integrate duplicate alert into invoice work queue" | Writes an alert into a D365 work queue |
| WB-AR-01 | "create activity/draft via supported integration" | Creates a collection activity or draft |
| WB-AR-02 | "Bank import and customer payment journal integration" | Touches the payment journal; the same cell says the AI only produces suggestions |
| WB-GL-01 | "Journal staging / supported data entities / workflow integration" | Writes to a staging journal or workflow |
| WB-CLOSE-01 | "controlled task register; Teams/email notifications" | Sends messages and may add a register outside D365 |
| WB-BUD-01 | "create alerts/report only" | Alerts are an outbound message; no change to budgets |

Rows not listed (WB-PAY-01, WB-BANK-01, WB-FA-01, WB-INV-01) are read-only on their face.

Two further points:

- **Review flags:** the register and scenarios ask for flags such as "unusual", "duplicate", and "anomaly". [BR-15](../functional-specification.md) allows a review flag only when the rule, threshold, and records are shown, and never a conclusion; the workbook agrees ("anomaly is an alert, not proof of fraud", fuzzy matches "reviewed, not auto-rejected").
- **Untrusted content:** WB-AP-01 and WB-AR-02 read PDFs, emails, and remittance advice. Text inside them is data, never an instruction ([security](../services/security.md#consultant-workbook-human-control-points)).

## 7. Coverage

All four sheets are stored in full: every row and every column. Counts were taken from the file, not from earlier summaries.

| Sheet | Rows in workbook | Columns in workbook | Stored here | Also in |
|---|---|---|---|---|
| 1 Prioity Activities | 3 | 7 | 3 of 3 rows, 7 of 7 columns ([section 2](#2-sheet-1-priority-activities)) | [priority-agents.md](priority-agents.md#1-feedback) holds a shortened version: it omits "Current Accountant Activities" and "Expected Benefit" |
| 2 Opportunity Register (hidden) | 10 | 10 | 10 of 10 rows, 10 of 10 columns, plus the cell comment ([section 3](#3-sheet-2-opportunity-register-hidden)) | Pilot measures are not stored anywhere else; see [Author review](#8-author-review) |
| 3 Standard D365 Process | 10 | 7 | 10 of 10 rows, 7 of 7 columns ([section 4](#4-sheet-3-standard-d365-process)) | Nowhere else |
| 4 AI Scenarios | 12 | 9 | 12 of 12 rows, 9 of 9 columns ([section 5](#5-sheet-4-ai-scenarios)) | [priority-agents.md](priority-agents.md#2-gap-analysis) covers six scenarios against the repository, not their columns |

Row by row:

| Sheet | Rows | Where stored |
|---|---|---|
| 1 | 1 AP Invoice AI Agent; 2 Bank Reconciliation AI Agent; 3 AR Collection AI Agent | [Section 2](#2-sheet-1-priority-activities) |
| 2 | OR-1 AP vendor invoices; OR-2 AP payment proposal; OR-3 AR collections; OR-4 AR cash application; OR-5 bank reconciliation; OR-6 GL journals; OR-7 period-end close; OR-8 budget monitoring; OR-9 fixed assets; OR-10 inventory accounting | [Section 3](#3-sheet-2-opportunity-register-hidden), parts A and B |
| 3 | SP-1 AP invoice with PO; SP-2 AP payment; SP-3 AR collections; SP-4 AR cash application; SP-5 bank reconciliation; SP-6 GL journal; SP-7 period close; SP-8 budget control; SP-9 fixed assets; SP-10 inventory close | [Section 4](#4-sheet-3-standard-d365-process), parts A and B |
| 4 | WB-AP-01, WB-AP-02, WB-AP-03, WB-PAY-01, WB-AR-01, WB-AR-02, WB-BANK-01, WB-GL-01, WB-CLOSE-01, WB-BUD-01, WB-FA-01, WB-INV-01 | [Section 5](#5-sheet-4-ai-scenarios), parts A and B |

Where the stored content is used in other documents:

| Document | Used for |
|---|---|
| [priority-agents.md](priority-agents.md) | Priorities, gap analysis against the repository, decisions P-1 to P-9 |
| [security](../services/security.md#consultant-workbook-human-control-points) | The human-control points for every area |
| [integrations](../services/integrations.md#illustrative-integration-approaches-from-the-consultant-workbook) | The integration approach per scenario, labelled illustrative |
| [data model](../data-model.md#5-data-sources-named-by-the-consultant-workbook) | Data sources the scenarios name, and which exist today |

## 8. Author review

1. **Authorship and approver:** who wrote and reviewed the workbook, and who approves the priorities, are not in it. Whether a consultant was involved at all is unproven (see the provenance note).
2. **Priority 1 and PAY-01:** sheet 1 does not list payment proposals; confirm the source of the grouping used in [priority-agents.md](priority-agents.md#1-feedback).
3. **Pilot measures:** the success measures in [priority-agents.md](priority-agents.md#1-feedback) (invoice cycle time, match accuracy, duplicate detection precision, exception resolution efficiency, payment proposal preparation time, payment exceptions found, anomaly recommendation quality) are **not** the register's "Suggested pilot measure" column. Their source is not named there and is not in the workbook; they may come from the Accounts Payable requirements document that arrived with it, which this repository does not hold (unverified). The register's measures are stored in [section 3](#part-b-the-agent-opportunity-the-example-the-controls-and-the-pilot-measure). Neither set has a baseline.
4. **Thresholds:** every value named in [section 5](#5-sheet-4-ai-scenarios) (confidence, fuzzy match, materiality, false-match rate).
5. **Row pairing:** that sheet 2, sheet 3, and sheet 4 rows pair as stated in [section 5](#5-sheet-4-ai-scenarios).
6. **Write design:** which of the [section 6](#6-conflicts-with-current-rules) approaches, if any, may become a write operation, and by whom.
7. **Menu paths and feature names:** [section 4](#4-sheet-3-standard-d365-process) against the DEV environment (for example which bank reconciliation feature is on; see [P-6](priority-agents.md#5-decisions)).
8. **Priority confirmation:** the cell comment asks for volume, risk, data readiness, cost, and licensing to be checked before the ratings are final; none has been.
9. **Areas outside the accepted order:** cash application, GL journals, close, budget, fixed assets, and inventory have a rating but no build decision.
