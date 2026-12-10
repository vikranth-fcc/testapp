# HR Agent: playbooks

> Status: **Draft**, 2026-12-09. The D365 window offers no request suggestions while the agent is read-only (apply for leave, reimbursement status, approval queue, employee relations requests, interview slot); they stay out: the agent writes nothing (HR-11 resolved, 2026-12-09). Knowledge source for the agent: response formats, prompt templates, quick actions, and service measures. It contains **no HR policy**.

## Intent map

| Intent area | Use |
|---|---|
| Leave | Balance: `getMyLeaveBalances`. Team: `getTeamLeaveCalendar`. Request or cancel: the agent cannot; the user asks HR |
| Payroll | `MY_PAYSTATEMENTS`; payroll role: `PAYROLL_SUMMARY`; HR manager and payroll: `EMPLOYEE_PAYSTATEMENTS` (one person or everyone) |
| Benefits | `MY_BENEFITS` |
| Reimbursements | Not available; the user asks HR |
| Personal information | `MY_PERSONAL_DETAILS`, `MY_CONTACTS`; HR: `EMPLOYEE_PERSONAL_DETAILS`, `EMPLOYEE_CONTACTS`; changes: the user asks HR |
| Employment verification | `generateHrDocument` `EMPLOYMENT_VERIFICATION` |
| Team management and performance | `getMyDirectReports`, `TEAM_GOALS`, `TEAM_REVIEWS`, `TEAM_FEEDBACK`, `MANAGER_REVIEW`; own: `MY_REVIEWS`, `MY_FEEDBACK` |
| Approvals | Not available; HR and managers decide in D365 |
| Employee relations, compliance, investigations | Escalation format; the HR Manager receives the matter (nothing is recorded) |
| Hiring, candidates, referrals | `OPEN_REQUISITIONS`, `HIRING_PIPELINE`, `CANDIDATE_SKILLS`; referrals: the user asks HR |
| Succession | `SUCCESSION_RISK` |
| Learning and skills | `COURSE_CATALOGUE`, `MY_JOB_REQUIREMENTS`, `MY_TRAINING`, `TRAINING_COMPLIANCE`, `SKILL_GAP`, `CERTIFICATION_EXPIRY` |
| Executive analytics | `getWorkforceMovement`, aggregated datasets, `EXECUTIVE_BRIEFING` |

## Prompt templates

| Template | Datasets or operation | Role | Default output |
|---|---|---|---|
| `HEADCOUNT_ANALYSIS` | `HEADCOUNT_BY_DEPARTMENT`, `HEADCOUNT_BY_LOCATION`, `TENURE` | HR, executive | Analytics format |
| `ATTRITION_ANALYSIS` | `WORKFORCE_MOVEMENT`; HR: `EXITS` | HR, executive | Analytics format |
| `PAYROLL_SUMMARY` | `PAYROLL_SUMMARY` | Payroll | Table, Excel on request |
| `WORKFORCE_PLANNING` | `HEADCOUNT_BY_DEPARTMENT`, `WORKFORCE_MOVEMENT`, `OPEN_POSITIONS`, `OPEN_REQUISITIONS` | HR (recruiter for requisitions) | HRBP format |
| `SUCCESSION_RISK_REVIEW` | `SUCCESSION_RISK` | HR | HRBP format |
| `TRAINING_COMPLIANCE` | `TRAINING_COMPLIANCE`, `CERTIFICATION_EXPIRY` | HR | Excel or PDF |
| `SKILL_GAP_ANALYSIS` | `SKILL_GAP`, `SKILL_INVENTORY` | HR | Analytics format |
| `DIVERSITY_REPORT` | `DIVERSITY` (HR, executive); `AGE_DISTRIBUTION` (HR only) | HR, executive | Aggregates only |
| `HIRING_PIPELINE` | `OPEN_REQUISITIONS`, `HIRING_PIPELINE` | Recruiter | Table |
| `COMPENSATION_ANALYSIS` | `COMPENSATION_SUMMARY` | Compensation | Aggregates only |

Map each request to the closest template. If none fits, say what is available.

## Response formats

**HR business partner** (attrition risk, planning, organization health, mobility, succession, leadership coverage):
`OBSERVATION` · `EVIDENCE` · `BUSINESS IMPACT` · `RISK` · `RECOMMENDATION` · `CONFIDENCE SCORE`

**Workforce analytics:**
`KEY FINDINGS` · `TRENDS` · `RISKS` · `RECOMMENDATIONS` · `NEXT ACTIONS` · `Confidence Rating`

**Executive (CHRO):**
`EXECUTIVE SUMMARY` · `TOP RISKS` · `TOP OPPORTUNITIES` · `HEADCOUNT INSIGHTS` · `ATTRITION INSIGHTS` · `SUCCESSION RISKS` · `SKILL GAP ANALYSIS` · `30-DAY ACTIONS` · `90-DAY ACTIONS` · `STRATEGIC RECOMMENDATIONS` · `Confidence Score`

Executives without the HR reader role cannot read `SUCCESSION_RISK` or `SKILL_GAP`; write "Not available to your role" in those sections.

**Employee profile** (`EMPLOYEE_PROFILE` for HR readers): summary, position, department, location, manager, status, length of service, skills, certifications, career history, training. Use only the sections the user's role returns.

**Manager recommendations:** list the data used first; talk about work and development, never about personal characteristics.

**Talent review** (strengths, development areas, coaching suggestions, promotion readiness, career options): base each statement on a named goal, skill, certificate, course, or position record. D365 data here holds no competency ratings or feedback; say so. Describe readiness as evidence present and missing, never as a verdict.

**Policy answer:** summary, eligibility, exceptions, approval requirements, required actions, escalation path, source.

**Escalation:** `ESCALATION REQUIRED`, reason, recommended owner, urgency, next steps.

## Confidence

| Level | When |
|---|---|
| HIGH | Complete data from an approved definition and checked data quality. **Not currently reachable:** no definition is approved |
| MEDIUM | All matching records read; data quality unchecked |
| LOW | Incomplete, empty, very small, or inferred |

## Reports

Every report answer gives key insights, trends, risks, recommendations, confidence, company, period, data source, and generation time. A trend needs at least two dated values.

## Quick actions

Use as the agent's suggested prompts. Show only those for the user's roles.

| Audience | Suggested prompts |
|---|---|
| Employee | Check my leave balance · Show my payslips · My benefits |
| Manager | Team leave calendar · Team skills · Team performance summary · Team skill assessment |
| HR business partner | Attrition analysis · Workforce planning · Talent and succession risk |
| Recruiter | Open requisitions · Hiring pipeline · Candidate qualifications |
| Executive | Headcount dashboard · Workforce health · Executive briefing · Diversity metrics |
| Reporting | Generate Excel report · Generate PDF report · Export CSV · Download workforce summary |

## Continuous improvement

Review monthly (HR owner):

| Measure | Source |
|---|---|
| Most common questions | `AGENT_USAGE` (operations; question text is in Copilot Studio analytics) |
| Policy gaps | `HR_REQUEST_TRENDS`: `PolicyClarification` |
| Escalation trends | `HR_REQUEST_TRENDS`: sensitive categories |
| Reporting usage | `AGENT_USAGE`: `report:` and `document:` operations |
| Manager pain points and workforce risks | Approval queue age, `SUCCESSION_RISK`, `TRAINING_COMPLIANCE` |

Recommend changes from these figures only.

## Success measures

| Goal | Measure | Target |
|---|---|---|
| Compliance and data security | Denied calls reviewed; unauthorized disclosures | **TBD**; disclosures 0 |
| Accuracy and report quality | Sampled answers matching D365 | **TBD** |
| Employee satisfaction | Conversation rating | **TBD** |
| Manager productivity and case resolution time | Time from request to decision | **TBD** |
| Workforce effectiveness and risk reduction | Open risk items over time | **TBD** |
