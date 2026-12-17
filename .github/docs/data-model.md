# Data Model

> Status: **Draft**, 2026-12-16. Covers the custom objects, the standard D365 data the Finance Agent reads, and how it maps to the tool contracts. The Finance Agent service adds **no tables, fields, enums, or data entities**; it logs its calls in the Finance Intelligence request log (deployed to DEV 2026-12-01). The Finance Assistant adds one settings table, and Finance Intelligence adds one request log table.

## 1. Custom objects

### 1.1 Finance Agent objects (in `testapp.rnrproj`)

| Object | Type | Purpose |
|---|---|---|
| `FCC_FinanceAgentService` | Class and service | The three read-only operations, the close status, and a pass-through `runFinancialQuery` |
| `FCC_FinanceAgentServiceGroup` | Service group | Publishes the service |
| `FCC_FinanceAgentGuard` | Class | Input validation and legal-entity authorization |
| `FCC_FinanceAgentSecurityTest` | SysTest class | Role-assignment, company-denial, and ranking tests; every test is rolled back |
| `FCC_FinanceAgentOverdueInvoicesRequest` / `Response`, `FCC_FinanceAgentOverdueInvoice` | Data contracts | Overdue invoice input, output, and line |
| `FCC_FinanceAgentVendorBalancesRequest` / `Response`, `FCC_FinanceAgentVendorBalance` | Data contracts | Balance input, output, and line |
| `FCC_FinanceAgentVendorAgingRequest` / `Response`, `FCC_FinanceAgentAgingBucket` | Data contracts | Aging input, output, and bucket |
| `FCC_FinCloseStatusRequest` / `Response`, `FCC_FinCloseTask` | Data contracts | Close status input, output, and one task (deployed to DEV 2026-12-01; tests passed) |
| `FCC_FinCloseStatusTest` | SysTest class | 4 close status tests, passed 2026-12-01 |
| `FCC_FinAgentContextResponse`, `FCC_FinAgentContextCompany` | Data contracts | Conversation defaults and one company, with the areas available there, including `paymentReview` (deployed to DEV 2026-12-04) |
| `FCC_FinAgentContextTest` | SysTest class | 2 tests, passed 2026-12-04 |
| `FCC_FinanceAgentInquire` | Security privilege | Invoke the vendor operations, `getFinancialCloseStatus`, `getUserContext` and `getExchangeRates` (the other Finance Agent `*Inquire` privileges also grant `getUserContext` and `getExchangeRates`) |
| `FCC_FinanceAgentInquireDuty` | Security duty | Holds this privilege and `FCC_FinPayablesInquire` |
| `FCC_FinanceAgentReader` | Security role | Assigned to agent users per legal entity |

The balance request has `top`, required, 1–100: X++ ranks and returns only that many vendors, and each balance has `rank`. Responses carry `dataAreaId`, `retrievedAtUtc`, and `isComplete`.

No object owns data, so `SaveDataPerCompany` does not apply. The service switches company with `changecompany` after authorization.

### 1.2 Finance Assistant objects (in `testapp.rnrproj`)

| Object | Type | Purpose |
|---|---|---|
| `FCC_FinanceAssistantParameters` | Table | One settings record for all companies (`SaveDataPerCompany` = No) |
| `FCC_FinanceAssistantAccess` | Class | Who sees the assistant (any `FCC_Fin*` role or finance page access) and settings rules |
| `FCC_FinanceAssistantControl`, `FCC_FinanceAssistantControlBuild` | Extensible control classes | Pass settings and user context to the browser. Since 2026-12-14 (source only, not deployed): command `LogTurn`, called by the chat window after each question, writes one `ChatTurn` line to `FCC_AgentAuditLog` (outcome, duration, answer length, and the question and last answer text of both agents in the new fields `QuestionText` (cut to 8,000 characters) and `AnswerText` (cut to 8,000); changed 2026-12-14, deployed to DEV). A failure to write never reaches the user |
| `FCC_FinCurrencyConverter`, `FCC_FinCurrencyTest` | Class, test class | Since 2026-12-14 (source only, not deployed, not built or run): converts the amounts of a finished query response to the request value `reportingCurrencyCode` (optional, a currency code, else `INVALID_PARAMETER`) at the as-of date rate of the D365 currency module. With no rate nothing is converted and the calculation basis names the missing rate. The ledger datasets convert themselves. Changes no business data. **Author review:** build, run the tests, contract and schema text for the new request value |
| `FCC_DefaultDashboard_FinanceAssistant_Extension` | Class extension | Adds the control to the home page |
| `FCC_FinanceAssistantSetup` | Class and action menu item | Administrator settings dialog |
| `SystemAdministration.FCC_KFASCustomization` | Menu extension | Shows the dialog in **System administration** |
| `FCC_FinanceAssistantTest` | SysTest class | Rule tests |
| `FCC_FinanceAssistant*` (15) | Resources | 3 scripts, 1 style, 2 pages, 9 images |

`FCC_FinanceAssistantParameters` fields: `SingletonKey` (integer, always 0, unique index), `Enabled` (NoYes), `AllowDictation` (NoYes), `TenantId` (36), `ClientId` (36), `AgentUrl` (500), `EnabledLanguages` (60). Identifiers and settings only; no secrets or personal data.

**Known issue:** in this table, the table group, cache lookup, and clustered index properties are written out of order and ignored. The table works and is not stored per company.

### 1.3 Finance Intelligence objects (in `testapp.rnrproj`)

| Object | Type | Purpose |
|---|---|---|
| `FCC_FinIntelligenceService` | Class and service (in `FCC_FinanceAgentServiceGroup`) | `runFinancialQuery` |
| `FCC_FinSemanticCatalog` | Generated class | Datasets and metrics |
| `FCC_FinQueryValidator`, `FCC_FinSecurityGate`, `FCC_FinQueryEngine` | Classes | Rules, access, shared query logic (abstract engine) |
| `FCC_FinPayablesQueryEngine`, `FCC_FinReceivablesQueryEngine` | Classes | Table reads per domain: `VendTransOpen`/`VendTrans` and `CustTransOpen`/`CustTrans`, names from `VendTable` and `CustTable` (deployed to DEV 2026-12-01). Customer invoice lines also read the standard `CustDispute` (status of the dispute per customer transaction; read only; deployed to DEV 2026-12-02) |
| `FCC_FinD365Link`, `FCC_FinD365LinkTest` | Classes | `d365Url` on query results: standard open and past due invoice pages, only when the user can open them. Reads no tables |
| `FCC_FinVendorLedgerEngine`, `FCC_FinSalesEngine` | Classes | **Deployed to DEV 2026-12-09 (X++ tests passed; not tried with the agent).** Vendor ledger: net vendor balances (`VendTable`, `VendTransOpen`, `VendTrans`), vendors in several companies (`VendTable.Party` across readable companies), partly and fully settled invoices (`VendTrans`, `VendTransOpen`); datasets in `vendor-ledger.json`. Sales orders: `SalesTable` and `SalesLine`; dataset in `sales.json`. Read only |
| `FCC_FinCustomerInvoiceEngine` | Class | **Deployed to DEV 2026-12-10.** Posted customer invoices of one customer (`CustInvoiceJour`, open amount from `CustTrans`); dataset `AR.CustomerInvoices` in `receivables.json`. Read only, receivables role |
| `FCC_FinSalesInquire`, `FCC_FinSalesInquireDuty`, `FCC_FinSalesReader` | Privilege, duty, role | Sales order access for `SD.SalesOrders` (synchronized in DEV 2026-12-09; assigned to no one) |
| `FCC_FinLedgerSalesTest` | SysTest class | 11 tests for the not-due filter, vendor balances, settled invoices, vendors in several companies (request checks), and sales orders (passed in DEV 2026-12-09) |
| `FCC_FinQueryRequest`, `FCC_FinQueryRow` (changed) | Data contracts | New request values `notDueOnly`, `balanceType`, `settlementStatus`; new row values `companyId`, `partyNumber`, `companyCount`, `settlementStatus`, `invoiceAmount`, `settledAmount`, `settlementDate`, `salesOrderNumber`, `salesStatus`, `orderDate`, `currencyCode` |
| `FCC_FinReceivablesInquire`, `FCC_FinReceivablesInquireDuty`, `FCC_FinReceivablesReader` | Privilege, duty, role | Receivables access (deployed to DEV 2026-12-01; assigned to no one by this solution) |
| `FCC_FinReceivablesQueryTest` | SysTest class | 7 receivables tests, passed 2026-12-01 |
| `FCC_FinApReviewEngine`, `FCC_FinApReviewRules` | Classes | Purchase review datasets (purchase order lines, product receipts, pending and posted vendor invoices) and the matching and duplicate review flags. Deployed to DEV 2026-12-03 |
| `FCC_FinApReviewInquire`, `FCC_FinApReviewInquireDuty`, `FCC_FinApReviewReader` | Privilege, duty, role | Purchase review access (synchronized in DEV 2026-12-03; assigned to no one by this solution) |
| `FCC_FinApReviewTest` | SysTest class | 18 tests, passed in DEV 2026-12-03 |
| `FCC_FinPaymentReviewEngine` | Class | Payment review dataset and flag rules (deployed to DEV 2026-12-04, X++ tests passed; not called over HTTP, not tried with the agent) |
| `FCC_FinPaymentReviewInquire`, `FCC_FinPaymentReviewInquireDuty`, `FCC_FinPaymentReviewReader` | Privilege, duty, role | Payment review access (synchronized in DEV 2026-12-04; assigned to no one) |
| `FCC_FinPaymentReviewTest` | SysTest class | 8 tests, passed in DEV 2026-12-04 |
| `FCC_FinQueryRequest`, `FCC_FinQueryResponse`, `FCC_FinQueryRow`, `FCC_FinMetric` | Data contracts | Input and output |
| `FCC_FinReportEngine` and `FCC_FinOpenItemReportEngine`, `FCC_FinStatementReportEngine`, `FCC_FinPaymentReportEngine`, `FCC_FinBankReportEngine` | Classes | **Deployed to DEV 2026-12-10**. The finance report datasets (`finance-reports.json`): base rules and paging, open items on a date, histories, payments and receipts, bank reports. New request values `bankAccount`, `paymentMethod`, `status`, `agingBasis`, `invoiceNumber`; response `totals`, `accountingCurrencyCode`; report row fields. **Deployed to DEV 2026-12-10**: request values `compareFromDate`, `compareAsOfDate`, row fields `previousAmount`, `changeAmount`, and dataset `BANK.Transactions` (`BankAccountTrans`); no new objects. Read only |
| `FCC_FinBankInquire`, `FCC_FinBankInquireDuty`, `FCC_FinBankReader` | Privilege, duty, role | Bank data access (deployed to DEV 2026-12-10) |
| `FCC_FinD365Link` | Class | Builds `d365Url` for the open invoice datasets. Deployed to DEV 2026-12-10 (X++ tests passed); a live link is not verified. |
| `FCC_FinD365LinkTest` | SysTest class | 2 tests: page choice and link content (not confirmed as run) |
| `FCC_FinReportTest` | SysTest class | 14 tests (compiled, not run) |
| `FCC_FinReportTable`, `FCC_FinReportFile`, `FCC_FinPdfLayout` (text widths and wrapping), `FCC_FinPdfWriter` (PDF pages with column groups; deployed to DEV 2026-12-15), `FCC_FinReportFileTest`, resource `FCC_FinReportLogo` | Classes, test class, image resource | FIN-38, deployed to DEV 2026-12-14. `FCC_FinReportTable` reads the rows of a response into typed columns (the `parm` methods of `FCC_FinQueryRow` that hold a value). `FCC_FinReportFile` writes them as CSV, XLSX (EPPlus), PDF (written by hand, logo as JPEG), or DOCX (Open XML in a zip, logo as PNG). No table and no security change; the request value `outputFormat` and the response values `fileName`, `fileMimeType`, `fileContent` are new on `FCC_FinQueryRequest` and `FCC_FinQueryResponse` |
| `FCC_FinCurrencyConverter`, `FCC_FinCurrencyTest` | Classes | BR-34, deployed to DEV 2026-12-14. Converts the rows, totals, and calculation basis of any dataset to `reportingCurrencyCode` (new field of `FCC_FinQueryRequest`) with the D365 exchange rates at the as-of date; no rate means no conversion and the `RateMissing` flag |
| `FCC_AgentExchangeRate`, `FCC_AgentExchangeRateRequest`, `FCC_AgentExchangeRateResponse`, `FCC_AgentExchangeRateRow`, `FCC_AgentExchangeRateTest` | Classes | FIN-66, deployed to DEV 2026-12-16: exchange rates of the currency module for every agent (`ExchangeRateType`, `ExchangeRateCurrencyPair`, `ExchangeRate`, read only), direct or cross; contracts of `getExchangeRates`; 7 tests |
| `FCC_FinanceAssistantControl.logTurn` | Method | Form command `LogTurn`: one `FCC_AgentAuditLog` row per chat question (`Operation` = `ChatTurn`), see [technical design](technical-design.md) |
| `FCC_FinLedgerReportEngine` | Class | General ledger datasets (`ledger.json`); since 2026-12-14 amounts convert to the requested currency with period-end rates, falling back to the accounting currency with the `RateMissing` flag (BR-34); **deployed to DEV 2026-12-11; 172 of 172 model X++ tests passed**; with the `PaidFromAccount` grouping, 173 of 173 passed; `GL.Balances` (balance and trial balance of main accounts) is deployed to DEV 2026-12-12 |
| `FCC_FinLedgerInquire`, `FCC_FinLedgerInquireDuty`, `FCC_FinLedgerReader` | Privilege, duty, role | Ledger data access (E-8); deployed to DEV 2026-12-11, not assigned |
| `FCC_FinAssetReportEngine`, `FCC_FinAssetReportTest` | Classes | Fixed asset acquisitions (`FA.Acquisitions`, `fixed-assets.json`; reads `AssetTrans` and `AssetTable`); deployed to DEV 2026-12-12; 182 of 182 model X++ tests passed, 271 of 271 .NET tests passed; not tried with the agent |
| `FCC_FinAssetInquire`, `FCC_FinAssetInquireDuty`, `FCC_FinAssetReader` | Privilege, duty, role | Fixed asset data access; deployed to DEV 2026-12-12, not assigned |
| `FCC_FinSalesAnalysisEngine`, `FCC_FinSalesAnalysisTest` | Classes | Posted sales analysis (`SD.SalesAnalysis`, `sales.json`): sales order and project invoices by year and month, customer, item, financial dimension, company (FIN-58 to FIN-61) |
| `FCC_FinSalesAnalysisInquire`, `FCC_FinSalesAnalysisInquireDuty`, `FCC_FinSalesAnalysisReader` | Privilege, duty, role | Sales analysis access, per company; cost and margin, so separate from the sales order role |
| `FCC_FinLedgerReportTest` | SysTest class | 9 tests (passed in DEV 2026-12-11, on `USMF` data) |
| `FCC_FinAuditLog` | Table | **Earlier** request log of the Finance Agent. New entries go to the shared `FCC_AgentAuditLog`; this table keeps only the rows written before 2026-12-02 |
| `FCC_FinPayablesInquire` | Security privilege | Invoke the query |
| `FCC_FinQueryEngineTest` | SysTest class | Query, security, and log tests |

`FCC_FinAuditLog` fields (unchanged): `RequestedBy`, `Operation`, `DatasetId`, `GroupBy`, `CompanyRequested`, `Outcome`, `ReturnedRows`, `MetricVersions`, `CorrelationId`, plus created date, time, and user. Finance entries now appear in `FCC_AgentAuditLog` with `Agent` = `Finance`, the dataset in `Subject`, and `GroupBy=…;Metrics=…` in `Detail`. No amounts, vendors, or other business values are stored. **Author review:** retention and who may read the tables.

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
| `FCC_HrAgentService`, `FCC_HrAgentCatalogService` | Classes and services in `FCC_HrAgentServiceGroup` | 15 fixed reads; 7 catalogue, file, and request operations |
| `FCC_HrAgentCatalog`, `FCC_HrAgentData`, `…PersonalData`, `…OrgData` | Classes | Dataset rules and HR reads |
| `FCC_HrAgentTable`, `FCC_HrAgentRenderer` | Classes | Result table and file output |
| `FCC_HrAgent*Request`, `*Response`, `*Row`, `…CaseQuery`, `…ResponseBase`, row classes | Data contracts | Inputs and outputs |
| `FCC_AgentGuard` | Class | Shared input and company role checks |
| `FCC_AgentAuditLog` | Table | Shared request log |
| `FCC_HrAgentCase` | Table | HR requests and escalations |
| `FCC_HrAgentSelfInquire`, `…DirectoryInquire`, `…CatalogInquire`, `…MovementInquire` | Privileges | Operation access |
| `FCC_HrAgentSelfDuty`, `…DirectoryDuty`, `…CatalogDuty`, `…ExecutiveDuty` | Duties | The first two also include the catalogue privilege; the last gives executives workforce movement |
| `FCC_HrAgentSelfService`, `…HrReader`, `…CaseOwner`, `…Recruiter`, `…Payroll`, `…Compensation`, `…Executive` | Roles | See [roles](hr-agent/overview.md#roles) |
| `FCC_HrAgentServiceTest`, `FCC_HrAgentCatalogServiceTest` | SysTest classes | Not yet run |

Both tables are not stored per company.

- `FCC_AgentAuditLog` (one log for every agent): `RequestedBy`, `Agent`, `Operation`, `CompanyRequested`, `Outcome`, `ReturnedRows`, `CorrelationId`, `Roles`, `RiskLevel`, `Subject` (dataset or report), `Detail` (short `name=value;` list), `DurationMs` (time in D365; deployed to DEV 2026-12-08), created date, time, and user. No names or HR values.
- Request log tools (deployed to DEV 2026-12-08): form and display menu item `FCC_AgentAuditLog`; privilege `FCC_AgentLogView`, duty `FCC_AgentLogViewDuty`, role `FCC_AgentLogReader`; retention cleanup `FCC_AgentLogCleanupContract`, `…Service`, `…Controller` with action menu item `FCC_AgentLogCleanup`; tests `FCC_AgentAuditLogTest`.
- `FCC_HrAgentCase`: `CaseId` (unique), `Company`, `Category`, `Subject`, `Details`, `Worker`, `RequestedBy`, `Status`, `RiskLevel`, `Owner`, `DecidedBy`, `DecisionNote`, created and modified. **May hold sensitive free text.** **Author review:** retention and who may read both tables.

**Standard sources:** `DirPersonUser`, `DirPartyTable`, `DirPartyLocation`, `LogisticsPostalAddress`, `LogisticsElectronicAddress`; `HcmWorker`, `HcmEmployment`, `HcmWorkerPrimaryPosition`, `HcmPosition` with `Detail`, `Duration`, `WorkerAssignment`, `Hierarchy`; `HcmTitle`, `OMOperatingUnit`; `LeaveBankTransaction`, `LeaveRequest`, `LeaveRequestDetail`, `LeaveType`, `HRMParameters`; `HcmPersonSkill`, `HcmSkill`, `HcmRatingLevel`, `HcmPersonCertificate`, `HcmCertificateType`, `HcmPersonEducation` and lookups, `HcmPersonProfessionalExperience`, `HcmPersonPrivateDetails` (birth date for self and age aggregates, gender for aggregates), personal contact, payroll tax code and region, course type and job preference tables, `HcmWorkerBankAccount` (masked), `HcmPersonLoan`, `HcmLoanItem`; `HRMCompFixedEmpl`, `HcmWorkerEnrolledBenefit`, `HcmBenefit`, `HcmBenefitPlan`, `PayrollPayStatement` with its lines (`PayrollPayStatementEarningLine`, `PayrollPayStatementBenefitLine`, `PayrollPayStatementTaxLine`), `PayrollEarningCode`, `PayrollTaxCode`, `PayrollPayPeriod`, `PayrollPayCycle` (read from 2026-12-15 for the payroll breakdown and the pay calendar); `JmgTermReg` (clock-in and clock-out registrations) and `JmgStampJournalTable` (calculated overtime), read from 2026-12-15 for attendance; `HRMCourseAttendee`, `HRMCourseTable`, `HcmGoal`, `HcmPerfJournal`, `HcmDiscussion` (reviews: finished date, final rating; the `status` field is obsolete and not read), `HcmPerfPraise` (feedback); `HRMRecruitingTable`, `HRMApplication`, `HcmApplicant`. Rules: [HR contracts](hr-agent/tool-contracts.md#calculation-rules).

### 1.6 HR Assistant objects (in `testapp.rnrproj`)

| Object | Type | Purpose |
|---|---|---|
| `FCC_HrAssistantParameters` | Table | Settings: `Enabled`, `AllowDictation`, `TenantId`, `ClientId`, `AgentUrl`, `EnabledLanguages`; identifiers and settings only |
| `FCC_HrAgentContextResponse`, `FCC_HrAgentContextCompany` | Data contracts | HR conversation defaults (deployed to DEV 2026-12-04) |
| `FCC_HrAssistantAccess`, `FCC_HrAssistantSetup` | Classes; setup also an action menu item | Visibility and administrator dialog |
| `FCC_DefaultDashboard_HrAssistant_Extension` | Class extension | Adds the shared control |
| `FCC_HrAssistantTest` | SysTest class | Not yet run |
| `FCC_HrAssistant*` resources (12) | Script, style, sign-in page, 9 images | HR profile |

The shared control gained the properties `profile` and `roles`.

## 2. Standard D365 sources for the Finance Agent

| Table | Role | Key fields used |
|---|---|---|
| `VendTable` | Vendor master | `AccountNum`, `Party`, `DataAreaId` |
| `DirPartyTable` | Vendor name | `Name` (via `VendTable.Party`) |
| `VendTrans` | Posted vendor transactions | `RecId`, `AccountNum`, `Invoice`, `TransDate`, `DueDate`, `CurrencyCode`, `AmountCur`, `SettleAmountCur`, `TransType`, `DataAreaId` |
| `VendTransOpen` | Open (unsettled) portion of each vendor transaction | `RecId`, `AccountNum`, `RefRecId` → `VendTrans.RecId`, `AmountCur`, `DueDate`, `DataAreaId` |

D365 stores vendor invoices as **negative** amounts, because they are credits to the vendor. Credit notes and payments are positive.

### 2.1 Purchase review sources

Read only, by `FCC_FinApReviewEngine`. Quantities are in the purchase unit; an invoice or receipt line is linked to its order line by `InventTransId`. Deployed to DEV 2026-12-03. The model references the `ProcessAutomation` package for the pending invoice table.

| Table | Role | Fields used |
|---|---|---|
| `PurchTable` | Purchase order header | `PurchId`, `OrderAccount`, `CurrencyCode`, created date and time (there is no order date) |
| `PurchLine` | Order line | `PurchId`, `LineNumber`, `ItemId`, `PurchQty`, `PurchPrice`, `PriceUnit`, `LineAmount`, `CurrencyCode`, `PurchStatus`, `InventTransId`, `IsDeleted` |
| `VendPackingSlipJour`, `VendPackingSlipTrans` | Product receipts | `PackingSlipId`, `OrderAccount`, `DeliveryDate`; `OrigPurchid`, `PurchaseLineLineNumber`, `ItemId`, `Qty`, `Ordered`, `InventTransId` |
| `VendInvoiceInfoTable`, `VendInvoiceInfoLine` | Pending vendor invoices (`Ordering` = Invoice) | `Num`, `InvoiceAccount`, `PurchId`, `CurrencyCode`, `DocumentDate` (created date and time when it is empty), `ParmId`, `TableRefId`; `ReceiveNow`, `PurchPrice`, `PriceUnit`, `LineAmount`, `InventTransId`, `OrigPurchId`, `ItemId`, `PurchaseLineLineNumber`. The header has no amount or due date: the amount is the sum of the lines. `InclTax` on the header: that sum includes sales tax (read by the duplicate and matching review) |
| `VendInvoiceJour`, `VendInvoiceTrans` | Posted vendor invoices | `InvoiceId`, `InvoiceAccount`, `PurchId`, `InvoiceDate`, `DueDate`, `CurrencyCode`, `InvoiceAmount`, `SumTax`; `Qty`, `PurchPrice`, `PriceUnit`, `LineAmount`, `InventTransId`, `OrigPurchId`, `ItemId`, `PurchaseLineLineNumber`. Amount excluding tax = `InvoiceAmount` − `SumTax`; `LedgerVoucher` links the vendor transaction |
| `VendTrans` | Posted vendor transactions, for the same-number duplicate rule | Credits (`AmountCur` below zero) with the same `AccountNum` and `Invoice` that have no vendor invoice journal (standard `VendTrans.vendInvoiceJour()`): `TransDate`, `DocumentDate`, `Voucher`, `AmountCur` (includes tax), `CurrencyCode` |

Request values of these datasets: `fromDate`, `invoiceStatus`, `purchaseOrder`, `duplicateWindowDays`. Row values: purchase order, line, item, receipt, status, quantity, price, line amount, `flags`, and the related invoice (number, status, date, amount, currency, count). `totalOutstandingAmount` stays 0, because these records have no open amount. Contract: `finance-agent/contracts/run-financial-query.schema.json`.

Order lines include purchase journals and return orders (confirmed by the author, 2026-12-03). Posted journal entries are found only by the same-number rule; they are not listed, matched, or examined themselves, and unposted invoice journals are not read. **Author review:** the finance owner should confirm that these tables cover every invoice in scope.

### 2.2 Payment review sources

Read only, by `FCC_FinPaymentReviewEngine`; deployed to DEV 2026-12-04, X++ tests passed; not called over HTTP, not tried with the agent.

| Table | Used for |
|---|---|
| `LedgerJournalTable` | The named journal: type vendor payment, not posted |
| `LedgerJournalTrans` | Vendor lines: account, date, currency, debit and credit; line counts and totals |
| `SpecTrans` | Transactions marked for settlement on a line; the cash discount marked to be taken |
| `VendTransOpen`, `VendTrans` | Due date, cash discount date and possible discount, invoice number; same company only |
| `VendTable` | Vendor name |

### 2.3 Vendor ledger and sales order sources

Read only, by `FCC_FinVendorLedgerEngine` and `FCC_FinSalesEngine`. **Deployed to DEV 2026-12-09.** The build confirmed the `VendTrans` field names. The sales order tables are read with dynamic queries, because a static select or join on `SalesTable` or `SalesLine` needs a reference to the Retail module, which the model does not have.

| Table | Role | Fields used |
|---|---|---|
| `VendTable` | Every vendor of a company (zero balances); the party that links vendors across companies | `AccountNum`, `Party` (the address book party record); name through `VendTable::find` |
| `DirPartyTable` | Name and number of the shared party | `RecId`, `PartyNumber`, `Name` |
| `VendTransOpen`, `VendTrans` | Net balance: every open transaction in the currency. Settled invoices | `AmountCur`, `AccountNum`, `RefRecId`; `CurrencyCode`, `Invoice`, `TransDate`, `DueDate`, `AmountCur`, `Closed`, `SettleAmountCur`, `LastSettleDate` |
| `CompanyInfo` | Companies to compare | `DataArea`, filtered by the user's Finance Agent reader role |
| `SalesTable` | Sales order header | `SalesId`, `CustAccount`, `CurrencyCode`, `SalesType` (only Sales), `SalesStatus`, created date and time (UTC) |
| `SalesLine` | Order amount | `SalesId`, `LineAmount`, `SalesStatus` (not Canceled) |
| `CustInvoiceJour` | Posted customer invoices (deployed to DEV 2026-12-10) | `InvoiceAccount`, `InvoiceId`, `InvoiceDate`, `DueDate`, `SalesId`, `CurrencyCode`, `InvoiceAmount`, `LedgerVoucher` |

Request values: `balanceType`, `settlementStatus`, `notDueOnly`, and for sales `fromDate`. The sign rule: a credit balance (owed to the vendor) is a negative open amount in D365 and is returned as a positive balance. Decision needed from the finance owner: whether a net balance across all open transactions is the definition to use for "balance" (the open invoice operations stay gross).

### 2.4 Finance report sources (deployed to DEV 2026-12-10)

| Report | Standard tables read | Key rule |
|---|---|---|
| Aging, customer balances, pending | `VendTrans`/`CustTrans`, `VendSettlement`/`CustSettlement` | Open on a date = `AmountCur` − settled amounts dated up to it |
| Cash discount | `VendTransCashDisc` (on `VendTransOpen` while open, else on `VendTrans`), `VendSettlement.UtilizedCashDisc` | Tier valid on the date less discount taken, at most its share of the open amount |
| Vendor transactions | `VendTrans`, `VendSettlement` | Balance = open amount; settlements are not amounts |
| Payments and receipts | `VendTrans`/`CustTrans` of type Payment, `BankAccountTrans` (voucher and date), `TransactionReversalTrans` | One row per payment transaction; reversed ones and cancelled receipts (`CustTrans.CancelledPayment`) left out. `VendTrans.Cancel` is not used: it is Yes on ordinary transactions |
| Bank balance and movements | `BankAccountTable`, `BankAccountTrans` (`AmountCur` + `AmountCorrect`), `BankGroup` | Per account and currency; method = `PaymentMode` |
| Reconciliations | `BankAccountStatement`, `BankReconciliationHeader`, `BankStmtISOAccountStatement`, `BankAccountTrans.Reconciled` | Records and unreconciled transactions counted separately |
| Reversals | `TransactionReversalTrans` | `Reversed` = Yes |

### 2.5 General ledger sources (deployed to DEV 2026-12-11)

| Table or view | Used for |
|---|---|
| `GeneralJournalEntry` | Ledger of the company, accounting date, posting layer, fiscal period, voucher, journal number |
| `GeneralJournalAccountEntry` | Amount in accounting currency (debit positive), main account, ledger dimension, posting type, text |
| `MainAccount` | Account number, name, type (`Expense` defines expense) |
| `FiscalCalendarPeriod` | Period type of an entry. Expense and voucher datasets read every period type by default (opening, closing, and adjustment entries included); `excludeYearEndEntries` limits them to operating periods. The fiscal period windows of comparisons are always operating periods |
| `DimensionAttributeLevelValueAllView`, `DimensionAttribute`, `DimensionAttributeValue` | Department value and name |

`USMF` has 172 main accounts of type Expense with the postings. Two intercompany cost accounts are typed Profit and loss (500640, 609400); they have no postings and are **not** counted (checked in DEV with a read-only query, 2026-12-10).

### 2.6 Sales analysis sources

| Table | Used for |
|---|---|
| `CustInvoiceJour` | Sales order invoices and credit notes (`SalesId` filled): date, `OrderAccount` (else `InvoiceAccount`), intercompany company |
| `CustInvoiceTrans` | `LineAmountMST` (revenue), `ItemId`, `Qty`, `SalesUnit`, `DefaultDimension`, `InventTransId` |
| `ProjInvoiceJour` with `ProjInvoiceItem`, `ProjInvoiceEmpl`, `ProjInvoiceCost`, `ProjInvoiceRevenue`, `ProjInvoiceOnAcc` | Project invoices (not proforma); amounts in the invoice currency converted at the invoice date |
| `InventTrans`, `InventTransOrigin` | Cost of the invoiced stock: `-(CostAmountPosted + CostAmountAdjustment)` |
| `DimensionAttribute`, `DimensionAttributeValueSetItem` | The financial dimension named in the request, on each invoice line |
| `DataArea` | Companies to compare, filtered by the role |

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
| D-5 | What is a vendor balance? | `summarizeVendorBalances`: all open invoice lines, due or not yet due. The agent answers vendor balance questions from all posted vendor transactions (`AP.VendorTransactions`, BR-10, Draft) |

**Author review:** the finance owner should confirm that "invoice number present and negative open amount" identifies every invoice in scope (for example prepayment and retention invoices).

## 5. Data sources named by the consultant workbook

**Desired, not built.** The workbook scenarios ([stored](finance-agent/consultant-workbook.md#5-sheet-4-ai-scenarios)) name the data an agent would need. This table sets them against what the Finance Agent reads today. It adds no table, field, or entity, and it names data the way the workbook does; the D365 tables behind each are an **Author review** item for the first scenario built.

| Scenario | Data named in "Agent input" | Read by the agent today |
|---|---|---|
| WB-AP-01 | PDF/image; vendor master; PO; receipt; tax and dimension setup | Vendor master name and account only (`VendTable`, via the party). No document, PO, receipt, tax, or dimension data |
| WB-AP-02 | Invoice lines; PO lines; product receipts; matching tolerances | Invoice lines, PO lines, and receipts, in DEV ([section 2.1](#21-purchase-review-sources)); no tolerances are read |
| WB-AP-03 | New invoice plus posted/pending invoice history | Posted and pending invoice history, in DEV ([section 2.1](#21-purchase-review-sources)) |
| WB-PAY-01 | Open invoices; due dates; discounts; vendor bank data change log; cash forecast | Open invoices and due dates. Cash discount dates and unposted payment journal lines in the [first version](finance-agent/priority-agents.md#9-build-step-d-payment-journal-review-deployed-to-dev) (deployed to DEV). No untransferred proposal, bank data, or forecast; bank data is never read ([P-7](finance-agent/priority-agents.md#5-decisions)) |
| WB-AR-01 | Customer ageing; dispute notes; credit limit; payment history; contact preference | Customer ageing and dispute status (`CustTransOpen`/`CustTrans`, `CustDispute`, deployed to DEV 2026-12-02). No credit limit, payment history, or contact preference |
| WB-AR-02 | Statement line; remittance PDF/email; open customer invoices; payment history | Open customer invoices only |
| WB-BANK-01 | Statement line; bank account; transaction codes; D365 bank transactions; historical matches | None |
| WB-GL-01 | Journal lines; account structures; dimensions; historical posting patterns; attachment metadata | None. Ledger data is not exposed |
| WB-CLOSE-01 | Close calendar; task owner; task status; reconciliation evidence; period status | Task names, areas, dates, and counts from the period close workspace (`getFinancialCloseStatus`); no owners, no evidence |
| WB-BUD-01 | Budget, actuals, commitments, dimensions, prior periods and forecast | None |
| WB-FA-01 | Asset record; asset group; acquisition; depreciation profile; prior periods; policy | None |
| WB-INV-01 | Inventory close results; item/group; costing method; inventory value; GL postings | None |

Every scenario that needs a dataset also needs its own role per company and a classification entry in [section 6](#6-data-classification). Two inputs are not D365 data at all: the remittance and invoice files (read outside D365, [P-3](finance-agent/priority-agents.md#5-decisions)) and a "cash forecast". **Author review:** where the cash forecast comes from.

## 6. Data classification

| Data | Classification | Handling |
|---|---|---|
| Vendor account, name | Business confidential | Return only to authorized users |
| Invoice amounts, due dates | Financial confidential | No logging of values. Use masked data outside production |
| Purchase order, receipt, and vendor invoice quantities, prices, and amounts; review flags | Financial confidential | Own role per company; values are not logged |
| Worker names, numbers, positions, departments, reporting lines | Personal data | Role and company checked; no values logged |
| Own leave, pay, benefits, birth date, contacts, performance, masked bank accounts | Personal and financial data, confidential | Returned only to the person; masked data outside production |
| Gender | Protected characteristic | Aggregates only, withheld when any group is small |
| HR request text | May be highly sensitive | Requester and permitted decider only |
| Vendor bank / payment details | Restricted | **Never** returned by any tool |
