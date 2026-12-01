# Handoff: where the work stands

> Status: **Current**, 2026-12-01. Written so that another person or AI assistant account can continue. Update it when work changes hands, and remove what the other documents already cover.

**Contents:** [Start here](#start-here) · [Repository state](#repository-state) · [Next work](#next-work) · [Open request: usage tracking](#open-request-agent-usage-tracking) · [Working rules](#working-rules) · [How to verify and deploy](#how-to-verify-and-deploy) · [What is not in Git](#what-is-not-in-git)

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
| Current branch | `feature/finance-intelligence-architecture` |
| Uncommitted work | **Everything since the Finance Assistant commit**: Finance Intelligence query layer and documents, HR Agent source and documents, shared agent objects, documentation reorganization, edits to `.claude/` and `CONTRIBUTING.md` |
| Push | The branch has no pushed commits of its own |
| DEV compared with the repository | HR Agent and shared agent objects, and the model descriptor, are **not** in the package store (not deployed). Everything else matches |

**Commit before moving to another computer or Windows user.** Until then this work exists only in one folder. Consider separate commits for Finance Intelligence, HR Agent, and the documentation reorganization. The shared files (`testapp.rnrproj`, release notes, index, core documents) contain changes for more than one of them.

## Next work

| Area | Next step | Waiting for |
|---|---|---|
| Finance Assistant | [Live tests](finance-agent/assistant.md#live-tests-still-to-do): a second user, visibility without finance access, a real file download, dictation | Author |
| Dictation | It was turned on in DEV on 2026-11-30. Turn it off if privacy approval is missing | Security owner |
| Finance Agent | Paste the current instructions into the agent, publish, and retest | Author |
| Catalogued query | Call it over HTTP as a real user and compare `USMF` figures with the three operations; then add it to the connector and agent | A signed-in test |
| Finance Intelligence | Analysis layer: period comparison needs history (daily snapshots or posted transactions) | Decision; definitions have no approver |
| HR Agent | [Steps](hr-agent/overview.md#what-you-need-to-do), starting with approval to deploy | Author |
| Earlier model objects | [Security findings](services/security.md#findings-in-earlier-model-objects) remain unfixed. The author asked not to pursue the vendor service password topic in chat | Owner not assigned |

## Open request: agent usage tracking

Asked on 2026-12-01. **Nothing is designed or built.**

**Requested:** for each agent, record the agent name, who uses it, their chat history, credits used, and the questions it refused or failed to answer, to improve the agent over time.

**What exists:** the request logs (`FCC_FinAuditLog` for the catalogued query; `FCC_AgentAuditLog` for HR, not deployed) hold no conversation text. The three Finance Agent operations that the agent uses are not logged. The assistant window keeps no history.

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
