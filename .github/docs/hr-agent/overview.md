# HR Agent: overview

> Status: **Backend source built and compiled; not deployed**, 2026-12-01. No test has been run, no operation has been called, and no connector, agent, or assistant exists in any environment.

**Contents:** [Design](#design) · [Operations](#operations) · [Security and privacy](#security-and-privacy) · [Verification](#verification) · [What you need to do](#what-you-need-to-do) · [Requirement coverage](#requirement-coverage) · [Open decisions](#open-decisions)

| Document | Content |
|---|---|
| [requirements.md](requirements.md) | The requirements as received |
| [tool-contracts.md](tool-contracts.md) | Inputs, outputs, errors, calculation rules |
| [instructions.md](instructions.md) | Text for the Copilot Studio agent |

## Design

The HR Agent follows the [agent blueprint](../standards/agent-blueprint.md): Copilot Studio agent → direct connector → D365 custom service, as the signed-in user. The assistant inside D365 comes later, from a shared control.

| Object | Role |
|---|---|
| `FCC_HrAgentService`, `FCC_HrAgentServiceGroup` | Six read-only operations |
| `FCC_HrAgentData` | Worker, employment, position, department, and reporting-line reads |
| `FCC_HrAgent*Request`, `*Response`, row classes | Contracts |
| `FCC_AgentGuard`, `FCC_AgentAuditLog` | Shared checks and request log |
| `FCC_HrAgentSelfService`, `FCC_HrAgentHrReader` | Roles, each with its duty and privilege |
| `FCC_HrAgentServiceTest` | 8 SysTests |
| [Connector definition](../../../hr-agent/connector/hr-agent-d365-direct.swagger.json) | Direct custom connector |

The model now references the **Leave** module.

## Operations

| Operation | Who | Returns |
|---|---|---|
| `getMyProfile` | Employee role | Own employment type and start date, primary position, department, title, manager |
| `getMyLeaveBalances` | Employee role | Own balance per leave type on a date |
| `getMyQualifications` | Employee role | Own actual skills and certificates |
| `getMyDirectReports` | Employee role | Directory fields of own direct reports |
| `searchEmployees` | HR reader role | Directory fields, by name and department |
| `getHeadcountByDepartment` | HR reader role | Current employees and contractors per department |

## Security and privacy

| Control | Implementation |
|---|---|
| Identity | Delegated; D365 knows the caller |
| Company | One explicit legal entity; role assignment checked for it on every call |
| Self-only data | Own-data operations take no worker input; the worker is the one linked to the D365 user |
| Employment check | Own-data operations also need a current employment in the company |
| Manager data | Direct reports come from the position hierarchy (line), never from the request |
| Fields never returned | Pay, benefits, bank, tax, national IDs, birth date, gender, marital status, addresses, personal contacts, performance, medical, and investigation data |
| Search input | Wildcard, padded, and control characters rejected; over-long department matches nothing |
| Logging | User, operation, company, outcome, row count, correlation ID in `FCC_AgentAuditLog`; no names or values. If logging fails, no data is returned |
| Changes | None possible: no operation writes HR data |

Not tested: how D365 extensible data security policies for HR tables affect these queries for non-administrators. **Author review:** HR data owner and security owner to approve the fields, both roles, log retention, and use of personal data with an AI service.

## Verification

| Check | Result (2026-12-01) |
|---|---|
| Isolated X++ compile of the whole model from the repository source | 0 errors; 14 warnings, none in the HR or shared agent objects |
| Connector field names | Generated from the X++ contracts |
| SysTests | **Not run**: needs deployment and database synchronization |
| Service calls over HTTP, connector, agent | **Not done** |

The tests insert minimal HR records directly. They may need adjustment on first run. They do not yet cover leave balance amounts, qualifications, manager, direct reports, or department grouping.

## What you need to do

| # | Step | Why it needs you |
|---|---|---|
| 1 | Approve deploying to DEV: import the model, build, synchronize `FCC_AgentAuditLog` and the new security objects ([steps](../deployment-guide.md#48-hr-agent)) | Changes the shared environment |
| 2 | Run `FCC_HrAgentServiceTest` | Needs step 1 |
| 3 | Assign **HR Agent employee** and **HR Agent HR reader** to test users per company; make sure each user is linked to a worker | Access decision |
| 4 | Confirm DEV has HR test data: employments, primary positions, line hierarchy, leave transactions | Otherwise results are empty |
| 5 | Create the custom connector and the Copilot Studio agent | Needs your tenant sign-in and consent |
| 6 | Supply HR Assistant name, images, colors, and quick actions | Design choice |
| 7 | Answer the [open decisions](#open-decisions) | Business and legal choices |

## Requirement coverage

| Requirement area | State |
|---|---|
| Leave balance; own profile; certifications and skills; manager and direct reports | Backend built (not deployed) |
| Employee search; headcount by department | Backend built, directory fields and current data only |
| Role-based access; audit trail | Partly: two roles. Intent, approval status, and risk assessment are not logged |
| Request, cancel, approve leave; update personal data; all other maintenance | Not built: writes need an approved design |
| Payroll, payslips, benefits, compensation, reimbursements, bank and tax data | Not built: sensitive; needs data owner approval and source confirmation |
| Team leave calendar, approval queue, organization chart, history, tenure, location | Not built; candidates for the next read-only step |
| Attrition, hiring trends, mobility, diversity, span of control, cost, skill gaps, succession | Not built: need approved metric definitions and history |
| Performance, talent, learning recommendations, recruitment | Not built: sources and rules not confirmed |
| Policy answers | Instructions say to answer "Policy clarification required from HR." until a policy library is connected |
| Employee relations and escalation | Instructions only; no escalation workflow or owner |
| Excel, PDF, CSV, Power BI, letters and documents | Not built |
| Assistant inside D365 | Not built; needs the [shared control](../standards/agent-blueprint.md#5-assistant-inside-d365-not-yet-shared) |

## Open decisions

| ID | Question | Current handling |
|---|---|---|
| HR-01 | Who approves HR requirements, data use, and policies? | Nothing approved |
| HR-02 | Which write actions come first (for example leave request), and what approval do they need? | Read-only |
| HR-03 | Which systems hold payroll, benefits, learning, and recruiting data? | Not connected |
| HR-04 | May HR readers see employment start date, contact details, or location in search? | Not returned |
| HR-05 | Should small department counts be suppressed to protect individuals? | Exact counts to HR readers |
| HR-06 | Do managers need indirect reports or team leave? | Direct reports only |
| HR-07 | HRBP, recruiter, executive, and administrator permissions | Only employee and HR reader roles exist |
| HR-08 | Where are approved HR policies kept, and who receives escalations? | Not configured |
| HR-09 | Is leave shared across companies in this setup? | Balances use the requested company's transactions only |
