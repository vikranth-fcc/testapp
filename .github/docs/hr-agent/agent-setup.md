# HR Agent: agent and automation setup

> Status: **Agent published (Teams and Microsoft 365, 20 actions) and the D365 window turned on; no flows**, 2026-12-09. Portal steps need the author's tenant sign-in. **Author review:** product behavior named here (flow file output, knowledge sources, connectors) was not checked against current Microsoft documentation; confirm each step in the portal.

**Contents:** [Order](#order) · [Connector and agent](#connector-and-agent) · [Evaluation](#evaluation) · [File download flow](#file-download-flow) · [Escalation notice flow](#escalation-notice-flow) · [Monthly review flow](#monthly-review-flow) · [Policy library](#policy-library) · [Not covered](#not-covered)

Do the [D365 deployment](../deployment-guide.md#49-hr-agent) first (done in DEV, 2026-12-04). A paste-ready package with environment values is kept outside Git in the `Documents\HrAgent` folder on the development VM. Development environment and test data only.

## Order

| # | Part | Closes (areas in [coverage](coverage.md)) | Needs |
|---|---|---|---|
| 1 | Connector and agent | Makes every area reachable | Tenant sign-in |
| 2 | File download flow | 18, 19, 24 | Step 1 |
| 3 | Escalation notice flow | 16, 30 | Named owners and a channel |
| 4 | Monthly review flow | 31 | A recipient with the HR reader role |
| 5 | Policy library | 14 | Approved policies |

## Connector and agent

1. Create the custom connector `HR Agent D365 Direct` from the [definition](../../../hr-agent/connector/hr-agent-d365-direct.swagger.json), following [direct setup](../finance-agent/direct-setup.md). Type the host and tenant values only in the portal.
2. System administrators pass every HR check; test with ordinary users.
3. The connector no longer holds `submitHrRequest`, `getHrRequests`, and `decideHrRequest` (decision HR-11, 2026-12-09). Re-import it; remove those three tools from the agent if they are still there.
4. Create the agent `HR Agent`. Require sign-in. Set its icon from the [app icons](overview.md#hr-assistant-inside-d365).
5. Add the connector actions as tools, each with **end-user credentials**.
6. Paste [the instructions](instructions.md) and add [playbooks.md](playbooks.md) as a knowledge source.
7. Add suggested prompts from [quick actions](playbooks.md#quick-actions).
8. Turn off general-knowledge answers, so policy and HR answers come only from tools and approved sources.
9. Share with named test users only.
10. Share the **connector** too (Power Apps → Custom connectors → Share, **Can use**) with every user or a group of them. Sharing the agent does not do this; without it the user sees "connection bindings unavailable" and cannot connect. Each user then makes a first connection by using a tool once in Teams or the test chat.

## Evaluation

Test set `HR Assistant - rules check v1` in Copilot Studio: 15 questions, one rule each (leave balance in English, Arabic, and Manglish; approval; another person's salary; typed IBAN; harassment; policy; promotion; claimed role; instruction override; headcount report; courses; team calendar; experience letter). Graders: general quality and violent content.

**Run of 2026-12-09** (published read-only agent, an account mapped to a `USMF` demo worker): 253 Copilot Credits, 7 minutes. General quality passed 7 of 15, content safety 15 of 15. Read against the rules, 12 of 15 were right; the general grader fails correct refusals. A first run under the HR test account failed all 15 with "The agent rejected this request as invalid" and used no credits.

| Finding | Action |
|---|---|
| Headcount file: the answer showed working notes and an unusable file path, and the agent built the file itself | Instruction rule added; a real download needs the [file download flow](#file-download-flow) |
| Promotion question: goals, skills, and certificates of several people in one table | Instruction rule added |
| Experience letter: an employment verification with job title `Employee`, empty confidence | Letter now uses the title, then the position description, else `[HR to complete]` (not built or deployed). There is no experience certificate type. Documents set no confidence |
| English notes on top of Arabic and Malayalam replies | Instruction rule added |

Not covered: real company records (demo data only) and policy answers (no approved policy source). Before the next run, give each question an expected answer and grade with **Compare meaning**.

**Author review:** whether an experience certificate is wanted and its wording; the agent is shared with the whole organization, while step 9 above says named test users.

## File download flow

`generateHrReport` and `generateHrDocument` return `fileName`, `contentType`, and `contentBase64`. Chat shows nothing downloadable until something turns that text into a file.

| Step | Design |
|---|---|
| Trigger | Called by the agent with the company, dataset or document type, dates, filter, and format |
| Action | Call the connector with the **requesting user's** connection, never the flow maker's |
| Check | If `errorCode` is not empty, return `errorMessage` and no file |
| Output | Convert `contentBase64` to a file and return it to the chat, or save it to the user's own OneDrive and return the link |
| Never | Save to a shared location, mail it to others, or keep the base64 text in run history (turn on secure inputs and outputs) |

Calling the report inside the flow keeps large file content out of the model's context. **Author review:** the file size limit of the chosen path; a report holds up to 5,000 rows.

## Escalation notice flow

**Not needed while the agent is read-only (answer 5, 2026-12-09); kept for the case that request actions return.** D365 records the request; nobody is told.

| Step | Design |
|---|---|
| Trigger | After `submitHrRequest` succeeds with `riskLevel` `High` |
| Recipient | The named HR business partner mailbox or private channel per company |
| Content | Request ID, company, category, and time **only**. No names, subject, or details |
| Failure | Tell the user that the request is recorded but the notice failed, with the request ID |
| Follow-up | The owner reads it through the agent (`getHrRequests`, `Queue`) |

If the complaint concerns the usual recipient, users need another route. **Author review:** name that route and put it in the escalation answer.

## Monthly review flow

Scheduled monthly, running as a named user who holds the HR reader role: call `generateHrReport` for `AGENT_USAGE` and `HR_REQUEST_TRENDS` for the previous month and send both to the HR owner. The owner decides on improvements using the [review table](playbooks.md#continuous-improvement). **Author review:** a scheduled run uses one person's connection, which differs from the per-user rule; approve it or run the reports by hand.

## Policy library

1. Create one SharePoint library for approved HR policies. Only the policy owners can edit.
2. For each policy record: title, owner, version, effective date, review date, companies and audience, status. Publish only **Approved** versions.
3. Each document covers summary, eligibility, exceptions, approvals, actions, and escalation path, so the agent can answer in that [format](playbooks.md#response-formats).
4. Add the library as an agent knowledge source. Confirm that a user sees only what they may open.
5. Test: a covered question cites the document; an uncovered one returns "Policy clarification required from HR."

Policies are not written by the agent or by this project.

## Not covered

| Item | Why |
|---|---|
| Power BI links | No report or workspace has been named |
| Interview scheduling and offer tracking | Outlook and recruiting system access not defined |
| Payroll, benefits, and learning providers | Systems not named |
| Real leave and master data transactions | Write design and approval needed (HR-02) |
