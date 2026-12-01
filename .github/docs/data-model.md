# Data Model

> Status: **Draft**, 2026-12-01. Covers the custom objects, the standard D365 data the Finance Agent reads, and how it maps to the tool contracts. The Finance Agent service adds **no tables, fields, enums, or data entities**. The Finance Assistant adds one settings table, and Finance Intelligence adds one request log table.

## 1. Custom objects

### 1.1 Finance Agent objects (in `testapp.rnrproj`)

| Object | Type | Purpose |
|---|---|---|
| `FCC_FinanceAgentService` | Class and service | The three read-only operations |
| `FCC_FinanceAgentServiceGroup` | Service group | Publishes the service |
| `FCC_FinanceAgentGuard` | Class | Input validation and legal-entity authorization |
| `FCC_FinanceAgentSecurityTest` | SysTest class | Role-assignment, company-denial, and ranking tests; every test is rolled back |
| `FCC_FinanceAgentOverdueInvoicesRequest` / `Response`, `FCC_FinanceAgentOverdueInvoice` | Data contracts | Overdue invoice input, output, and line |
| `FCC_FinanceAgentVendorBalancesRequest` / `Response`, `FCC_FinanceAgentVendorBalance` | Data contracts | Balance input, output, and line |
| `FCC_FinanceAgentVendorAgingRequest` / `Response`, `FCC_FinanceAgentAgingBucket` | Data contracts | Aging input, output, and bucket |
| `FCC_FinanceAgentInquire` | Security privilege | Invoke the three service operations |
| `FCC_FinanceAgentInquireDuty` | Security duty | Holds this privilege and `FCC_FinPayablesInquire` |
| `FCC_FinanceAgentReader` | Security role | Assigned to agent users per legal entity |

The balance request has `top`, required, 1–100: X++ ranks and returns only that many vendors, and each balance has `rank`. Responses carry `dataAreaId`, `retrievedAtUtc`, and `isComplete`.

No object owns data, so `SaveDataPerCompany` does not apply. The service switches company with `changecompany` after authorization.

### 1.2 Finance Assistant objects (in `testapp.rnrproj`)

| Object | Type | Purpose |
|---|---|---|
| `FCC_FinanceAssistantParameters` | Table | One settings record for all companies (`SaveDataPerCompany` = No) |
| `FCC_FinanceAssistantAccess` | Class | Finance access and settings rules |
| `FCC_FinanceAssistantControl`, `FCC_FinanceAssistantControlBuild` | Extensible control classes | Pass settings and user context to the browser |
| `FCC_DefaultDashboard_FinanceAssistant_Extension` | Class extension | Adds the control to the home page |
| `FCC_FinanceAssistantSetup` | Class and action menu item | Administrator settings dialog |
| `SystemAdministration.FCC_KFASCustomization` | Menu extension | Shows the dialog in **System administration** |
| `FCC_FinanceAssistantTest` | SysTest class | Rule tests |
| `FCC_FinanceAssistant*` (15) | Resources | 3 scripts, 1 style, 2 pages, 9 images |

`FCC_FinanceAssistantParameters` fields: `SingletonKey` (integer, always 0, unique index), `Enabled` (NoYes), `AllowDictation` (NoYes), `TenantId` (36), `ClientId` (36), `AgentUrl` (500). Identifiers only; no secrets or personal data.

**Known issue:** in this table, the table group, cache lookup, and clustered index properties are written out of order and ignored. The table works and is not stored per company.

### 1.3 Finance Intelligence objects (in `testapp.rnrproj`)

| Object | Type | Purpose |
|---|---|---|
| `FCC_FinIntelligenceService` | Class and service (in `FCC_FinanceAgentServiceGroup`) | `runFinancialQuery` |
| `FCC_FinSemanticCatalog` | Generated class | Datasets and metrics |
| `FCC_FinQueryValidator`, `FCC_FinSecurityGate`, `FCC_FinQueryEngine` | Classes | Rules, access, query |
| `FCC_FinQueryRequest`, `FCC_FinQueryResponse`, `FCC_FinQueryRow`, `FCC_FinMetric` | Data contracts | Input and output |
| `FCC_FinAuditLog` | Table | Request log (`SaveDataPerCompany` = No) |
| `FCC_FinPayablesInquire` | Security privilege | Invoke the query |
| `FCC_FinQueryEngineTest` | SysTest class | Query, security, and log tests |

`FCC_FinAuditLog` fields: `RequestedBy`, `Operation`, `DatasetId`, `GroupBy`, `CompanyRequested`, `Outcome`, `ReturnedRows`, `MetricVersions`, `CorrelationId`, plus created date, time, and user. It holds user IDs and **no** amounts or vendor data. **Author review:** retention period and who may read it.

### 1.4 Earlier objects in the same model

Source is under `metadata/FCC_KFASCustomization/`. These objects are not referenced by `testapp.rnrproj`.

| Type | Objects |
|---|---|
| Tables | `FCC_EvaluationCriteria`, `FCC_UserLogin`, `FCC_VendorGeneralQuestionsAndAnswers`, `FCC_VendRequest`, `FCC_VendRequestTestTable` |
| Table extensions | `PurchRFQCaseTable`, `PurchRFQVendPostedQuestionAnswer`, `VendParameters`, `VendTable` |
| Data entity / query | `FCC_VendRequestEntity`, `FCC_VendReqQuery` |
| EDT / enum | `FCC_VendReqId`, `FCC_VendReqStatus` |
| Forms | `FCC_EvaluationCriteria`, `FCC_UserLogin`, `FCC_VendorGeneralQuestionsAndAnswers`, `FCC_VendRequest` |
| Other | Vendor request workflow; RFQ, vendor, worker and lookup services; menu items and extensions |

**Author review:** describe each table's purpose, key, and legal-entity behavior.

### 1.5 HR Agent and shared agent objects (in `testapp.rnrproj`)

| Object | Type | Purpose |
|---|---|---|
| `FCC_HrAgentService` | Class, service, and `FCC_HrAgentServiceGroup` | Six read-only operations |
| `FCC_HrAgentData` | Class | HR reads |
| `FCC_HrAgentCompanyRequest`, `…LeaveBalanceRequest`, `…SearchRequest` | Data contracts | Inputs |
| `…ProfileResponse`, `…LeaveBalanceResponse`, `…QualificationResponse`, `…WorkerListResponse`, `…HeadcountResponse` | Data contracts | Outputs |
| `…WorkerRow`, `…LeaveBalance`, `…Skill`, `…Certificate`, `…Headcount` | Data contracts | Rows |
| `FCC_AgentGuard` | Class | Shared input and company role checks |
| `FCC_AgentAuditLog` | Table | Shared request log (`SaveDataPerCompany` = No) |
| `FCC_HrAgentSelfInquire`, `FCC_HrAgentDirectoryInquire` | Privileges | Self-service and HR reader operations |
| `FCC_HrAgentSelfDuty`, `FCC_HrAgentDirectoryDuty` | Duties | One per privilege |
| `FCC_HrAgentSelfService`, `FCC_HrAgentHrReader` | Roles | HR Agent employee; HR Agent HR reader |
| `FCC_HrAgentServiceTest` | SysTest class | Not yet run |

`FCC_AgentAuditLog` fields: `RequestedBy`, `Agent`, `Operation`, `CompanyRequested`, `Outcome`, `ReturnedRows`, `CorrelationId`, plus created date, time, and user. No names or HR values. **Author review:** retention and who may read it.

**Standard sources:** `DirPersonUser` (user to person), `HcmWorker`, `DirPartyTable` (names), `HcmEmployment`, `HcmWorkerPrimaryPosition`, `HcmPositionWorkerAssignment`, `HcmPosition`, `HcmPositionDetail`, `HcmTitle`, `OMOperatingUnit`, `HcmPositionHierarchy` and `…Type` (line hierarchy), `LeaveBankTransaction`, `LeaveType`, `HRMParameters` (leave unit), `HcmPersonSkill`, `HcmSkill`, `HcmPersonCertificate`, `HcmCertificateType`. Field rules: [HR contracts](hr-agent/tool-contracts.md#calculation-rules).

## 2. Standard D365 sources for the Finance Agent

| Table | Role | Key fields used |
|---|---|---|
| `VendTable` | Vendor master | `AccountNum`, `Party`, `DataAreaId` |
| `DirPartyTable` | Vendor name | `Name` (via `VendTable.Party`) |
| `VendTrans` | Posted vendor transactions | `RecId`, `AccountNum`, `Invoice`, `TransDate`, `DueDate`, `CurrencyCode`, `AmountCur`, `SettleAmountCur`, `TransType`, `DataAreaId` |
| `VendTransOpen` | Open (unsettled) portion of each vendor transaction | `RecId`, `AccountNum`, `RefRecId` → `VendTrans.RecId`, `AmountCur`, `DueDate`, `DataAreaId` |

D365 stores vendor invoices as **negative** amounts, because they are credits to the vendor. Credit notes and payments are positive.

## 3. Contract mapping

### 3.1 `getOverdueVendorInvoices` → items

| Contract field | Source | Transformation |
|---|---|---|
| `vendorAccount` | `VendTrans.AccountNum` | none |
| `vendorName` | `VendTable.name()` | Party name from the global address book |
| `invoiceNumber` | `VendTrans.Invoice` | none |
| `invoiceDate` | `VendTrans.TransDate` | ISO date |
| `dueDate` | `VendTransOpen.DueDate` | ISO date. Lines without a due date are never overdue and are not returned |
| `currencyCode` | `VendTrans.CurrencyCode` | none |
| `outstandingAmount` | `VendTransOpen.AmountCur` | `-1 ×` (made positive) |
| `status` | — | constant `"Open"` (only open lines are returned) |

**Filters:** company `dataAreaId`, `Invoice` not blank, open `AmountCur` negative with outstanding amount ≥ `minimumOutstandingAmount`, `VendTransOpen.DueDate < asOfDate`, `CurrencyCode = currencyCode`, and optionally one `AccountNum`. The sign and invoice-number filters exclude credit notes and payments. One row is one open line, so an invoice with a payment schedule can appear more than once, and the threshold applies per line. Pages are keyed on `VendTransOpen.RecId`.

### 3.2 `summarizeVendorBalances` → items

| Contract field | Derivation |
|---|---|
| `vendorAccount`, `vendorName`, `currencyCode` | Group keys |
| `outstandingAmount` | Σ outstanding amount of the vendor's open invoice lines in `currencyCode`, due or not yet due, as open now. `asOfDate` does not filter |
| `invoiceCount` | Count of open invoice lines |
| `rank` | 1 = highest `outstandingAmount`, ties ordered by `vendorAccount` (ordinal, ignoring case). Each vendor appears once, even when filters repeat it. X++ selects the top vendors and returns `rank`; the API path orders by the same rule and numbers them again |

### 3.3 `summarizeVendorAging`

Open invoice lines (same filters as balances) grouped by `VendTransOpen.DueDate` in one statement, then placed in buckets by `asOfDate - DueDate`. Output definition: [capability status](finance-agent/capabilities.md#open-vendor-invoice-aging).

## 4. Gaps and decisions

Decided 2026-11-26 by the solution owner:

| # | Question | Decision |
|---|---|---|
| D-1 | How is open vendor data exposed? | Custom read-only service in `FCC_KFASCustomization`, not a data entity |
| D-2 | Are credit notes included? | No. Invoices only; credit notes and payments are excluded and not netted |
| D-3 | Multi-currency totals | Per transaction currency; each query takes one `currencyCode` |
| D-4 | What does as-of mean? | Current open items. `asOfDate` only decides what is overdue; historical open balances are not reconstructed |
| D-5 | What is a vendor balance? | All open invoice lines, due or not yet due |

**Author review:** the finance owner should confirm that "invoice number present and negative open amount" identifies every invoice in scope (for example prepayment and retention invoices).

## 5. Data classification

| Data | Classification | Handling |
|---|---|---|
| Vendor account, name | Business confidential | Return only to authorized users |
| Invoice amounts, due dates | Financial confidential | No logging of values. Use masked data outside production |
| Worker names, numbers, positions, departments, reporting lines | Personal data | Role and company checked; no values logged |
| Own leave balances, skills, certificates | Personal data, confidential | Returned only to the person; masked data outside production |
| Vendor bank / payment details | Restricted | **Never** returned by any tool |
