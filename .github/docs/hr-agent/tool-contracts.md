# HR Agent: tool contracts

> Status: **Built, not deployed**, 2026-12-01. The machine-readable definition is the [direct connector](../../../hr-agent/connector/hr-agent-d365-direct.swagger.json); X++ contracts are the source.

Service: `/api/services/FCC_HrAgentServiceGroup/FCC_HrAgentService/<operation>`, `POST`, body `{ "_request": { … } }`. All operations are read-only.

## Inputs

| Operation | Required | Optional |
|---|---|---|
| `getMyProfile` | `dataAreaId` | |
| `getMyLeaveBalances` | `dataAreaId`, `asOfDate` (yyyy-MM-dd) | |
| `getMyQualifications` | `dataAreaId` | |
| `getMyDirectReports` | `dataAreaId` | |
| `searchEmployees` | `dataAreaId`, `pageSize` (1–100) | `nameContains`, `departmentNumber`, `afterRecId` |
| `getHeadcountByDepartment` | `dataAreaId` | |

`dataAreaId` is 1–5 letters or digits. `nameContains` is at most 100 characters without `* ? % _ [ ] \`, leading or trailing spaces, or control characters.

## Outputs

Every response has `errorCode`, `errorMessage`, `correlationId`, `sourceSystem`, `retrievedAtUtc`, `dataAreaId`, `isComplete`.

| Operation | Additional fields |
|---|---|
| `getMyProfile` | `personnelNumber`, `name`, `employmentType`, `employmentStartDate`, `departmentNumber`, `departmentName`, `positionId`, `positionDescription`, `title`, `managerPersonnelNumber`, `managerName` |
| `getMyLeaveBalances` | `asOfDate`, `balanceUnit` (`Hours` or `Days`), `calculationBasis`, `items[]`: `leaveTypeId`, `description`, `balance` |
| `getMyQualifications` | `skills[]`: `skillId`, `description`, `isCertified`; `certificates[]`: `certificateTypeId`, `description`, `issueDate`, `expirationDate` |
| `getMyDirectReports`, `searchEmployees` | `items[]`: `personnelNumber`, `name`, `employmentType`, `departmentNumber`, `departmentName`, `positionId`, `positionDescription`, `title`; `nextRecId` (search only) |
| `getHeadcountByDepartment` | `totalHeadcount`, `calculationBasis`, `items[]`: `departmentNumber`, `departmentName`, `employeeCount`, `contractorCount` |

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
| Headcount | One per current employment in the company, grouped by primary department. Current only; no history or full-time equivalent |
