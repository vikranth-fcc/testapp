# Release Notes

Maintained according to the [release manager role](standards/agent-roles.md#release-manager). Shows the current release; earlier history is in Git.

---

## Unreleased

**Current as of:** 2026-12-11
**Environment Targets:** development only. Nothing is in UAT or production.

### What is in this release

| Component | State |
|---|---|
| Finance Agent: overdue invoices, vendor balances, aging | In use through the direct connector; agent published |
| Ledger balances, trial balance, fixed asset acquisitions, page links (FIN-12, FIN-29, FIN-20) | Deployed to DEV 2026-12-12; 182 of 182 X++ tests and 271 of 271 .NET tests passed; not tried with the agent |
| General ledger expense comparisons and voucher lines (FIN-23) | Deployed to DEV 2026-12-11; 172 of 172 model X++ and 249 of 249 .NET tests passed. Tenant steps done (author, 2026-12-11). Agent calls succeeded for FA-005, 006, 009 and one for FA-011/020; figures not checked |
| Finance Assistant inside D365, with dictation and file downloads | Deployed and turned on; live test in progress. Dictation needs approval before it is turned on |
| Vendor ledger, settled invoices, not-due filter, and sales orders in the catalogued query | Deployed to DEV 2026-12-09; 140 of 140 model X++ tests passed. Tenant steps done (author, 2026-12-11); not tested |
| Finance Intelligence: catalogued payables query (`runFinancialQuery`) | Deployed; offered to the agent as a connector action; metric definitions are Draft |
| Receivables dataset and request logging | Deployed to DEV 2026-12-01; 59 of 59 X++ tests passed (with the close status and the pass-through). Not offered to the agent; no live call checked |
| Purchase invoice review datasets (AP-02, AP-03 flags) | Deployed to DEV 2026-12-03; 70 of 70 X++ tests passed. Role not assigned, connector not re-imported, agent not set up |
| Payment journal review (PAY-01, first version) | Deployed to DEV 2026-12-04; 121 of 121 model X++ tests passed (backups `backup-20261204-0825-pay01` and `backup-20261204-0832-pay01fix`). Role not assigned, connector not re-imported, agent not set up |
| Resizable assistant window | Files published to DEV 2026-12-01; 178 browser checks passed; not yet tried in D365 |
| Azure API and API connector | Built, 190 of 190 unit tests passed (including the query contract tests of 2026-12-04); not deployed |
| HR Agent backend: 23 operations, 47 datasets, files, drafts, requests; HR Assistant | Deployed to DEV; 29 of 29 HR X++ tests passed (2026-12-04). No HTTP call, connector, or agent yet. Requirement areas: 12 built, 7 agent rules, 21 partial |

### Changes

**Added**
- **Minimum age and petty cash expenses** (FA-016, FA-017; 2026-12-11; **deployed to DEV 2026-12-11**, build 0 errors, 173 of 173 model X++ and 255 of 255 .NET tests passed, backup `backup-20261211-1729-ledger`; not tried with the agent): request value `minimumAgeDays` on `BANK.UnreconciledTransactions`; grouping `PaidFromAccount` on `GL.Transactions`; schema, connector definition, catalog basis texts, Skill texts `bank-reports` and `ledger-reports` and its description. No new security object. **Open:** re-import the connector, paste the two Skill texts and the description, publish, test.
- **Ledger balances, fixed asset acquisitions, and page links** (FIN-12, FIN-29 data part, FIN-20; 2026-12-11; **deployed to DEV 2026-12-12**; 0 build errors, 182 of 182 model X++ tests and 271 of 271 .NET tests passed): datasets `GL.Balances` (`MainAccount`, `TrialBalance`) and `FA.Acquisitions` (`Acquisition`, `AssetGroup`); request values `bookId`, `assetGroup`; row values `assetId`, `assetName`, `assetGroupId`, `bookId`; error `BOOK_REQUIRED`; `fixedAssets` in the user context; page links for 25 datasets; the connector name and description of `runFinancialQuery` now cover bank, ledger and fixed asset data (it showed "Query open vendor or customer invoices"); schema, connector definition, catalog (`fixed-assets.json`), Skill text `fixed-asset-reports`, changed `ledger-reports` and main texts. **Security:** new role `FCC_FinAssetReader` with its duty and privilege. **Open:** assign the role, re-import the connector, create the Skill, paste the texts, open each page link, and compare figures with D365.
- **Consultant test cases: amounts, comparisons, ageing** (FIN-24 to FIN-27, 2026-12-10; **deployed to DEV**, build 0 errors, 163 of 163 model X++ and 228 of 228 .NET tests passed, backup `backup-20261210-2002-testcases`; tenant steps done 2026-12-11, not tested): largest vendor invoices (`VendorInvoice`), vendor payments by month and against an earlier period (`Month`, `VendorChange`), customer outstanding against an earlier date (`CustomerChange`), minimum amount on invoices, payments, and bank transactions, unreconciled transactions oldest first with age, and dataset `BANK.Transactions`. Request values `compareFromDate`, `compareAsOfDate`; row values `previousAmount`, `changeAmount`. Agent texts changed.
- **General ledger data for the agent** (FIN-23, consultant FA-005, 006, 009, 011, 020, 2026-12-10; **deployed to DEV 2026-12-11**, backup `backup-20261211-0323-ledger`): datasets `GL.Expenses` and `GL.Transactions` (`FCC_FinLedgerReportEngine`), request values `mainAccounts`, `department`, `compareTo`, `increasesOnly`, error `PERIOD_NOT_AVAILABLE`, `ledger` in the user context, schema, connector definition, 9 X++ tests (passed), Skill text `ledger-reports`, and the main text no longer says expense trends are unavailable. **Security:** new role `FCC_FinLedgerReader` with its own duty and privilege.
- **Duplicate review with tax-inclusive prices** (FIN-06, 2026-12-10; **deployed to DEV**; build 0 errors, 159 of 159 model X++ tests passed, backup `backup-20261210-0653-fin06`; not tried with the agent): the near rule compares totals including tax for a pending invoice whose prices include sales tax; flags `AmountIncludesSalesTax` and `RelatedAmountIncludesSalesTax`; one test; schema, definitions, and purchase review agent text updated. **Open:** paste the child agent text and compare with real invoices.
- **D365 link and overdue summary** (2026-12-10; **deployed to DEV**, build 0 errors, 158 of 158 model X++ and 214 of 214 .NET tests passed, backup `backup-20261210-0307-d365link`): `FCC_FinD365Link`, `d365Url` in the catalogued query response, schema, connector definition, 2 tests, and main text changes (overdue ranked by vendor in one call, at most 3 calls, 25 rows). **Open:** re-import the connector, paste, publish, try the link from the D365 window and Teams.
- Plans, documentation only (2026-12-10): default answer and caps, D365 links, file export, and keeping files away from the model ([long answers](finance-agent/instructions.md#3-plan-for-long-answers)); [assistant timeout and availability](finance-agent/assistant.md#8-d365-timeout-and-availability-planned); [Teams steps](finance-agent/direct-setup.md#10-use-the-agent-in-microsoft-teams). Backlog FIN-19 to FIN-22, UI-08, UI-09.
- [Agent backlog](backlog.md) (2026-12-10, documentation only): one list of open agent work with ID, priority, status, and owner.
- File housekeeping (2026-12-10): [file management standard](standards/file-management.md), `new-file` skill, and hooks that check new files and audit at the end of a task; the three tester-finding documents merged into [one](finance-agent/tester-findings.md). Only one DEV deployment backup is kept (`backup-20261210-0653-fin06`); other backup names in these notes are records, not restore points. Skill and child agent texts moved to [`finance-agent/agent-texts/`](finance-agent/agent-texts/), one copy each. The published Finance main text is now [`agent-texts/main.md`](finance-agent/agent-texts/main.md); the unpasted cost changes are listed in [agent operations](services/agent-operations.md#1-cost-and-speed).
- **Finance report datasets for the 12 tester findings** (2026-12-10; **deployed to DEV 2026-12-10**; build 0 errors, 156 of 156 model X++ tests passed, backup `backup-20261210-0106-reports`; not compared with D365 reports): vendor aging with cash discount, vendor transactions, vendor payments and customer receipts by bank and method, bank balances, movements, and reconciliations, customer balances, pending items, aging, and payment history; role `FCC_FinBankReader`; three Skill texts; schema and connector definition; `FCC_FinReportTest` (14 tests) and contract tests (214 of 214 .NET tests passed). Existing datasets are unchanged. **Fixed and redeployed the same day** (156 of 156 X++ tests, backup `backup-20261210-0218-vendorpay`): vendor payments were filtered on `VendTrans.Cancel`, which is Yes on ordinary transactions, so none would be returned. Tenant steps done (author, 2026-12-11). **Open:** compare with D365 ([summary](finance-agent/tester-findings.md)).
- **Customer invoice list and all-time sales orders** (2026-12-10; **deployed to DEV 2026-12-10**; build 0 errors, 142 of 142 model X++ tests passed, backup `backup-20261210-0034-custinvoice`): dataset `AR.CustomerInvoices` (`FCC_FinCustomerInvoiceEngine`, receivables role), `fromDate` optional on `SD.SalesOrders`, schema, connector definition, sales-orders Skill text, 2 new tests and 1 changed. **Open:** compare with D365 (connector re-imported, author, 2026-12-11).
- Troubleshooting entries for connector setup errors: `AADSTS50011` redirect URI mismatch, `AADSTS700211` missing federated credential, and a connector that is not in a solution (2026-12-09, documentation only; the portal fixes are the author's steps, and the solution fix is not yet confirmed).
- Finance Intelligence datasets (2026-12-09; **deployed to DEV**, build 0 errors, 11 of 11 new tests and 140 of 140 model X++ tests passed, backup `backup-20261209-ledger`; tenant steps done 2026-12-11, not tested). They answer the eight Finance Agent test questions that had no data ([troubleshooting](troubleshooting.md#finance-agent-questions-that-had-no-data-2026-12-09)): `AP.VendorBalances` (net balance, credit, debit, zero), `AP.VendorsInMultipleCompanies`, `AP.InvoiceSettlement` (partly and fully settled), the `notDueOnly` filter for open vendor and customer invoices, and `SD.SalesOrders`. New: `FCC_FinVendorLedgerEngine`, `FCC_FinSalesEngine`, `FCC_FinLedgerSalesTest` (11 tests), role `FCC_FinSalesReader` with its duty and privilege (synchronized), `vendor-ledger.json`, `sales.json`, six project file entries; changed: request, row, validator, gate, generated catalog, both open-item engines, the JSON schema, and the direct connector definition (needs a re-import). New Skills `vendor-ledger` and `sales-orders` and a main text of 7,961 characters (not pasted). All definitions are Draft. **Author review:** compare the eight answers with D365, and decide the definition of a net vendor balance.
- HR Agent business answers (2026-12-09; **deployed to DEV**, build 0 errors, 129 of 129 model X++ tests passed, backup `backup-20261209-0535-hrmanager`; connector not re-imported, instructions not pasted): role `FCC_HrAgentHrManager`; datasets `EMPLOYEE_PAYSTATEMENTS` (HR manager, payroll), `EMPLOYEE_PERSONAL_DETAILS`, `EMPLOYEE_CONTACTS` (HR), `MY_REVIEWS`, `MY_FEEDBACK`, `TEAM_REVIEWS`, `TEAM_FEEDBACK`, `EMPLOYEE_REVIEWS`, `EMPLOYEE_FEEDBACK` (HR manager); three SysTests. [Details](hr-agent/overview.md#business-answers-2026-12-09).
- Agent cost, speed, and tracking (2026-12-08; **deployed to DEV**; build 0 errors, 126 of 126 model X++ tests passed, backup `backup-20261208-1832-agentlog`; no real agent call checked): `DurationMs` in the shared request log for both agents, read-only log screen, role **Agent request log reader**, retention cleanup, 4 X++ tests, and [agent operations](services/agent-operations.md).
- Tenant setup (2026-12-08): Finance and HR agents **published** to Teams and Microsoft 365 (Finance with two Skills and six actions; HR with 20 read, report, and draft actions and read-only instructions); HR Assistant window turned on in DEV; test user Finance roles limited to `USMF`; two HR app registrations.
- Finance agent Teams icons (2026-12-08) in `finance-agent/assets/app-icons/`, from the head picture the author supplied, made by the same script as the HR icons; not yet uploaded to the agent.
- HR agent app icons (2026-12-05) in `hr-agent/assets/app-icons/`, made by `scripts/build-agent-icons.ps1`; set on `HR Agent` 2026-12-08.
- **Payment journal review (PAY-01 first version; deployed to DEV 2026-12-04, X++ tests passed; not called over HTTP, not tried with the agent):** dataset `AP.PaymentJournalLines` with review flags, class `FCC_FinPaymentReviewEngine`, its own role, 7 tests, new request, row, and response values, error code `JOURNAL_NOT_AVAILABLE`, `paymentReview` in `getUserContext`, JSON Schema, connector definition, and a child agent text. The request log now records the code of an engine refusal. Built on [working defaults](finance-agent/priority-agents.md#9-build-step-d-payment-journal-review-deployed-to-dev) that no owner has approved.
- HR Agent (**deployed to DEV 2026-12-04**, 113 of 113 Finance and HR X++ tests passed; backup `backup-20261204-0753-hrup`): `getUserContext` and connector action (23 actions), instructions with defaults and conversation rules, HR assistant texts in four more languages (drafts; 233 browser checks passed). Connector, agent, and sign-in app are still the author's steps.
- Conversation defaults and behavior (**deployed to DEV 2026-12-04**): operation `getUserContext` (companies, accounting currencies, suggested company, today), connector action, 2 X++ tests (passed), and instructions that stop asking for known values, keep context across follow-ups, lead with the headline, and offer next questions (main text 7,884 characters). BR-24 and BR-25.
- Assistant window language (**deployed to DEV 2026-12-03**, 12 of 12 assistant X++ tests passed): picker and Arabic mirroring styles, administrator on/off setting for both assistants (`EnabledLanguages`, control properties `Languages` and `UserLanguage`), D365 user language suggestion, 3 new X++ tests, 230 browser checks passed, and a 30-question multilingual set (not run).
- [Consultant feedback and gap analysis](finance-agent/priority-agents.md) (2026-12-02): priorities AP invoice, bank reconciliation, AR collection. Documentation only; nothing built. AP-01, PAY-01, and BANK-01 are not implemented (AP-02, AP-03, and the AR step are listed separately); BR-15 changed to allow review flags (author, 2026-12-02); P-3 to P-9 set as working defaults awaiting owner confirmation; AR collection step written the same day: dispute status and the `disputeScope` filter on customer invoice lines (standard `CustDispute`), 2 X++ tests, schema, connector definition, and the reminder-draft rules in the receivables instruction block. Built and deployed to DEV 2026-12-02 (backup `backup-20261202-1941-ar`); 52 X++ tests passed (21 receivables, 11 payables query, 20 security). A test found and fixed one defect before release: the dispute status followed the user's language. Connector re-import, agent instructions, and an agent test are still the author's steps.
- [Consultant workbook, stored in full](finance-agent/consultant-workbook.md) (2026-12-02): all four sheets including the hidden opportunity register (10 areas), the standard D365 process (10 rows), and 12 AI scenarios with their input, decision rule, integration approach, and acceptance test. Scenario IDs carry a `WB-` prefix because the specification already uses `FA-01`. The priorities page now separates the workbook's ratings from the accepted order. Human-control points added to [security](services/security.md#consultant-workbook-human-control-points), illustrative integration approaches to [integrations](services/integrations.md#illustrative-integration-approaches-from-the-consultant-workbook), and data sources to the [data model](data-model.md#5-data-sources-named-by-the-consultant-workbook). Documentation only; **all of it is desired, nothing is built.**
- X++ service `FCC_FinanceAgentService` with role, duty, privileges, and tests; direct and API connector definitions; .NET 10 API.
- Finance Assistant objects (`FCC_FinanceAssistant*`) with Microsoft sign-in and Copilot Studio client libraries.
- Catalogued query objects (`FCC_Fin*`), request log, JSON Schema, and draft semantic model.
- HR Agent: two services, catalogued datasets, CSV, HTML, Excel, and PDF reports, draft documents, HR request queue, seven roles (eight from 2026-12-09), tests for part of it, connector, instructions, playbooks, setup and automation design, and coverage assessment.
- HR Assistant inside D365 as a second profile of the shared assistant control (not deployed). The Finance shared script, style, and page file changed.
- HR datasets for emergency contacts, tax codes, job requirements, course catalogue, employee profile, organization tree, and age distribution; report risks, trends, and KPIs; catalogue tests.
- Fixed before first deployment (code review): pay and payroll aggregates that could identify people, unshared manager journal notes, identifiable sensitive requests, cross-company names and history, home contacts in the directory, request validation, `MY_COMPENSATION`, executive access to movement, employment start dates, failure logging, CSV formula handling.
- HR Assistant artwork (2026-12-02 set of nine frames and a head-only launcher in `hr-agent/assets/hr-assistant/`) built into the model with purple colors. The launcher is the whole head drawn inside a round disc. 178 browser checks passed; not deployed.
- **Purchase invoice review (step B; deployed to DEV 2026-12-03):** five read-only Draft datasets in the catalogued query (`AP.PurchaseOrderLines`, `AP.ProductReceipts`, `AP.VendorInvoices`, `AP.InvoiceMatching`, `AP.DuplicateInvoices`) with matching (AP-02) and duplicate (AP-03) review flags, no tolerance; classes `FCC_FinApReviewEngine` and `FCC_FinApReviewRules`; role, duty, and privilege `FCC_FinApReview*`; 18 tests in `FCC_FinApReviewTest`; pending invoices without an invoice date are included and flagged, the same-number rule also finds posted journal entries, and the related invoice is shown with date, amount, and currency (author, 2026-12-03); new request and row values; JSON Schema and connector definition updated. The model gains a `ProcessAutomation` package reference. Deployed with a backup; 70 of 70 X++ tests passed. Financial close and purchase review are written as child agents with trial steps, not tried; the close action stays (author); the close block leaves the pasted text (author). See [priority-agents.md](finance-agent/priority-agents.md#7-build-step-b-ap-invoice-review-deployed-to-dev).
- Receivables dataset `AR.OpenCustomerInvoices` in the catalogued query (overdue lines, customers by open amount, aging) with its own role; deployed to DEV, 7 X++ tests passed.
- Resizable assistant window for both profiles, remembered per browser (178 browser checks passed; published to DEV).
- Financial close status operation `getFinancialCloseStatus` (tasks of the period close workspace; Draft definition), connector action, and instructions block. deployed to DEV 2026-12-01; tests passed. The model references ApplicationWorkspaces.
- Shared audit log: Finance now writes to `FCC_AgentAuditLog` (`Agent` = `Finance`) with generic `Subject` and `Detail` columns; the four Finance test classes read it. `FCC_FinAuditLog` keeps older rows. Source built and deployed to DEV; Finance tests not yet rerun.
- Common instructions for every agent (voice: positive, White Gulf Arabic, scope and security first) in `standards/agent-common-instructions.md`; Finance instructions tightened to fit the instructions field (7,855 characters with every optional block) and given a Gulf style section. Not yet pasted into an agent.
- `runFinancialQuery` as a pass-through in `FCC_FinanceAgentService` and an action of the existing connector definition (one connector, five actions), and an optional receivables instruction block (deployed to DEV 2026-12-01; connector not re-imported, block not pasted).
- Request logging of the three Finance Agent operations in `FCC_FinAuditLog`, including refusals and failures; no data is returned if logging fails. Deployed to DEV; X++ tests passed.
- Finance Agent review of 2026-12-01 recorded with the response; order of work accepted.
- Shared agent objects `FCC_AgentGuard` and `FCC_AgentAuditLog`; agent blueprint. Model reference to **Leave**.

**Fixed**
- HR evaluation findings (2026-12-09; **not built, deployed, or pasted**): employment verification uses the job title instead of the employment type; four instruction rules. [Evaluation results](hr-agent/agent-setup.md#evaluation).
- HR Assistant window (2026-12-08, deployed to DEV): the greeting no longer says requests are recorded, and five suggestions that need request actions are removed, in all five languages. Browser tests updated, not run.
- Code review of 2026-12-08, **deployed to DEV the same day** (build 0 errors; 122 of 122 model X++ tests and 190 of 190 .NET tests passed; the connector definition is not yet re-imported): purchase review no longer reads pending invoice records whose posting job has run; quantity flags work for return orders and credit notes; `getUserContext` always lists the user's own company; the query schema accepts the payment review flags; the direct connector definition no longer holds an unresolved reference and its field types and descriptions are corrected.
- HR requests were rejected as invalid by a mistyped validation pattern (`FCC_AgentGuard::isPlainText`); two HR test helpers collided on a blank party number. All 111 Finance and HR X++ tests pass (2026-12-04; backups `backup-20261204-0625-ctxhr` and `-0630-testfix`).
- A contract test still expected three actions in the direct connector definition; it now checks the exact five (2026-12-03; 176 of 176 pass).

**Changed**
- Vendor balance questions and rankings by amount owed use all vendor transactions (`AP.VendorTransactions`), not the open invoice summary (2026-12-10, agent texts only; not pasted, published, or tried).
- Removed the obsolete HR chest-label script and the two original HR frames (2026-12-10).
- HR Agent is read-only by decision (author, 2026-12-09, HR-11): `submitHrRequest`, `getHrRequests`, and `decideHrRequest` are removed from the connector (23 to 20 actions; X++ operations remain), the instructions no longer offer requests, and `getOrganizationChart` returns direct reports only without an HR role. **X++ deployed to DEV; connector not re-imported.**
- Instructions (2026-12-08, not pasted): Finance overdue totals in one query and 100 lines per page; HR analytics through `getHrData` so five actions can be removed.
- Agent instructions: long answers are summarized with at most 10 rows (not yet published to the agent).
- Catalogued query engine split into a shared base and one class per domain; payables tests must be rerun.
- Agent instructions are one shared block plus one block per connector path.
- Documentation reorganized and brought up to the current state.

**Security**
- Per-company authorization in X++; delegated access only; no write tools.
- HR Agent: per-dataset roles; own pay and personal data returned only to the person, bank numbers masked; totals with small groups withheld; request text restricted. **The agent writes nothing** (since 2026-12-09). Individual and group pay statements go to the HR manager and payroll roles only (`EMPLOYEE_PAYSTATEMENTS`); the log does not record whose pay was read.
- Assistant shown only to users with finance access, off until an administrator turns it on.
- Organization-wide end user access to the agent chosen; D365 data access is unchanged.
- [Security findings](services/security.md#findings-in-earlier-model-objects) in earlier model objects are **out of scope** for the agent work (author decision, 2026-12-01). DEV is used to demonstrate agent development.

### Done

- [x] 2026-12-02: after the DEV import, the web server and batch service were restarted and 27 assistant resource files copied to the web root; the assistant window browser test passes 178/178. **Not done:** X++ tests (HR 27 and four Finance classes) not run; roles not assigned.

- [x] 2026-12-02: HR Agent, HR Assistant objects, and the shared audit log imported into DEV, built (0 errors), and the database synchronized (3 tables, 7 roles, 4 duties, 4 privileges). Web server not restarted; assistant resource files not copied; no test run.

- [x] Model deployed to DEV and database synchronized; 45 of 45 X++ tests passed (2026-11-30).
- [x] Finance Agent reader assigned to the test user for `USMF`; other company denied.
- [x] Direct connector and agent core tests; aging confirmed live by the author (results not captured).
- [x] Assistant app registration, published agent, and resource files in DEV.

### Open

- [ ] HR evaluation fixes: build, deploy, and test the letter; paste the instructions; add expected answers and rerun (about 250 credits).
- [ ] Find why the evaluation fails under the HR test account. Likely related: the HR connector was not shared with that account (error seen 2026-12-09, "does not have permission to custom connector"); share it (Can use), then retest.
- [x] Request log changes deployed to DEV and tested (2026-12-08).
- [x] A real Finance agent call is in the log with its duration (2026-12-08).
- [x] Log screen opened and checked (2026-12-08); two headings are cut off (cosmetic, not fixed).
- [ ] Measure the [baseline](services/agent-operations.md#3-measuring-a-change), paste the new instructions, and measure again.
- [x] Harness confirmed: both agents on the Microsoft Copilot harness, model Auto (2026-12-08).
- [ ] Set credit limits (waiting for the development head, 2026-12-08).
- [ ] Decide retention and log readers.
- [ ] Backlog, low priority (author, 2026-12-08): [Application Insights](services/agent-operations.md#2-what-is-tracked) for end-to-end response times.
- [x] HR test failures fixed and redeployed; 27 of 27 pass (2026-12-04).
- [ ] Conversation defaults (deployed 2026-12-04): update the connector, add `getUserContext` to the main and child agents, paste the instructions, and run trial steps 1 to 12.
- [ ] Paste the current instructions into the agent, publish, and rerun the agent tests.
- [ ] Paging, timeout, and failure tests.
- [ ] Run the [assistant live tests](finance-agent/assistant.md#live-tests-still-to-do) and check a real file download.
- [ ] Confirm organization-wide access is set, every tool uses end-user credentials, and test with a second user.
- [x] Malayalam dictation and single Arabic deployed to DEV (script only, 2026-12-02).
- [ ] Window translations are drafts: native speakers must review them ([LN-09](standards/language-support.md)).
- [x] Finished window language work deployed to DEV (2026-12-03).
- [ ] Check the window languages in D365 and run the agent question set ([handoff](handoff.md#open-work-window-language-and-the-language-switch)).
- [ ] Test each dictation language with a microphone and see [language support](standards/language-support.md#7-open-decisions).
- [ ] Approve voice dictation, the assistant access list, names, and third-party notices (artwork logos approved 2026-12-02).
- [ ] Reconcile the catalogued query with the three operations; name an approver for metric definitions.
- [x] Request logging, receivables, and window resizing deployed to DEV; 54 of 54 X++ tests passed (2026-12-01); with the close status and pass-through, 59 of 59.
- [ ] [Review step 0](finance-agent/review-feedback.md#4-accepted-order-and-progress): check the log record of a real agent call; reload with **Ctrl+F5** and try the window resize. No finance approver for now; definitions stay Draft.

- [x] Instructions field: about 8,000 characters, each child agent with its own (confirmed by the author, 2026-12-03). Child agents answer the user themselves.
- [ ] Confirm that the Arabic replies read naturally to a Gulf Arabic speaker.
- [ ] Tenant steps ([list](finance-agent/direct-setup.md#7-new-actions-in-the-same-connector-close-status-and-the-catalogued-query)): re-import the connector, add the two new actions to the agent, paste the receivables and short-answer blocks, set up the close child agent, assign the receivables role to a test user, and compare figures with D365.
- [ ] Publish the long answer instructions; build [file output](finance-agent/instructions.md#3-plan-for-long-answers) after the data protection approval.
- [ ] Design [agent usage tracking](handoff.md#open-request-agent-usage-tracking) after the privacy decisions.
- [ ] HR Assistant (deployed to DEV, not set up): approve the artwork colors and role mapping, set it up, and retest the Finance Assistant live.
- [ ] HR Agent: assign roles, link a test user to an employee, create connector and agent ([steps](hr-agent/overview.md#what-you-need-to-do)).
- [ ] HR Agent: HR-11 is resolved (read-only, 2026-12-09); settle the rest of HR-01 to HR-10, approve privacy handling, and answer the nine open business questions (3, 10, 13, 15, 16, 17, 23, 24, 26).
- [ ] HR business answers (2026-12-09; deployed to DEV, tests passed): re-import the connector (20 actions), assign `FCC_HrAgentHrManager` to a test user, paste the instructions, and test files. Still to build: policies from D365 (where?), Arabic in PDF, the HR manager's pending-action alert (which actions?).
- [ ] Consultant workbook ([author review list](finance-agent/consultant-workbook.md#8-author-review)): name the consultant and approver; confirm the source of the success measures and of PAY-01 under priority 1; set the thresholds the scenarios leave open; decide which approaches may become write operations; check menu paths in DEV; decide whether cash application, journals, close, budget, fixed assets, and inventory enter the build order.
- [ ] Purchase invoice review: assign the role to the test user for `USMF`, re-import the connector, set up the financial close and purchase review child agents, run the [child agent trial](finance-agent/instructions.md#trial-steps), compare with D365, and time matching and duplicates.
- [ ] Payment review: confirm the [working defaults](finance-agent/priority-agents.md#9-build-step-d-payment-journal-review-deployed-to-dev), create an unposted `USMF` payment journal by proposal, assign the role, re-import the connector, create the child agent, and compare with D365.
- [ ] Backlog: [AP invoice file reading (AP-01)](finance-agent/priority-agents.md#8-backlog-ap-invoice-file-reading-ap-01), set aside by the author (2026-12-03).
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
