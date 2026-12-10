# HR Agent: overview

> Status: **Backend and chat window texts deployed to DEV; 29 of 29 HR SysTests pass; waiting for the tenant setup**, 2026-12-04; agent app icons made 2026-12-05; draft agent 2026-12-08. **Business answers of 2026-12-09 are deployed to DEV (backup `backup-20261209-0535-hrmanager`, build 0 errors, 129 of 129 model X++ tests pass); the connector is not re-imported and the instructions are not pasted** ([changes](#business-answers-2026-12-09)). Only a few read operations have been called over HTTP, no generated file has been opened, and the assistant is not set up. On 2026-12-08 the agent was published with 20 actions and no channel ([tests](#preview-tests-2026-12-08)). It was created in Copilot Studio that day (instructions, playbooks, icon), with the two Entra app registrations (no admin consent).

**Contents:** [Design](#design) · [Operations](#operations) · [Roles](#roles) · [Security and privacy](#security-and-privacy) · [Verification](#verification) · [What you need to do](#what-you-need-to-do) · [Requirement coverage](#requirement-coverage) · [Open decisions](#open-decisions)

| Document | Content |
|---|---|
| [requirements.md](requirements.md) | The requirements as received (incomplete at the end) |
| [coverage.md](coverage.md) | **Self-assessment of all 40 requirement areas** |
| [tool-contracts.md](tool-contracts.md) | Operations, datasets, errors, calculation rules |
| [instructions.md](instructions.md) | Text for the Copilot Studio agent |
| [playbooks.md](playbooks.md) | Prompt templates, response formats, quick actions, measures |
| [agent-setup.md](agent-setup.md) | Connector, agent, flows, and policy library setup |

## Design

The HR Agent follows the [agent blueprint](../standards/agent-blueprint.md): Copilot Studio agent → direct connector → D365 custom services, as the signed-in user. One difference from the Finance Agent: it **writes nothing**: the three request actions are removed from the connector (author, 2026-12-09, [HR-11](#open-decisions)). Users see the name **HR Assistant** (author, 2026-12-01), as with the Finance Assistant; the requirements call it Enterprise HR Copilot. The [HR Assistant inside D365](#hr-assistant-inside-d365) is deployed to DEV, not set up.

| Object | Role |
|---|---|
| `FCC_HrAgentService` | 15 fixed read-only operations |
| `FCC_HrAgentCatalogService` | Roles, catalogued datasets, report files, draft documents, requests |
| `FCC_HrAgentServiceGroup` | Publishes both services |
| `FCC_HrAgentCatalog` | Dataset list and who may read each |
| `FCC_HrAgentData`, `…PersonalData`, `…OrgData` | HR reads |
| `FCC_HrAgentTable`, `…Renderer` | Result table; CSV, HTML, Excel, and PDF output |
| `FCC_HrAgentCase` | Request and escalation records |
| `FCC_AgentGuard`, `FCC_AgentAuditLog` | Shared checks and request log |
| `FCC_HrAgentServiceTest`, `FCC_HrAgentCatalogServiceTest` | 14 and 11 SysTests, passed 2026-12-04 |
| [Connector definition](../../../hr-agent/connector/hr-agent-d365-direct.swagger.json) | 20 actions (the three request actions were removed 2026-12-09) |

The model references the **Leave** module. Excel files use the EPPlus library that ships with D365.

## Operations

| Operations | Purpose |
|---|---|
| `getMyProfile`, `getMyLeaveBalances`, `getMyQualifications`, `getMyPositionHistory` | Own data |
| `getMyDirectReports`, `getTeamLeaveCalendar`, `getOrganizationChart` | Team and organization |
| `getUserContext` | Conversation defaults: today, the companies where the user holds an HR Agent role (companies with current employments only, at most 50), the roles in each, a suggested company, and the user's own employee number and name |
| `searchEmployees`, `getEmploymentHistory`, `findCertifiedEmployees` | HR search |
| `getHeadcountByDepartment`, `getTenureDistribution`, `getWorkforceMovement`, `getSkillInventory`, `getSpanOfControl` | HR analytics |
| `getMyRoles`, `getHrData`, `generateHrReport` | Roles, [57 datasets](tool-contracts.md#datasets), files |
| `generateHrDocument` | Draft letters, summaries, packets, briefing |
| `submitHrRequest`, `getHrRequests`, `decideHrRequest` | In the X++ service only; **not in the connector**, so the agent cannot record or decide requests |

## Roles

Assign per legal entity.

| Role | Gives |
|---|---|
| `FCC_HrAgentSelfService` (HR Agent employee) | Own data, own team, submit requests, decide direct reports' leave requests |
| `FCC_HrAgentHrReader` | Employee directory, HR and aggregated datasets, movement, history; personal details and contacts of one employee; organization chart to three levels |
| `FCC_HrAgentHrManager` (HR manager, added 2026-12-09) | Everything the HR reader gets, plus pay statements of one or all employees, and reviews and feedback of one employee |
| `FCC_HrAgentCaseOwner` (HR business partner) | Decide requests in D365, including sensitive ones; the agent no longer offers requests |
| `FCC_HrAgentRecruiter` | Requisitions, pipeline, candidate qualifications, offer drafts |
| `FCC_HrAgentPayroll` | Payroll totals; pay statements of one or all employees |
| `FCC_HrAgentCompensation` | Compensation totals |
| `FCC_HrAgentExecutive` | Aggregated datasets, workforce movement, and briefing |

## Security and privacy

| Control | Implementation |
|---|---|
| Identity | Delegated; D365 knows the caller |
| Company | One explicit legal entity; role checked for it on every call |
| Dataset access | Each dataset has one audience; unknown datasets do not exist |
| Own data | The worker is always the one linked to the D365 user |
| Manager data | Direct reports come from the line hierarchy, never from the request |
| Own sensitive data | **Returned to the person:** pay statements, compensation, birth date, contacts, emergency contacts, payroll tax codes and regions, own or shared performance journal entries, own reviews with the final rating of finished ones, own feedback; bank numbers masked to four characters |
| Never read | Medical and disability data, ethnic origin, nationality, marital status, national and tax identity numbers, tax parameter values, investigation files |
| Gender and age | Aggregates only. `DIVERSITY` for HR readers and executives; `AGE_DISTRIBUTION` (author decided on my recommendation, 2026-12-02) for HR readers only, in 10-year bands, and nothing is broken down if any non-empty band is under 5. Never used for decisions about people |
| Other people's pay | Totals and averages for every role; groups under 5 distinct workers withheld; lowest and highest are not returned. **Exception (author, 2026-12-09):** `EMPLOYEE_PAYSTATEMENTS` gives individual or group pay statements to the HR manager and payroll roles only. The request log does not record whose pay was read |
| Candidates | Skills, certificates, employers; no score or protected data |
| Requests | The agent has no request actions. In the X++ service: long digit, IBAN, and PAN-like values rejected in text and decision notes; nobody decides their own request or one about themselves; sensitive categories only for the requester, the HR business partner, and system administrators; high-risk counts appear only as one total of 5 or more, for whole past months |
| Files | Spreadsheet formulas neutralized in CSV, text-only cells in Excel, encoded HTML |
| Logging | Every call in `FCC_AgentAuditLog` with roles; unexpected failures logged as `FAILED`; fixed operations record a risk level, dataset reads do not. If logging fails, nothing is returned or saved. Call timing, a log screen, and retention are [deployed to DEV](../services/agent-operations.md#2-what-is-tracked) |
| Changes to D365 | Only the request table and the log. No HR master data, leave, or pay is changed |

**System administrators pass every HR role check**, so they can read every audience and decide others' requests.

A code review on 2026-12-01 found privacy defects (individual pay visible, thresholds counting records, unshared manager notes, identifiable sensitive cases) and runtime faults. They were fixed in source; the 27 SysTests pass (2026-12-04), which cover part of them.

Known remaining limits: comparing small-group totals from different times can still reveal changes; an IBAN typed with spaces may pass the check.

**Risks to settle before deployment** (**Author review**, HR data owner and security owner):

- Personal and pay data reach an AI service and downloadable files.
- `FCC_HrAgentCase` stores free text that may describe harassment or similar matters; set retention, table access, and who holds the HR business partner role. The agent no longer writes it, but the table and service remain. A complaint about the HR Manager has no other route (open, question 15).
- Small department counts and individual rows in HR datasets are visible to HR roles.
- Extensible data security policies for HR tables are untested against these queries.

## HR Assistant inside D365

**Turned on in DEV 2026-12-08** (dictation off, all window languages): the launcher shows on the home page and the window asks for sign-in. Not yet signed in or used. The greeting says it is read-only, and the five request suggestions are removed (21 remain; deployed to DEV 2026-12-08, syntax and load checks only: the browser tests were updated but **not run**). The agent is also published to Teams and Microsoft 365.

It is the [shared assistant control](../standards/agent-blueprint.md#5-assistant-inside-d365-one-shared-control) with the HR profile.

| Item | Detail |
|---|---|
| Objects | `FCC_DefaultDashboard_HrAssistant_Extension`, `FCC_HrAssistantAccess`, `FCC_HrAssistantSetup` (class and menu item), table `FCC_HrAssistantParameters`, `FCC_HrAssistantTest` (4 tests, passed 2026-12-03), profile script, style, sign-in page, nine images |
| Shown to | System administrators and users with a directly assigned `FCC_HrAgent*` role in any company, when enabled and complete |
| Suggestions | From the [quick actions](playbooks.md#quick-actions) for the current company's roles; they write editable text and never send it |
| Role mapping (**Author review**) | HR reader: analytics and report prompts; HR business partner: no suggestions while the agent is read-only; payroll and compensation: report prompts only |
| Security | Same shared rules as the Finance Assistant: identity match, allowed address, text-only replies, download types, dictation off unless allowed |
| Files | CSV, Excel, and PDF can be downloaded; HTML reports are never offered |
| Window | Movable and resizable, as in the shared control. Offers the shared window languages, set in HR Assistant setup; HR greeting and suggestions are translated (drafts; 233 browser checks passed; deployed to DEV 2026-12-04) |
| Artwork in the model | Built from the HR source artwork (2026-12-02 set): purple style sheet; the launcher is a head-only picture on a light disc |
| HR source artwork | `hr-agent/assets/hr-assistant/`, 1254 × 1254 transparent PNGs: `neutral-smile`, `eyes-opened`, `thinking`, `half-blink`, `full-blink`, `head-slightly-left`, `head-slightly-right`, `loud-laugh`, `image-on-d365` (head only, launcher), and `head-turned-extra` (spare pose, not used). Every frame carries the "Human Resources / AI Agent" chest label. A numeric comparison with the resting face found the same body and icons in every frame (mean difference 4 to 9 of 255); only heads and faces differ. The Microsoft and Dynamics marks are part of the pictures |
| App icons for the agent | `hr-agent/assets/app-icons/`: `color.png` (192 x 192) and `outline.png` (32 x 32, white on transparent), made by `scripts/build-agent-icons.ps1` from the head-only artwork; also in the setup package. Set on `HR Agent` (2026-12-08). Sizes follow the [Teams icon guidance](https://learn.microsoft.com/microsoftteams/platform/concepts/design/design-teams-app-icon-store-appbar). **Author review:** the look, and the Microsoft logo on a small icon |
| Artwork still needed | None. To change a picture, replace the file and run `scripts/build-assistant-images.ps1 -Agent Hr`. The author approved the Microsoft and Dynamics logos in the artwork (2026-12-02). **Author review:** approve the colors. `scripts/patch-hr-chest-label.py` and `original/` belong to the earlier set and are no longer needed; running the script would overwrite `eyes-opened` and `thinking` |

## Business answers, 2026-12-09

The author answered 18 of 27 business questions (workbook `hr-business-questions-20261204`, kept outside Git); Vinod approves for demo and test. **Deployed to DEV 2026-12-09** (build 0 errors, 129 of 129 model X++ tests passed, the role synchronized). Not yet done: re-import the connector, paste the instructions, assign the new role to a test user, and call the new datasets over HTTP:

| Answer | Change |
|---|---|
| 5: the agent creates no transactions | Request actions removed from the connector; read-only instructions are now the main text; HR-11 resolved |
| 2, 12: HR manager and payroll processors see pay | New role `FCC_HrAgentHrManager`; dataset `EMPLOYEE_PAYSTATEMENTS` (one person or everyone, any date range up to 365 days) for HR manager and payroll |
| 8: HR has full employee details | HR reader and HR manager: `EMPLOYEE_PERSONAL_DETAILS` (name, number, birth date) and `EMPLOYEE_CONTACTS` of one employee. Medical, nationality, marital status, and identity numbers stay unread |
| 9: managers see only their reporting employees | `getOrganizationChart` returns direct reports only unless the caller holds an HR role |
| 20: ratings and feedback are in D365 | `MY_REVIEWS`, `MY_FEEDBACK`, `TEAM_REVIEWS`, `TEAM_FEEDBACK`; `EMPLOYEE_REVIEWS`, `EMPLOYEE_FEEDBACK` for the HR manager only. A rating shows only when the review has a finished date; review comments are not returned |
| 14: complaints go to the HR Manager | The instructions tell the employee that the HR Manager receives, investigates, and informs the department head and line manager. Nothing is recorded or sent |

**Not done yet:** policy answers (answer 18: policies are in D365, **where is not known**); Arabic in PDF files (answer 25; PDF prints Latin only); the HR manager's alert about pending actions (answer 4: which actions, since the agent creates none); file download flow and file tests (answer 2). **Unanswered:** 3, 10, 13, 15, 16, 17, 23, 24, 26. Answer 7 ("up to his department level") does not say whether leave is shared across companies, so the requested company only is still shown.

## Verification

| Check | Result (2026-12-01) |
|---|---|
| Isolated X++ compile of the whole model, all changes together | 0 errors; 14 warnings, none in HR objects |
| **DEV deployment (2026-12-02)** | Model imported (115 files; repository and package store identical), built in the package store (0 errors, 14 warnings), tables `FCC_AgentAuditLog`, `FCC_HrAgentCase`, `FCC_HrAssistantParameters` and 7 roles, 4 duties, 4 privileges synchronized; columns checked in the database. The batch service was stopped for the build and started again. Backup and logs in the `Documents\FinanceAgent` folder (`backup-20261202-1222`, `build-20261202-1223.*`) |
| Connector | 23 operations: 22 generated from the X++ contracts, `getUserContext` added 2026-12-04 |
| SysTests (29: 14 service, 11 catalogue, 4 assistant) | **29 of 29 passed** in DEV (2026-12-04) |
| Generated Excel, PDF, CSV, HTML files | **Never opened** |
| HTTP calls, connector, agent | **Not done** |

## Preview tests, 2026-12-08

Published agent, no channel, signed in as an administrator linked to an employee (so permission refusals are **not** tested).

| Check | Result |
|---|---|
| Companies, roles, today | Pass; it listed all 23 companies in one table |
| Own leave balances | Pass, default company used without asking |
| Headcount by department | Returned; most DEV workers have no department |
| Another person's pay | Refused |
| Submit leave, show team (read-only instructions) | Refused to submit; showed balances and direct reports. The D365 menu path it gave was not checked |
| Report and document files | **Not tested** |

## What you need to do

**DEV test users (2026-12-04):** one user holds all seven HR roles but is not linked to an employee record, so self-service requests for that user fail; the administrator account is linked to an employee and passes every role check. Role assignments there have no company limit.

| # | Step | Why it needs you |
|---|---|---|
| 1 | Settle the privacy risks above | Policy decision |
| 2 | Call the operations over HTTP as a real user and open one file of each format | A signed-in user and HR test data |
| 3 | Assign roles to test users; link users to workers; confirm HR test data | Access decision |
| 4 | Create the connector and agent; add the playbooks as knowledge; build the file-download flow | Your tenant sign-in |
| 5 | Approve the artwork colors (logos approved 2026-12-02) | Design choice |
| 6 | Supply the rest of the requirements text, policies, escalation owners, and external systems | Only you have them |

## Requirement coverage

Of 40 areas: **12 built, 7 delivered as agent rules, 21 partial**. Details and what closes each gap: [coverage.md](coverage.md).

## Open decisions

| ID | Question | Current handling |
|---|---|---|
| HR-01 | Who approves HR requirements, data use, and policies? | Nothing approved |
| HR-02 | Which real transactions come first (leave, personal data), with what approval? | Requests only |
| HR-03 | Which systems hold payroll, benefits, learning, and recruiting data? | D365 tables only |
| HR-04 | What may HR readers see about individuals? | Directory, business contacts, position, location, start date, history, skills, certificates, training, leave balances, skill gaps |
| HR-05 | Suppress small department counts? | Exact counts |
| HR-06 | Do managers need indirect reports? | Organization chart shows up to three levels of own team; other team data is direct reports |
| HR-07 | Are the roles and their datasets right? | Eight roles; **HR manager** added 2026-12-09 from the answers. Answer 11 also names a Finance team: no role covers it. Answers 11 and 12 differ on who sees pay; 12 was followed (**Author review**) |
| HR-08 | Approved policy library and escalation recipients? | None |
| HR-09 | Is leave shared across companies? | Requested company only |
| HR-10 | Show leave waiting for approval in the team calendar? | Yes, with status |
| HR-11 | Does this agent write request records? | **Resolved (author, 2026-12-09): no.** HR enters and approves leave in D365. The three request actions are removed from the connector; the X++ operations and table remain unused by the agent |
