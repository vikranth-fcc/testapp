# Handoff: where the work stands

> Status: **Current**, 2026-12-11. Written so that another person or AI assistant account, or a fresh chat window, can continue. Update it when work changes hands, and remove what the other documents already cover.

**Contents:** [Start here](#start-here) · [Repository state](#repository-state) · [Next work](#next-work) · [Open work: window language](#open-work-window-language-and-the-language-switch) · [Starting a new window](#starting-a-new-window) · [Open request: usage tracking](#open-request-agent-usage-tracking) · [Working rules](#working-rules) · [How to verify and deploy](#how-to-verify-and-deploy) · [What is not in Git](#what-is-not-in-git)

## Start here

1. Read [CLAUDE.md](../../.claude/CLAUDE.md), then the [documentation index](README.md).
2. Read [the release notes](release-notes.md): the state of each component and the open checklist.
3. Run `git status` and `scripts/sync-model.ps1 Check` before changing anything.

| Topic | Document |
|---|---|
| Finance Agent | [overview](finance-agent/overview.md) |
| Finance Assistant inside D365 | [assistant](finance-agent/assistant.md) |
| Finance Intelligence program | [architecture and open decisions](finance-intelligence/architecture.md), [capability map](finance-intelligence/capability-map.md) |
| HR Agent | [overview](hr-agent/overview.md) |

## Repository state

Checked on 2026-12-05.

| Item | State |
|---|---|
| `main` | Includes the work up to pull request 17 (payment review documentation), 2026-12-04 |
| Current branch | `feature/finance-intelligence-architecture` |
| DEV compared with the repository | **Source identical** (411 files) after the minimum age and petty cash deployment of 2026-12-11; 173 of 173 model X++ tests passed. The 27 assistant resource files on the web root were identical on 2026-12-05. One backup is kept (2026-12-11): `Documents\FinanceAgent\backup-20261211-1729-ledger`, taken before that deployment; backup names elsewhere in the documents are records of past runs |

On another computer, clone the repository and check out `main`.

## Next work

All open items are listed in the [backlog](backlog.md). This table adds deployment and test detail for the current workstreams.

| Area | Next step | Waiting for |
|---|---|---|
| Finance reports for the 12 tester findings (2026-12-10) | **Deployed to DEV** (build 0 errors, 156 of 156 model X++ tests passed, 214 .NET tests passed, backup `backup-20261210-0106-reports`, script `deploy-20261210-reports.ps1`). Committed and pushed 2026-12-10. The vendor payments filter fix is deployed too (156 of 156 passed again, backup `backup-20261210-0218-vendorpay`). [Tester findings](finance-agent/tester-findings.md), [tenant steps](finance-agent/direct-setup.md#9-finance-report-datasets). Author confirmed 2026-12-11 that roles, connector, Skills, instructions, and publish are done; **testing is pending** | Author with the finance coordinator |
| General ledger, consultant FA-005, 006, 009, 011, 020 | **Deployed to DEV** 2026-12-11 (build 0 errors, 172 of 172 model X++ and 249 .NET tests passed, backup `backup-20261211-0323-ledger`), committed and pushed. [Tenant steps](finance-agent/direct-setup.md#11-general-ledger-datasets) done (author, 2026-12-11). Calls for FA-005, 006, 009 and one for FA-011/020 succeeded as Admin; figures not checked. **Test**, including the ledger role without Admin | Author |
| Minimum age (FA-016) and petty cash expenses (FA-017), 2026-12-11 | **Deployed to DEV** (build 0 errors, 173 of 173 model X++ and 255 of 255 .NET tests passed, backup `backup-20261211-1729-ledger`), not committed. Re-import the connector (`Documents\FinanceAgent`, suffix `fa016-017`), paste `bank-reports`, `ledger-reports`, and its description, publish, test | Author |
| Ledger balances and trial balance (FIN-12), fixed asset acquisitions (FIN-29, data part of FA-010), page links for the other datasets (FIN-20), 2026-12-11 | Deployed to DEV 2026-12-12 (182 of 182 X++ tests, 271 of 271 .NET tests passed); not tried with the agent. Next: assign `FCC_FinAssetReader`, re-import the connector, create the Skill `fixed-asset-reports`, paste the texts ([steps](finance-agent/direct-setup.md#12-balances-fixed-asset-acquisitions-and-page-links-deployed-to-dev-2026-12-12)) | Author: tenant steps |
| Customer invoice list and all-time sales orders (2026-12-10) | **Deployed to DEV** (build 0 errors, 142 of 142 model X++ tests passed, backup `backup-20261210-0034-custinvoice`, script `deploy-20261210-custinvoice.ps1`). Tenant steps done (author, 2026-12-11); not tested | Author |
| Finance Agent test round 2026-12-09 | Eight questions had no data. The fix is **deployed to DEV** (build 0 errors, 140 of 140 model X++ tests passed, backup `backup-20261209-ledger`). Tenant steps done (author, 2026-12-11). Run the [eight checks](finance-agent/testing-and-release.md#vendor-ledger-and-sales-order-tests-2026-12-09-not-run). See [direct setup, section 8](finance-agent/direct-setup.md#8-vendor-ledger-and-sales-order-datasets) | Author |
| Finance Assistant | [Live tests](finance-agent/assistant.md#live-tests-still-to-do): a second user, visibility without finance access, a real file download, dictation | Author |
| Dictation | It was turned on in DEV on 2026-11-30. Turn it off if privacy approval is missing | Security owner |
| Finance Agent | Paste the current instructions into the agent, publish, and retest | Author |
| Consultant priorities (AP invoice, bank, AR) | Read the [gap analysis](finance-agent/priority-agents.md) and the [full consultant workbook](finance-agent/consultant-workbook.md) (all four sheets stored, desired not built; its [author review list](finance-agent/consultant-workbook.md#8-author-review) is open); BR-15 changed; P-3 to P-9 are working defaults. Step A (AR collection with disputes and reminder-draft rules) is **built, tested (52 passed), and deployed to DEV**, committed; the connector re-import, instructions, and agent test are the author's steps. Step B (AP) is deployed to DEV | Author |
| Finance Agent roadmap | [Accepted order](finance-agent/review-feedback.md#4-accepted-order-and-progress), steps 0 and 1 are deployed in part; next are the live checks and the remaining foundation items | Author |
| Financial close status | Deployed to DEV 2026-12-01 (4 tests passed); do the [tenant steps](finance-agent/direct-setup.md#7-new-actions-in-the-same-connector-close-status-and-the-catalogued-query): re-import the connector, add the actions. The close action stays, with its rules in a [child agent](finance-agent/instructions.md#2d-financial-close-child-agent-draft-not-tried) (author, 2026-12-03; not tried) | Author |
| Common voice block | [Written](standards/agent-common-instructions.md); paste first in every agent; one change from the author's text needs confirmation (reply in the user's language, not always Arabic) | Author |
| Long answers | Publish the updated instructions; then [file output](finance-agent/instructions.md#3-plan-for-long-answers) | Author |
| Catalogued query | Call it over HTTP as a real user and compare `USMF` figures with the three operations; then add it to the connector and agent | A signed-in test |
| Finance Intelligence | Analysis layer: period comparison needs history (daily snapshots or posted transactions) | Decision; definitions have no approver |
| HR Agent and HR Assistant | Everything buildable without the tenant is deployed to DEV (2026-12-04). Next: connector, agent, Entra apps, assistant settings from the package in `Documents\HrAgent` ([setup](hr-agent/agent-setup.md)); HR-11 is resolved (read-only); privacy decisions; file download flow; then re-import the connector (20 actions) for the [business answer changes](hr-agent/overview.md#business-answers-2026-12-09), deployed to DEV 2026-12-09 | Author |
| Window language and language switch | Deployed to DEV; [check it](#open-work-window-language-and-the-language-switch) | Author |
| Conversation defaults (asked 2026-12-03) | Deployed to DEV 2026-12-04; tenant steps: [setup](finance-agent/direct-setup.md#conversation-defaults-2026-12-03). Paste-ready texts and connector are in `Documents\FinanceAgent` with the suffix `20261203-defaults` | Author |
| Earlier model objects | **Out of scope** (author decision, 2026-12-01): the [findings](services/security.md#findings-in-earlier-model-objects) are recorded but not worked on. Do not raise them again for the agent work | None |

## Open work: consultant priorities (AP invoice, bank reconciliation, AR collection)

Asked 2026-12-02 from the consultant workbook. Full analysis, decisions P-1 to P-9, and order: [priority-agents.md](finance-agent/priority-agents.md). Decided by the author: order is the proposed one (AR, then AP, then bank), and [BR-15](functional-specification.md) now allows review flags. P-3 to P-9 are working defaults awaiting the owners.

| Step | State |
|---|---|
| A. AR collection: dispute status and `disputeScope` filter, reminder-draft rules | **Done in DEV** (built, 52 X++ tests passed), committed 2026-12-03. Author's steps left: re-import the connector, paste the instructions, test with the agent |
| B. AP: datasets for purchase order lines, product receipts, pending and posted vendor invoices; then AP-02 matching and AP-03 duplicate flags | **Deployed to DEV 2026-12-03, 70 of 70 X++ tests passed;** committed and pushed 2026-12-03 (`271b9a5`). Author's steps left: assign the role to the test user (`USMF`), re-import the connector, set up both child agents, run the [child agent trial](finance-agent/instructions.md#trial-steps), compare with D365 ([state](finance-agent/priority-agents.md#7-build-step-b-ap-invoice-review-deployed-to-dev)) |
| C. AP-01 invoice extraction | [Backlog, open](finance-agent/priority-agents.md#8-backlog-ap-invoice-file-reading-ap-01): set aside by the author, 2026-12-03 |
| D. PAY-01 payment journal review | [First version](finance-agent/priority-agents.md#9-build-step-d-payment-journal-review-deployed-to-dev) merged (pull request 15) and deployed to DEV 2026-12-04; author's tenant steps and a real journal comparison are open |
| E. Bank reconciliation | Not started; needs a decision in priority-agents.md section 5 |

**Local files (not in Git, they hold environment details):** `Documents\FinanceAgent` and `Documents\HrAgent` on the development VM. The top level holds only current files (filled-in connector, browser tasks, and the one latest deployment backup); `logs` holds deploy scripts and output; `archive` holds superseded versions. Agent texts are not kept there: paste them from the [Finance instructions](finance-agent/instructions.md) and [HR instructions](hr-agent/instructions.md) in the repository.

**Lessons from step A:** a test caught that `enum2Str` returns the user-language label, so use `enum2Symbol` for values that leave D365; `CustDispute.ReasonTableRef` is a unique key, so test rows need distinct values; the instruction text is within about 30 characters of its budget, so a new rule needs a cut elsewhere. The compile and partial deploy procedure used is [4.8](deployment-guide.md#48-deploying-part-of-the-model) (script of the evening: back up, stop batch, copy named files, `xppc` into the package store, restart; test with `vstest.console.exe` and `/TestAdapterPath` set to the `jalba1yr.dr0` folder under the Visual Studio 2022 Professional extensions).

## Open work: window language and the language switch

Asked by the author on 2026-12-02; completed in the source on 2026-12-03. Requirements and states are in [language support](standards/language-support.md) (LN-01 to LN-12).

**Decisions made:** Arabic is one entry without a region; languages are Arabic, Hindi, Telugu, Malayalam, English; first-open picker and globe button; one choice drives texts, quick questions, and (on an explicit choice) dictation; each assistant has its own administrator on/off setting, empty meaning all; numbers and dates stay as D365 shows them; all translations are **drafts**. The resize grip stays top left in Arabic.

**Verified (2026-12-03):** 230 browser checks passed; text generator check passed; deployed to DEV with 0 build errors; 12 of 12 assistant X++ tests passed.

**Left to do**

1. **Check in D365:** setup dialogs (clear languages, refuse none), picker, Arabic window, D365 user language suggestion, both assistants, real microphone.
2. **Agent:** paste the [common instructions](standards/agent-common-instructions.md), publish, and run [`multilingual-questions.csv`](../../finance-agent/assistant-tests/multilingual-questions.csv) in the Copilot Studio **Evaluate** tab. Its questions use `USMF` and 2026-11-29.
3. **Review:** native speakers for the window texts and questions; decide on HR translations (OD-LN-4).

## Starting a new window

Several windows on one folder overwrite each other. Either give them tasks that touch different files, or give each window its own worktree: `git worktree add ..\testapp-<task> -b feature/<task>`. Never run two deployments to D365 at the same time.

To keep the cost down, tell each window its task and let it read only [this handoff](handoff.md) and the one document of that task. Suggested openings:

| Window | Opening |
|---|---|
| Window language | Read `.github/docs/handoff.md` and `.github/docs/standards/language-support.md`. Help with the D365 check of the window languages. Do not deploy without asking |
| Finance Agent | Read `.github/docs/handoff.md` and `.github/docs/finance-agent/review-feedback.md`. Continue the next step of the accepted order. Do not deploy |
| HR Agent | Read `.github/docs/handoff.md` and `.github/docs/hr-agent/overview.md`. Continue where it left off. Do not deploy |
| AP invoice (step B) | Read `.github/docs/handoff.md` and `.github/docs/finance-agent/priority-agents.md`. Step B is in DEV: help with the child agent trial results. Do not deploy or commit |
| Agent evaluation | Read `.github/docs/handoff.md`. Run and score `finance-agent/assistant-tests/multilingual-questions.csv` with the author |

**Commit before opening new windows**, so that each starts from a known state.

## Open request: agent usage tracking

Asked on 2026-12-01. **Nothing is designed or built.**

**Requested:** for each agent, record the agent name, who uses it, their chat history, credits used, and the questions it refused or failed to answer, to improve the agent over time.

**Since 2026-12-08:** cost, speed, and tracking are described in [agent operations](services/agent-operations.md). Call timing, a log screen, a reader role, a retention cleanup, and shorter-path instructions are committed on this branch (not pushed). The D365 part is **deployed to DEV** (126 of 126 X++ tests; backup `backup-20261208-1832-agentlog`); the instructions are **not pasted** (tasks in `Documents\FinanceAgent\browser-tasks-20261208-run.md`). Chat history, credits per question, and refused questions are still not captured.

**What exists:** the request logs (the shared `FCC_AgentAuditLog` for every agent; `FCC_FinAuditLog` holds only earlier Finance rows) hold no conversation text. The three Finance Agent operations are logged in DEV since 2026-12-01. The assistant window keeps no history.

**Findings from Microsoft documentation, not yet verified in this tenant**

| Need | Finding |
|---|---|
| Chat history | [Transcripts are saved in Dataverse](https://learn.microsoft.com/microsoft-copilot-studio/admin-transcript-controls), by default for [30 days](https://learn.microsoft.com/microsoft-copilot-studio/guidance/sec-gov-phase5#compliance-and-auditing), with stated exclusions. Confirm that this agent's conversations appear. Viewing needs the Bot Transcript Viewer role |
| Credits | [Reports in the Power Platform admin center](https://learn.microsoft.com/power-platform/admin/manage-copilot-studio-copilot-credits-capacity#view-summary-information) show consumption by environment and agent. Consumption by user is described for standard-harness agents only. Nothing per conversation or message |
| Refused and failed questions | No ready report was confirmed. Would need capture and classification rules |
| Reinforcement learning | No supported way to train the model this way was identified. The realistic loop: collect failures, improve instructions and tools, add them to an evaluation set, retest |

**Decisions needed before design:** where history is stored; retention; who may read it; whether users are told; whether the D365 assistant alone is captured or also Teams and Copilot Studio; and privacy and legal approval, since conversations can contain financial and personal data.

## Working rules

Standing instructions from the author:

- Commit, push, deploy, import, synchronize, or restart D365 **only when asked**. An approval covers that action only.
- Never overwrite or discard changes you did not make. Check the package store before an import or export.
- Read-only agents: no write tools, no free-form queries. Do not invent finance or HR policy; mark unknowns.
- Update the documents in the same piece of work.

## How to verify and deploy

**Compile without touching D365:** copy `metadata/FCC_KFASCustomization` to an empty temporary folder, then run `xppc.exe` with `-metadata=<folder holding that copy>`, `-modelmodule=FCC_KFASCustomization`, `-referenceFolder=<package store>`, `-refPath=<package store>\bin`, and temporary `-output` and `-log` paths. Compiling against the live package store changes the deployed metadata.

**Other checks**

| Check | Command |
|---|---|
| Assistant browser tests | `python finance-agent/assistant-tests/test_widget.py` (needs Playwright and Microsoft Edge) |
| Semantic catalog | `python scripts/build-semantic-catalog.py --check` |
| Documentation links | `python .claude/hooks/docs_sync_check.py links` |
| API tests | `dotnet test finance-agent/api/tests/FinanceAgent.Tests` |
| X++ tests | `vstest.console.exe <model dll>` with the Dynamics 365 Visual Studio extension folder as `/TestAdapterPath` |

**Deploy to DEV** ([guide](deployment-guide.md)): confirm the differences are expected; back up `bin`, `XppMetadata`, source, and descriptor of the model; stop the batch service and the web server; import; build; synchronize only the changed tables and security objects; check the table columns; restart; run the tests. After a command-line build, also [copy the assistant resource files](deployment-guide.md#46-finance-assistant-in-d365).

Learned the hard way: hand-written object XML with properties out of order is [silently ignored](troubleshooting.md).

**Tenant, 2026-12-08 (done with Claude in Chrome):** `finance_agent` and `HR Agent` are both **published** to Teams and Microsoft 365. HR has 20 read, report, and draft actions, [read-only instructions](hr-agent/instructions.md), and [first tests](hr-agent/overview.md#preview-tests-2026-12-08) passed. The **HR Assistant window in D365 is turned on** (dictation off) and opens on the home page; sign-in and a first chat there are not done. The DEV test user was given the three Finance roles for `USMF` only; a later check found no company limit saved on any agent role (see [security](services/security.md#tenant-changes-2026-12-08)). The finance consultant is testing. Open browser tasks (author approved 2026-12-08) are in `Documents\FinanceAgent\browser-tasks-20261208.md`. **Left:** first sign-in in both HR places; org catalog submission so other users find the agents in Teams; HR-11, privacy, an ordinary HR test user, and the download flow; run the updated assistant browser tests (Playwright is not installed on this VM).

## What is not in Git

| Item | Where |
|---|---|
| Tenant ID, application IDs, agent connection string | D365 **Finance Assistant setup**, Microsoft Entra ID, and Copilot Studio |
| Environment address and test users | D365 and the environment administrator |
| Deployment backups, build logs, test results, live test script | The `Documents\FinanceAgent` folder of the Windows user on the development VM |
| Temporary generator and patch scripts, test browser environment | Temporary folders; may disappear. The committed or working-tree files are the source of truth |
