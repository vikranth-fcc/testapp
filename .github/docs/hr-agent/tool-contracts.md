# HR Agent: tool contracts

> Status: **Deployed to DEV; the changes of 2026-12-09 (verification letter, HR manager role, nine datasets, organization chart limit) are deployed to DEV; the connector is not re-imported**, 2026-12-09. The machine-readable definition is the [direct connector](../../../hr-agent/connector/hr-agent-d365-direct.swagger.json); X++ contracts are the source.

Service: `/api/services/FCC_HrAgentServiceGroup/FCC_HrAgentService/<operation>`, `POST`, body `{ "_request": { … } }`. Operations are read-only except the [request operations](#catalogue-service), which are **not in the connector** since 2026-12-09 (the agent writes nothing).

## Inputs

| Operation | Required | Optional |
|---|---|---|
| `getMyProfile` | `dataAreaId` | |
| `getMyLeaveBalances` | `dataAreaId`, `asOfDate` (yyyy-MM-dd) | |
| `getMyQualifications` | `dataAreaId` | |
| `getMyDirectReports` | `dataAreaId` | |
| `getMyPositionHistory` | `dataAreaId` | |
| `getTeamLeaveCalendar` | `dataAreaId`, `fromDate`, `toDate` (yyyy-MM-dd, at most 92 days apart) | |
| `searchEmployees` | `dataAreaId`, `pageSize` (1–100) | `nameContains`, `departmentNumber`, `afterRecId` |
| `getHeadcountByDepartment` | `dataAreaId` | |
| `getTenureDistribution` | `dataAreaId` | |

`dataAreaId` is 1–5 letters or digits. `nameContains` is at most 100 characters without `* ? % _ [ ] \`, leading or trailing spaces, or control characters.

## Outputs

Every response has `errorCode`, `errorMessage`, `correlationId`, `sourceSystem`, `retrievedAtUtc`, `dataAreaId`, `isComplete`.

| Operation | Additional fields |
|---|---|
| `getMyProfile` | `personnelNumber`, `name`, `employmentType`, `employmentStartDate`, `departmentNumber`, `departmentName`, `positionId`, `positionDescription`, `title`, `managerPersonnelNumber`, `managerName` |
| `getMyLeaveBalances` | `asOfDate`, `balanceUnit` (`Hours` or `Days`), `calculationBasis`, `items[]`: `leaveTypeId`, `description`, `balance` |
| `getMyQualifications` | `skills[]`: `skillId`, `description`, `isCertified`; `certificates[]`: `certificateTypeId`, `description`, `issueDate`, `expirationDate` |
| `getMyDirectReports`, `searchEmployees` | `items[]`: `personnelNumber`, `name`, `employmentType`, `departmentNumber`, `departmentName`, `positionId`, `positionDescription`, `title`; `nextRecId` (search only) |
| `getMyPositionHistory` | `calculationBasis`, `items[]`: `positionId`, `positionDescription`, `departmentNumber`, `departmentName`, `validFrom`, `validTo` |
| `getTeamLeaveCalendar` | `balanceUnit`, `calculationBasis`, `items[]`: `personnelNumber`, `name`, `leaveTypeId`, `leaveDate`, `amount`, `status` |
| `getTenureDistribution` | `totalHeadcount`, `calculationBasis`, `items[]`: `label`, `employeeCount` (five fixed ranges) |
| `getHeadcountByDepartment` | `totalHeadcount`, `calculationBasis`, `items[]`: `departmentNumber`, `departmentName`, `employeeCount`, `contractorCount` |

## Operations added for organization and analytics

| Operation | Inputs besides `dataAreaId` | Returns |
|---|---|---|
| `getOrganizationChart` | `depth` (1–3, always 1 without an HR role); `personnelNumber` empty for yourself (another person needs HR reader or HR manager) | `level`, number, name, position, manager number |
| `getWorkforceMovement` | `fromDate`, `toDate`: past, at most 366 days. HR reader or executive | Opening and closing headcount, hires, exits, exit rate, months |
| `getSkillInventory` | | Workers and certified workers per skill |
| `findCertifiedEmployees` | `certificateTypeId` | Holders with issue and expiry dates |
| `getEmploymentHistory` | `personnelNumber` | Employment records in the company |
| `getSpanOfControl` | | Manager count, average, reports per manager |

These and the operations above live in `FCC_HrAgentService`. List results hold at most 100 rows. `EMPLOYEE_NOT_FOUND`: no current employee with that number in the company.

## Catalogue service

`/api/services/FCC_HrAgentServiceGroup/FCC_HrAgentCatalogService/<operation>`

| Operation | Inputs besides `dataAreaId` | Returns |
|---|---|---|
| `getMyRoles` | | `roles[]` |
| `getHrData` | `datasetId`; optional `fromDate`, `toDate` (default: the 365 days to today; at most 365 days apart), `filter`, `pageNumber` | `title`, `columns[]`, `rows[].values[]`, `insights[]`, `confidence`, `calculationBasis`, `totalRows`, `hasMorePages` |
| `generateHrReport` | As above plus `format`: `CSV`, `HTML`, `XLSX`, `PDF` | `fileName`, `contentType`, `contentBase64`, `recordCount`, `insights[]`, `confidence` |
| `generateHrDocument` | `documentType`, `reference` where needed | A PDF in `contentBase64` |
| `submitHrRequest` | `category`, `subject` (≤ 100), `details` (≤ 1000) | The request in `items[]`, `message` |
| `getHrRequests` | `scope`: `Mine`, `Queue` | Up to 100 requests, newest first |
| `decideHrRequest` | `requestId`, `decision`: `Approved`, `Rejected`, `Cancelled`; optional `note` | The updated request |

A page holds 100 rows; a dataset or report holds at most 5,000, then `isComplete` is false. Added errors: `RECORD_NOT_FOUND`, `SENSITIVE_NUMBER_NOT_ALLOWED`, `REQUEST_NOT_PENDING`.

### Datasets

| Audience | Datasets |
|---|---|
| Own data | `MY_PAYSTATEMENTS`, `MY_COMPENSATION`, `MY_BENEFITS`, `MY_TRAINING`, `MY_GOALS`, `MY_PERFORMANCE_JOURNAL`, `MY_CONTACTS`, `MY_EMERGENCY_CONTACTS`, `MY_BANK_ACCOUNTS`, `MY_TAX_INFORMATION`, `MY_EDUCATION`, `MY_EXPERIENCE`, `MY_ASSETS`, `MY_PERSONAL_DETAILS`, `MY_JOB_REQUIREMENTS`, `COURSE_CATALOGUE`, `MY_REVIEWS`, `MY_FEEDBACK` |
| Manager (direct reports) | `TEAM_SKILLS`, `TEAM_CERTIFICATIONS`, `TEAM_GOALS`, `TEAM_TRAINING`, `TEAM_REVIEWS`, `TEAM_FEEDBACK` |
| HR reader | `EMPLOYEE_MASTER`, `EMPLOYEE_PROFILE` (`filter` = personnel number), `ORGANIZATION_TREE`, `AGE_DISTRIBUTION` (HR readers only), `CONTACT_DIRECTORY`, `NEW_HIRES`, `EXITS`, `TRANSFERS`, `TRAINING_COMPLIANCE`, `CERTIFICATION_EXPIRY`, `SKILL_GAP`, `LEAVE_BALANCES`, `SUCCESSION_RISK`, `OPEN_POSITIONS`, `AGENT_USAGE`, `EMPLOYEE_PERSONAL_DETAILS` and `EMPLOYEE_CONTACTS` (`filter` = personnel number, required; HR manager too) |
| HR manager | `EMPLOYEE_REVIEWS`, `EMPLOYEE_FEEDBACK` (`filter` = personnel number, required) |
| HR manager or payroll | `EMPLOYEE_PAYSTATEMENTS` (`filter` = personnel number, or empty for everyone paid in the range; `fromDate` and `toDate` as usual) |
| HR reader or executive | `HEADCOUNT_BY_DEPARTMENT`, `HEADCOUNT_BY_LOCATION`, `TENURE`, `WORKFORCE_MOVEMENT`, `SKILL_INVENTORY`, `DIVERSITY`, `HR_REQUEST_TRENDS` |
| Payroll | `PAYROLL_SUMMARY` (totals) |
| Compensation | `COMPENSATION_SUMMARY` |
| Recruiter | `OPEN_REQUISITIONS`, `HIRING_PIPELINE`, `CANDIDATE_SKILLS` (`filter` = recruitment project) |

`WORKFORCE_MOVEMENT` rejects a future `toDate`. `HR_REQUEST_TRENDS` accepts whole past months only (default: the last 12). `PAYROLL_SUMMARY` and `COMPENSATION_SUMMARY` withhold groups under 5 distinct workers; compensation returns people, average, and total only. Report files also carry rule-based risks, trends, and KPIs, and Excel details are sorted.

Employment start (profile, letter, master, tenure) is the earliest start of the continuous employment.

Each dataset returns its own calculation basis. `CERTIFICATION_EXPIRY` looks at expiry dates in the range, so give future dates. `OPEN_POSITIONS` and `SUCCESSION_RISK` cover departments where the company has workers, because positions are not company records.

### Documents

| `documentType` | Who | `reference` |
|---|---|---|
| `EMPLOYMENT_VERIFICATION` | Self; HR reader for another | Empty, or personnel number |
| `TRAINING_SUMMARY`, `PERFORMANCE_SUMMARY`, `MANAGER_REVIEW` | Self (manager review: own direct reports) | Empty |
| `PROMOTION_PACKET` | HR reader | Personnel number |
| `OFFER_LETTER` | Recruiter | Application number |
| `EXECUTIVE_BRIEFING` | HR reader or executive | Empty |

`EMPLOYMENT_VERIFICATION` states name, personnel number, company, job title (position title, else position description, else `[HR to complete]`), and employment start; no salary. The job title line is deployed to DEV (2026-12-09). There is no experience certificate type.

## Errors

| `errorCode` | Meaning |
|---|---|
| empty | Success |
| `COMPANY_CONTEXT_REQUIRED` | No `dataAreaId` |
| `INVALID_PARAMETER` | A value failed validation |
| `AUTHORIZATION_DENIED` | No role for the company, or unknown company (not distinguished) |
| `EMPLOYMENT_NOT_FOUND` | Own-data operations: the user is not linked to a worker with a current employment in the company |

On an error, no data is returned and `dataAreaId` is empty. An unexpected failure returns a service error and is logged as `FAILED`.

## Calculation rules

| Topic | Rule |
|---|---|
| Current records | Employment, position, assignment, and reporting line are those valid now |
| Department and title | From the primary position; empty when there is none |
| Manager | Holder of the position above the primary position in the **line** hierarchy; empty when none or vacant |
| Direct reports | Holders of positions directly below any current position of the caller, employed in the company; first 100, without paging |
| Leave balance | Sum of the company's leave bank transactions for the worker, dated on or before `asOfDate`. No pending requests or future accruals. Types without transactions are not listed |
| Skills | Actual skills only; target skills and rating levels are not returned |
| Certificates | All recorded, including expired; empty date means none |
| Search | Name contains the text; department matches the primary position. Ordered by internal record ID; continue with `nextRecId` until `isComplete` |
| Position history | All assignments of the caller's worker in any company, oldest first, up to 100; empty `validTo` means no end. Description and department are current values |
| Team leave | Leave days dated in the range for direct reports employed in the company, from requests that are approved, completed, submitted, or in review (`status`); leave of absence, draft, cancelled, and denied excluded; up to 100 days, then `isComplete` is false |
| Tenure | Whole years from the start of continuous employment to today; ranges under 1, 1 to under 3, 3 to under 5, 5 to under 10, 10 or more. Employees and contractors both |
| Headcount | One per current employment in the company, grouped by primary department. Current only; no history or full-time equivalent |

## `getUserContext`

No input (deployed to DEV 2026-12-04; SysTests passed; not called over HTTP). Output: `errorCode`, `errorMessage`, `correlationId`, `sourceSystem`, `retrievedAtUtc`, `today`, `defaultCompany` (the only company, else the user's own employer, preferring the D365 default company, else that default when listed), `personnelNumber`, `employeeName`, `companyCount`, `isComplete`, and `companies` (`dataAreaId`, `name`, `roles`, `ownEmployment`). `AUTHORIZATION_DENIED` when no company is available.
