# Handoff: where the work stands

> Status: **Current**, 2026-12-03. Written so that another person or AI assistant account, or a fresh chat window, can continue. Update it when work changes hands, and remove what the other documents already cover.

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

Checked on 2026-12-01.

| Item | State |
|---|---|
| `main` | Includes pull requests up to number 6 (Finance Assistant) |
| Current branch | `feature/finance-intelligence-architecture`, pushed through commit `e404925` (2026-12-01); no pull request yet |
| On the branch, not in `main` | Finance Intelligence query layer and documents, HR Agent source and documents, shared agent objects, documentation reorganization, edits to `.claude/` and `CONTRIBUTING.md`, the Finance work of 2026-12-01 (logging, receivables, close status, resizing), and the HR artwork, committed together as work in progress |
| DEV compared with the repository | **Identical, apart from the unfinished language script, since 2026-12-02 (evening, after the receivables dispute step: built, 52 tests passed, web server restarted)**; the purchase invoice review (step B) was deployed on 2026-12-03; only the unfinished language script differs. Earlier the same day: the model (including HR Agent, HR Assistant, and the shared audit log) was imported, built, and its database synchronized. The web server (AOS) has not been restarted since, so the new code is not yet running. Assistant resource files for the HR Assistant and the shared control are not copied to `WebRoot` |

On another computer, clone the repository and check out the branch. `main` has one merge commit that this branch does not have; merge it before raising a pull request. The first commit mixes separate pieces of work, so review it with that in mind.

## Next work

| Area | Next step | Waiting for |
|---|---|---|
| Finance Assistant | [Live tests](finance-agent/assistant.md#live-tests-still-to-do): a second user, visibility without finance access, a real file download, dictation | Author |
| Dictation | It was turned on in DEV on 2026-11-30. Turn it off if privacy approval is missing | Security owner |
| Finance Agent | Paste the current instructions into the agent, publish, and retest | Author |
| Consultant priorities (AP invoice, bank, AR) | Read the [gap analysis](finance-agent/priority-agents.md) and the [full consultant workbook](finance-agent/consultant-workbook.md) (all four sheets stored, desired not built; its [author review list](finance-agent/consultant-workbook.md#8-author-review) is open); BR-15 changed; P-3 to P-9 are working defaults. Step A (AR collection with disputes and reminder-draft rules) is **built, tested (52 passed), and deployed to DEV**, committed; the connector re-import, instructions, and agent test are the author's steps. Step B (AP) is deployed to DEV | Author |
| Finance Agent roadmap | [Accepted order](finance-agent/review-feedback.md#4-accepted-order-and-progress), steps 0 and 1 are deployed in part; next are the live checks and the remaining foundation items | Author |
| Financial close status | Deployed to DEV 2026-12-01 (4 tests passed); do the [tenant steps](finance-agent/direct-setup.md#7-new-actions-in-the-same-connector-close-status-and-the-catalogued-query): re-import the connector, add the catalogued query action to the agent. The close action and its [block](finance-agent/instructions.md#2d-financial-close-block-optional) are to be removed from the agent (author, 2026-12-03) | Author |
| Common voice block | [Written](standards/agent-common-instructions.md); paste first in every agent; one change from the author's text needs confirmation (reply in the user's language, not always Arabic) | Author |
| Long answers | Publish the updated instructions; then [file output](finance-agent/instructions.md#3-plan-for-long-answers) | Author |
| Catalogued query | Call it over HTTP as a real user and compare `USMF` figures with the three operations; then add it to the connector and agent | A signed-in test |
| Finance Intelligence | Analysis layer: period comparison needs history (daily snapshots or posted transactions) | Decision; definitions have no approver |
| HR Agent and HR Assistant | Deployed to DEV 2026-12-02 (code and database). **Done, with your approval (HR-11 included):** web server (IIS Express) and batch service restarted; 27 assistant resource files copied to the web root (backup in `Documents\FinanceAgent\webroot-resources-backup-20261202-1231`); browser test of the assistant window passes 178/178. **Left off at:** running the 27 HR X++ tests and the four changed Finance test classes with `vstest.console.exe` against the model DLL (test adapter path not yet found), then assigning HR roles to a test user (user and worker link to be named). Then you: connector, agent, Entra app, assistant settings ([steps](hr-agent/overview.md#what-you-need-to-do)) | Author |
| Window language and language switch | Half built; see [the section below](#open-work-window-language-and-the-language-switch). Dictation in five languages is deployed; the translated window and the admin on/off setting are not finished | Next window |
| Earlier model objects | **Out of scope** (author decision, 2026-12-01): the [findings](services/security.md#findings-in-earlier-model-objects) are recorded but not worked on. Do not raise them again for the agent work | None |

## Open work: consultant priorities (AP invoice, bank reconciliation, AR collection)

Asked 2026-12-02 from the consultant workbook. Full analysis, decisions P-1 to P-9, and order: [priority-agents.md](finance-agent/priority-agents.md). Decided by the author: order is the proposed one (AR, then AP, then bank), and [BR-15](functional-specification.md) now allows review flags. P-3 to P-9 are working defaults awaiting the owners.

| Step | State |
|---|---|
| A. AR collection: dispute status and `disputeScope` filter, reminder-draft rules | **Done in DEV** (built, 52 X++ tests passed), committed 2026-12-03. Author's steps left: re-import the connector, paste the instructions, test with the agent |
| B. AP: datasets for purchase order lines, product receipts, pending and posted vendor invoices; then AP-02 matching and AP-03 duplicate flags | **Deployed to DEV 2026-12-03, 70 of 70 X++ tests passed;** committed and pushed 2026-12-03 (`271b9a5`). Author's steps left: assign the role to the test user (`USMF`), re-import the connector, remove the close action, run the [child agent trial](finance-agent/instructions.md#trial-steps), compare with D365 ([state](finance-agent/priority-agents.md#7-build-step-b-ap-invoice-review-deployed-to-dev)) |
| C. AP-01 invoice extraction, D. PAY-01, E. bank reconciliation | Not started; each needs a decision in priority-agents.md section 5 |

**Local files for step A (not in Git, they hold environment details):** in `Documents\FinanceAgent` on the development VM: `finance-agent-d365-direct.<environment>.20261202.swagger.json` (connector, host and tenant filled in) and `agent-instructions-20261202.txt` (the text to paste, 7,974 characters; 8,095 if line breaks count twice; if refused, remove the close block).

**Lessons from step A:** a test caught that `enum2Str` returns the user-language label, so use `enum2Symbol` for values that leave D365; `CustDispute.ReasonTableRef` is a unique key, so test rows need distinct values; the instruction text is within about 30 characters of its budget, so a new rule needs a cut elsewhere. The compile and partial deploy procedure used is [4.8](deployment-guide.md#48-deploying-part-of-the-model) (script of the evening: back up, stop batch, copy named files, `xppc` into the package store, restart; test with `vstest.console.exe` and `/TestAdapterPath` set to the `jalba1yr.dr0` folder under the Visual Studio 2022 Professional extensions).

## Open work: window language and the language switch

Asked by the author on 2026-12-02. Requirements and numbering are in [language support](standards/language-support.md) (LN-01 to LN-12). **Uncommitted when this was written.**

**Decisions made**

- Arabic is one entry, without a region. Languages: Arabic, Hindi, Telugu, Malayalam, English.
- Users choose the window language: a first-open picker (each language shown in its own script), plus a globe button in the title bar. One choice drives the window texts, the quick-question buttons, and (on an explicit choice) dictation.
- An administrator can switch each language on or off in the setup dialog, like the other settings. Empty setting means all languages. One language only means no picker.
- Numbers and dates stay as D365 shows them. Arabic mirrors the whole window.
- All translations are **drafts**; no native speaker has reviewed them.

**Done (in the working tree, not committed, not deployed)**

| Item | Where |
|---|---|
| Readable draft translations: 46 window texts, plus Finance greeting, placeholder, footer, and three suggested questions, in five languages | `finance-agent/assistant-text/strings.json` |
| Generator and consistency check (same keys and placeholders in every language) | `scripts/build-assistant-text.py` (`--check` passed) |
| Script changes in `FCC_FinanceAssistantControl.js`: generated text block, picker, globe, mirrored layout through `dir`, `config.languages` filter for the picker and the dictation list, per-language quick questions, shared language key `fcc-fa-ui-language` | `Scripts` folder under `metadata` |
| Dictation: single Arabic and Malayalam | **Deployed to DEV** 2026-12-02 (an earlier version of the script) |

**Not done**

1. **Styles** (`FCC_FinanceAssistant.css`): picker look (`.fcc-fa-picker`, `.fcc-fa-languages`, `.fcc-fa-current`); right-to-left bubbles (`.fcc-fa-user { margin-left: auto }` and the two `border-bottom-*-radius` rules need logical properties such as `margin-inline-start` and `border-end-start-radius`); check the header and resize grip when mirrored.
2. **Admin on/off setting (X++).** Add `EnabledLanguages` (string, 60) to `FCC_FinanceAssistantParameters`, with codes `ar,hi,te,ml,en`; empty means all. Put the elements in the order Visual Studio writes (see [troubleshooting](troubleshooting.md)). A helper in `FCC_FinanceAssistantAccess` normalizes the list (valid codes only, canonical order). Five check boxes in `FCC_FinanceAssistantSetup`; refuse none selected; store empty when all are selected. Add the property `Languages` to `FCC_FinanceAssistantControl` and pass it from `FCC_DefaultDashboard_FinanceAssistant_Extension`. The script already reads it (`data.Languages`, guarded). The HR assistant has its own settings and setup: decide whether it gets the same setting. Add X++ tests to `FCC_FinanceAssistantTest`. Deploying needs a table synchronization, a build, a restart, and the script copy.
3. **Browser tests** (`finance-agent/assistant-tests/test_widget.py`): the last run was 180 passed, 2 failed, because existing tests do not seed a language. In `open_page`, seed `localStorage['fcc-fa-ui-language'] = 'en'` unless a test opts out. Then add tests for: the picker on first open; each language's texts, placeholder, and quick-question wording; Arabic `dir=rtl` on the panel; the globe changing language mid-conversation without clearing it; the choice persisting; dictation following an explicit choice; a disabled language not offered anywhere; one language only (no picker, no globe); a saved language that is now disabled; HR (no translations) falling back to English text with translated window chrome; no script errors.
4. **Agent question set**: about 30 typed questions in all five languages (and Manglish), each with the expected tool and the language of the reply, in the format of `finance-agent-evaluation.csv` (in the `Documents\FinanceAgent` folder on the development VM), for the Copilot Studio **Evaluate** tab. The [common instructions](standards/agent-common-instructions.md) must be pasted and the agent published first.
5. **D365 user language** as the starting suggestion (needs an X++ property; the browser language is used now).
6. **Documents**: `language-support.md` (state of LN-10 to LN-12), the [assistant](finance-agent/assistant.md), [functional specification](functional-specification.md), [configuration](configuration.md), [data model](data-model.md), and [release notes](release-notes.md).
7. **Before deploying**: compare the hash of the script in `WebRoot\Resources\Scripts` with the package store and the working tree. The HR work copied resource files on 2026-12-02, so the deployed script may be older than the working tree.

**Cannot be tested by an assistant:** real speech recognition in each language, how Malayalam, Hindi, and Telugu look in Microsoft Edge, and how the agent replies. Each needs a person or the Copilot Studio **Evaluate** tab.

## Starting a new window

Several windows on one folder overwrite each other. Either give them tasks that touch different files, or give each window its own worktree: `git worktree add ..\testapp-<task> -b feature/<task>`. Never run two deployments to D365 at the same time.

To keep the cost down, tell each window its task and let it read only [this handoff](handoff.md) and the one document of that task. Suggested openings:

| Window | Opening |
|---|---|
| Window language | Read `.github/docs/handoff.md` and `.github/docs/standards/language-support.md`. Finish the language work in the section "Open work: window language", items 1 to 3, then stop and report. Do not deploy |
| Finance Agent | Read `.github/docs/handoff.md` and `.github/docs/finance-agent/review-feedback.md`. Continue the next step of the accepted order. Do not deploy |
| HR Agent | Read `.github/docs/handoff.md` and `.github/docs/hr-agent/overview.md`. Continue where it left off. Do not deploy |
| AP invoice (step B) | Read `.github/docs/handoff.md` and `.github/docs/finance-agent/priority-agents.md`. Step B is in DEV: help with the child agent trial results. Do not deploy or commit |
| Agent evaluation | Read `.github/docs/handoff.md`. Write the multilingual question set (item 4) and the evaluation steps |

**Commit before opening new windows**, so that each starts from a known state.

## Open request: agent usage tracking

Asked on 2026-12-01. **Nothing is designed or built.**

**Requested:** for each agent, record the agent name, who uses it, their chat history, credits used, and the questions it refused or failed to answer, to improve the agent over time.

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

## What is not in Git

| Item | Where |
|---|---|
| Tenant ID, application IDs, agent connection string | D365 **Finance Assistant setup**, Microsoft Entra ID, and Copilot Studio |
| Environment address and test users | D365 and the environment administrator |
| Deployment backups, build logs, test results, live test script | The `Documents\FinanceAgent` folder of the Windows user on the development VM |
| Temporary generator and patch scripts, test browser environment | Temporary folders; may disappear. The committed or working-tree files are the source of truth |
