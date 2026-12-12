# Agent backlog

> Status: **Current**, 2026-12-11. Compiled from the handoff, release notes, and agent documents; **not checked against D365 or the Copilot Studio tenant**. This is the one list of open agent work. The linked documents hold the detail.

**Contents:** [How to use](#how-to-use) · [All agents](#all-agents) · [Finance Agent](#finance-agent) · [HR Agent](#hr-agent) · [Assistant windows](#assistant-windows) · [Closed or out of scope](#closed-or-out-of-scope)

## How to use

- Add one row for each new item, with the next free number in its group. Never reuse a number.
- **Priority** is filled only where the author has set one. A dash means not set.
- **Status:** `Open` (can be worked on), `Testing`, `Waiting` (needs a person, decision, or access), `Not started`, `Parked` (set aside by the author).
- When an item is done, remove its row. Git holds the history.
- **Owner** is who acts next.

## All agents

| ID | Item | Priority | Status | Owner / waiting for | Detail |
|---|---|---|---|---|---|
| GEN-01 | Design agent usage tracking: chat history, credits, refused or failed questions | — | Waiting | Privacy, retention, and access decisions | [Handoff](handoff.md#open-request-agent-usage-tracking) |
| GEN-02 | Set credit limits | — | Waiting | Development head | [Release notes](release-notes.md#open) |
| GEN-03 | Decide request log retention and who reads the log | — | Waiting | Author | [Agent operations](services/agent-operations.md) |
| GEN-04 | Measure the response baseline, apply the shorter-path changes to the instructions, paste, measure again | — | Open | Author | [Measuring a change](services/agent-operations.md#3-measuring-a-change) |
| GEN-05 | Application Insights for end-to-end response times | Low | Parked | Azure subscription | [Agent operations](services/agent-operations.md#2-what-is-tracked) |
| GEN-06 | Confirm one change in the common voice block (reply in the user's language), and that Arabic replies read naturally to a Gulf speaker | — | Waiting | Author, Gulf Arabic speaker | [Common instructions](standards/agent-common-instructions.md) |
| GEN-07 | Finance and security approval before any pilot or higher environment | — | Not started | Finance and security owners | [Testing and release](finance-agent/testing-and-release.md) |

## Finance Agent

| ID | Item | Priority | Status | Owner / waiting for | Detail |
|---|---|---|---|---|---|
| FIN-23 | General ledger: FA-005, 006, 009, 011, 020 deployed to DEV (2026-12-11). Tenant steps done (author). Calls succeeded; figures and the ledger role without Admin not verified. FA-017 is FIN-30; FA-018 is not built beyond named-account voucher lines. Extends FIN-12 and FIN-13 | Top | Testing | Author: test | [Contract](finance-agent/tool-contracts.md#runfinancialquery-general-ledger-datasets) |
| FIN-24 | Rank and filter by amount: top vendor invoices of a period, minimum amount on invoices, payments, and bank transactions (FA-001, 007, 019, 024). FA-024: 500,000 in the company's setup currency, whatever symbol is typed | Top | Testing | Author: test | [Test cases](finance-agent/capabilities.md#6-consultant-test-cases-of-2026-12-10) |
| FIN-25 | Period comparison calculated in D365: vendor payments by month and year, largest increases, customer outstanding increases (FA-002, 012, 013, 014, 022, 023) | Top | Testing | Author: test | [Test cases](finance-agent/capabilities.md#6-consultant-test-cases-of-2026-12-10) |
| FIN-26 | Bank reconciliation ageing (FA-016): age, oldest first, age buckets, and minimum age in days, deployed to DEV 2026-12-11 | Top | Testing | Author: connector, `bank-reports` text, test | [Test cases](finance-agent/capabilities.md#6-consultant-test-cases-of-2026-12-10) |
| FIN-27 | Duplicate invoices: check `Pending` and `Posted`, remove the "not available" conflict in the main text, test with the agent (FA-003) | Top | Testing | Author: test | [Test cases](finance-agent/capabilities.md#6-consultant-test-cases-of-2026-12-10) |
| FIN-28 | Spike and unusual-transaction rules and thresholds, then review flags (FA-001, 004, 007, 008, 013, 018, 021). Part of FIN-14 | Top | Waiting | Finance owner, consultant: U-1 to U-7 | [Decisions](finance-agent/capabilities.md#4-unusual-transaction-patterns-decisions-needed) |
| FIN-29 | Fixed asset acquisitions (FA-010): data part deployed to DEV 2026-12-12 with role `FCC_FinAssetReader`. The deviation check is not built | Top | Open | Author: connector re-import, role assignment, Skill, test; the deviation check waits for FIN-28 rules | [Contract](finance-agent/tool-contracts.md#runfinancialquery-balances-and-fixed-asset-acquisitions) |
| FIN-30 | Petty cash expenses (FA-017): expenses paid from a named account, deployed to DEV 2026-12-11 | Top | Testing | Author: connector, `ledger-reports` text and description, test | [Contract](finance-agent/tool-contracts.md#runfinancialquery-general-ledger-datasets) |
| FIN-01 | Test the report datasets for the 12 tester findings and compare figures with D365 reports | — | Testing | Author with the finance coordinator | [Tester findings](finance-agent/tester-findings.md) |
| FIN-03 | Vendor ledger, settled invoices, sales orders, customer invoice list: run the eight checks (tenant steps done, 2026-12-11) | — | Testing | Author | [Checks](finance-agent/testing-and-release.md#vendor-ledger-and-sales-order-tests-2026-12-09-not-run) |
| FIN-04 | AR collection (step A): paste the dispute and reminder rules and test with the agent | 3 (consultant) | Open | Author | [Step A](finance-agent/priority-agents.md#6-build-step-a-ar-collection-deployed-to-dev-2026-12-02) |
| FIN-05 | AP invoice review (step B, AP-02 and AP-03): assign the role, set up the child agent, run the trial, compare with D365 | 1 (consultant) | Open | Author | [Step B](finance-agent/priority-agents.md#7-build-step-b-ap-invoice-review-deployed-to-dev) |
| FIN-06 | Duplicate rule misses matches when invoice prices include sales tax | 1 (consultant) | Testing | Author: paste the child agent text, compare real invoices | [Step B](finance-agent/priority-agents.md#7-build-step-b-ap-invoice-review-deployed-to-dev) |
| FIN-07 | Payment journal review (step D, PAY-01): confirm defaults D-1 to D-7, set up the child agent, compare a real journal | 1 (consultant) | Open | Author, finance, treasury, security | [Step D](finance-agent/priority-agents.md#9-build-step-d-payment-journal-review-deployed-to-dev) |
| FIN-08 | AP invoice file reading (step C, AP-01) | 1 (consultant) | Parked | Author | [AP-01](finance-agent/priority-agents.md#8-backlog-ap-invoice-file-reading-ap-01) |
| FIN-09 | Bank reconciliation exceptions and match suggestions (step E, BANK-01) | 2 (consultant) | Waiting | Reconciliation feature decision (P-6) | [Decisions](finance-agent/priority-agents.md#5-decisions) |
| FIN-10 | Financial close status: add the action and set up the close child agent | — | Open | Author | [Child agent](finance-agent/instructions.md#2d-financial-close-child-agent-draft-not-tried) |
| FIN-11 | Foundation: reconcile the catalogued query with the three operations; paging, timeout, and failure tests with a second user | — | Open | Signed-in test users | [Step 0](finance-agent/review-feedback.md#step-0-foundation) |
| FIN-12 | Ledger balances and trial balance deployed to DEV 2026-12-12. Open: connector, `ledger-reports` text, test; finance owner confirms E-1 to E-8 | Top | Open | Author: tenant steps; finance owner | [Contract](finance-agent/tool-contracts.md#runfinancialquery-balances-and-fixed-asset-acquisitions) |
| FIN-13 | Variance, trends, KPIs, cash (review step 4) | — | Not started | FIN-12, history, definitions | [Order](finance-agent/review-feedback.md#4-accepted-order-and-progress) |
| FIN-14 | Anomalies, vendor risk, forecasting, scheduled insights (review step 5) | — | Not started | History, thresholds, owners | [Order](finance-agent/review-feedback.md#4-accepted-order-and-progress) |
| FIN-15 | Excel file export built by D365 (then CSV, PDF) | — | Waiting | Data protection approval | [File export](finance-agent/instructions.md#file-export-fin-15) |
| FIN-16 | Consultant workbook review: approver, thresholds, success measures, and whether cash application, journals, close, budget, fixed assets, and inventory are built | — | Waiting | Author, consultant | [Author review](finance-agent/consultant-workbook.md#8-author-review) |
| FIN-17 | Name an approver for metric definitions (all are Draft) | — | Waiting | None named (author, 2026-12-01) | [Step 0](finance-agent/review-feedback.md#step-0-foundation) |
| FIN-18 | API path: deploy it, or close the audit and paging gaps in D365 | — | Waiting | Azure subscription decision | [Technical design](technical-design.md#6-api-path-built-not-deployed) |
| FIN-19 | Answer reports with totals and the top 10 by default; no paging to build totals | — | Testing | Author: paste text, publish | [Default answer](finance-agent/instructions.md#default-answer-and-caps-fin-19-fin-22) |
| FIN-20 | Link to existing D365 pages for full detail: open invoice pages deployed to DEV; the mapping for all other datasets is deployed to DEV 2026-12-12 | — | Open | Author: tenant steps; open each link and compare the page | [D365 links](finance-agent/instructions.md#d365-links-for-full-detail-fin-20) |
| FIN-21 | Keep files and report rows away from the model | — | Not started | Link proof in DEV | [Plan](finance-agent/instructions.md#keeping-files-away-from-the-model-fin-21) |
| FIN-22 | Apply the agreed caps: 10 rows, 25 on request, 3 query calls, 5,000 exported rows | — | Testing | Chat caps written; export cap with FIN-15 | [Caps](finance-agent/instructions.md#default-answer-and-caps-fin-19-fin-22) |

## HR Agent

| ID | Item | Priority | Status | Owner / waiting for | Detail |
|---|---|---|---|---|---|
| HRA-01 | Re-import the connector (20 actions), assign the HR manager role, paste instructions, test files | — | Open | Author | [Business answers](hr-agent/overview.md#business-answers-2026-12-09) |
| HRA-02 | Build, deploy, and test the employment verification letter fix; add expected answers and rerun the evaluation | — | Open | Author | [Evaluation](hr-agent/agent-setup.md#evaluation) |
| HRA-03 | Evaluation fails under the HR test account; share the connector with it and retest | — | Open | Author | [Release notes](release-notes.md#open) |
| HRA-04 | Call the operations as a real user and open one file of each format; set up the file download flow | — | Open | HR test user and data | [Verification](hr-agent/overview.md#verification) |
| HRA-05 | HR Assistant in D365: first sign-in and chat, approve colors and role mapping | — | Open | Author | [Overview](hr-agent/overview.md) |
| HRA-06 | Policy answers from D365 | — | Waiting | Where the policies are held | [Business answers](hr-agent/overview.md#business-answers-2026-12-09) |
| HRA-07 | Arabic in PDF files | — | Not started | — | [Business answers](hr-agent/overview.md#business-answers-2026-12-09) |
| HRA-08 | HR manager alert about pending actions | — | Waiting | Which actions | [Business answers](hr-agent/overview.md#business-answers-2026-12-09) |
| HRA-09 | Answer the nine open business questions and decisions HR-01 to HR-10; approve privacy handling | — | Waiting | HR owner | [Open decisions](hr-agent/overview.md#open-decisions) |

## Assistant windows

| ID | Item | Priority | Status | Owner / waiting for | Detail |
|---|---|---|---|---|---|
| UI-01 | Finance Assistant live tests: second user, no finance access, file download, dictation | — | Open | Author | [Live tests](finance-agent/assistant.md#live-tests-still-to-do) |
| UI-02 | Approve voice dictation (on in DEV since 2026-11-30), the access list, names, and third-party notices | — | Waiting | Security owner | [Assistant](finance-agent/assistant.md) |
| UI-03 | Check window languages in D365 and run the multilingual question set | — | Open | Author | [Handoff](handoff.md#open-work-window-language-and-the-language-switch) |
| UI-04 | Native speaker review of the translations; decide on HR translations | — | Waiting | Native speakers | [Language support](standards/language-support.md) |
| UI-05 | Suggestion buttons for receivables questions | — | Waiting | Which users see them | [Step 1](finance-agent/review-feedback.md#step-1-receivables) |
| UI-06 | Make the assistant control shared before a further assistant is built | — | Not started | — | [Blueprint](standards/agent-blueprint.md) |
| UI-07 | Org catalog submission so other users find the agents in Teams | — | Open | Author | [Handoff](handoff.md#how-to-verify-and-deploy) |
| UI-08 | Hide the assistants when the D365 session times out or D365 is unreachable | — | Not started | DEV observation | [Plan](finance-agent/assistant.md#8-d365-timeout-and-availability-planned) |
| UI-09 | Verify the Finance Agent in Teams with a second user and upload its icons | — | Open | Author | [Teams](finance-agent/direct-setup.md#10-use-the-agent-in-microsoft-teams) |

## Closed or out of scope

Security findings in earlier model objects are [out of scope](services/security.md#findings-in-earlier-model-objects) (author, 2026-12-01). Do not add them here. The HR Agent stays read-only (HR-11, 2026-12-09).
