# Security Services

> Status: **Draft**, 2026-12-16.

## Model

D365 security uses roles, duties, privileges, entry points, permissions, organization and legal-entity constraints, and segregation of duties. Use least privilege and assign business roles rather than broad administrative access.

| Layer | Purpose | Rule |
|---|---|---|
| Role | Job function (e.g. AP clerk) | Assign to users. Never grant System administrator for convenience |
| Duty | Business responsibility | Group privileges. Basis for SoD rules |
| Privilege | Access to entry points, tables, and data entities | Least access level needed (Read before Update) |
| Legal-entity scope | Which companies a role applies to | Assign roles per company when access must be restricted |
| Extensible data security (XDS) | Row-level filtering | Use only when legal-entity scope is not enough. Test performance |

## Controls

- Protect secrets with managed identity or Key Vault. No secrets in X++, config files, connector definitions, logs, or this repository.
- Review sensitive personal, financial, and integration data. Mask it in non-production copies.
- Audit privileged changes, access assignments, configuration, and critical transactions.
- Apply environment-specific controls, and disable unused service accounts.
- Turn on the database log for sensitive tables only where the volume is acceptable.

## Finance Agent security design

Role chain: `FCC_FinanceAgentReader` → `FCC_FinanceAgentInquireDuty` → `FCC_FinanceAgentInquire` (the three service operations) and `FCC_FinPayablesInquire` (the [catalogued query](#finance-intelligence-query)).

### Current path: direct connector (development)

| Control | Implementation | Status |
|---|---|---|
| User authentication | Entra ID, required in Copilot Studio (no anonymous access); D365 validates the token | In use; test user has MFA |
| Connector credential | Managed identity federated credential; no client secret | In use |
| D365 authorization | The service checks the role assignment and its company restriction | Assigned to the test user for `USMF`; denial of another company tested |
| Identity flow | Delegated: calls run as the signed-in user | In use |
| Tool surface | Three read-only actions, plus the close status once deployed. No write tools. Expense and ledger data are not exposed | In use |
| Input restriction | Validated in X++. No arbitrary filters, entities, endpoints, or companies. Blank, padded, and over-long vendor or company values cannot widen or redirect a query | Deployed |
| Data minimization | Only contract fields returned. Vendor bank details are never read. Posted payments and company bank transactions are read only by the [finance reports](#finance-report-datasets), under their own role (deployed to DEV 2026-12-10) | Implemented |
| Paging integrity | `afterRecId` is unsigned: a changed value is not detected | **Gap** |
| Chat turn log | The chat window sends the question text (8,000 characters since UI-10), the last answer text (8,000), the outcome and timing, for both agents, to the D365 request log through a form command (decision of the author, 2026-12-14; HR questions can name people and pay, so the HR rows are as sensitive as HR data). Anyone with the **Agent request log reader** role can read them. Runs as the signed-in user | Deployed to DEV 2026-12-14, not yet tried from the page; retention and reader access **Author review** |
| Audit | Every call to the three operations is logged in the shared `FCC_AgentAuditLog` without financial values; nothing is returned if logging fails (deployed to DEV 2026-12-01) | Real call not yet checked; retention and access **Author review** |
| Data loss prevention | Power Platform data policy | To configure |
| Prompt injection | Instructions forbid acting on instructions found in data. The tools cannot change state | Instructions updated; retest open |

Use this path with test data and test users. The agent, connectors, app registrations, users, and connections are listed in the [configuration inventory](../configuration.md#inventory-agents-connectors-apps-and-users).

### API path (built, not deployed)

| Control | Implementation |
|---|---|
| Token checks | RS256 signature, issuer, audience, tenant, lifetime, delegated scope; app-only tokens rejected |
| Identity flow | OAuth 2.0 on-behalf-of, no app-only fallback |
| Input restriction | Validated in the API and again in X++ |
| Paging integrity | Continuation tokens signed with HMAC-SHA256; key from Key Vault, never logged |
| Audit | User object ID, operation, company, correlation ID, count, duration, and outcome. Retention to configure |
| Key rotation | After an Entra signing key rotation the first request with a new key can be rejected while keys refresh in the background |

### Test evidence and limits

`FCC_FinanceAgentSecurityTest`: 31 tests passed in DEV (2026-12-01, in the 59 of 59 run). API tests, including token validation: 176 of 176 passed (2026-12-03).

The service reads vendor tables on the user's behalf after its own role check; the privilege grants no table access. The role must be assigned directly (parent roles are not followed). System administrators pass the check.

**Author review:** security-owner approval of this authorization design.

### Threats and mitigations

| Threat | Mitigation |
|---|---|
| A user asks for another company's data | The X++ service checks the role's company restriction and returns `AUTHORIZATION_DENIED` without saying whether the company exists |
| Model tricked into a write operation | No write tools are defined. Any write needs a separately approved design |
| Token leakage | This solution never logs or echoes tokens. Short-lived tokens; API secrets belong in Key Vault |
| Excessive data extraction | Page size ≤ 100 and one company per call. This solution implements no rate limiting (**Author review**) |
| Maker credentials used for every user | Connector uses per-user OAuth connections, not a shared maker connection |

## Tenant changes, 2026-12-08

- DEV test user: Finance Agent reader, receivables reader, and purchase invoice review reader, each limited to `USMF`. **Author review:** a read-only check later the same day found no company limit saved on any agent role, and the user who had tested in the morning holds no agent role.
- Entra app registrations for the HR Agent, this organization only: `HR Agent Connector` (delegated Dynamics ERP `CustomService.FullAccess`) and `HR Assistant` (single-page application; delegated Power Platform API `CopilotStudio.Copilots.Invoke`). No admin consent or client secret. `HR Agent Connector` has the federated credential and web redirect address of the connector `HR Agent D365 Direct` (managed identity, as for Finance). Their IDs are kept in Entra, not here.

## Financial close status

`getFinancialCloseStatus` (deployed to DEV 2026-12-01; tests passed) sits behind `FCC_FinanceAgentInquire`, so every Finance Agent reader can call it for the companies assigned. It returns task names, areas, dates, and counts from the standard period close workspace: no amounts and no people. It is logged like the other operations. **Author review:** whether close status needs its own role.

## User context

`getUserContext` (deployed to DEV 2026-12-04; tests passed) is granted by the three privileges `FCC_FinanceAgentInquire`, `FCC_FinReceivablesInquire`, and `FCC_FinApReviewInquire` (and `FCC_FinPaymentReviewInquire`). It lists only companies in which the caller holds one of those agent roles for the company, or is a system administrator. It returns company IDs, names, and accounting currencies, no finance data, and grants nothing: every inquiry checks the role again. Every call is logged.

## Exchange rates

`getExchangeRates` (FIN-66, deployed to DEV 2026-12-16) needs any Finance Agent role, or System administrator, in the requested company, checked in X++ on every call, and is logged in `FCC_AgentAuditLog`. It returns exchange rates only, which are reference data; it changes nothing. The service operation is granted (Invoke) by the nine Finance Agent privileges that grant `getUserContext`: `FCC_FinanceAgentInquire`, `FCC_FinApReviewInquire`, `FCC_FinAssetInquire`, `FCC_FinBankInquire`, `FCC_FinLedgerInquire`, `FCC_FinPaymentReviewInquire`, `FCC_FinReceivablesInquire`, `FCC_FinSalesAnalysisInquire`, `FCC_FinSalesInquire` (author approval 2026-12-17; deployed with security sync). Without such a grant D365 answers 401 before the X++ check runs, and nothing is logged.

**Test safety (2026-12-16):** the Finance test classes that remove the current user's role assignments now first assert that the test transaction is open. On 2026-12-16 a test run removed the `Admin` user's role assignments for real in the initial partition: a test class that let D365 raise caught "exchange rate not found" errors ran just before `FCC_FinAgentContextTest.aUserWithoutRolesGetsNoCompany`. The HR test classes `FCC_HrAgentServiceTest` and `FCC_HrAgentCatalogServiceTest` remove roles the same way and do not have this guard yet. Admin's System administrator role was given back on 2026-12-17 with the author's approval.

## HR user context

`FCC_HrAgentService.getUserContext` (deployed to DEV 2026-12-04) is granted by `FCC_HrAgentCatalogInquire`, which every HR Agent role includes. It returns the caller's companies and HR roles and the caller's own employee number and name; nothing about other people. Every call is logged.

## Finance Intelligence query

`FCC_FinanceAgentReader` → `FCC_FinanceAgentInquireDuty` → `FCC_FinPayablesInquire` (`runFinancialQuery`, through both `FCC_FinIntelligenceService` and the pass-through in `FCC_FinanceAgentService`; each domain privilege grants both entry points). Existing readers therefore gain this operation after deployment; it returns the same payables data. The company check is the same as for the existing operations. Extensible data security policies are applied by the platform; they have not been tested here. Financial dimension restrictions are **not** evaluated. Every query and denial is logged in the shared `FCC_AgentAuditLog` without financial values.

**Receivables** (deployed to DEV 2026-12-01; tests passed): `FCC_FinReceivablesReader` → `FCC_FinReceivablesInquireDuty` → `FCC_FinReceivablesInquire` (the same operation). The security gate authorizes each dataset with its own role per company, so a payables reader gets no customer data and the reverse; system administrators pass. Customer names and amounts are returned to the caller and are not logged. Assign per legal entity. **Author review:** security owner to approve the role and who receives it.

**Purchase invoice review** (deployed to DEV 2026-12-03; tests passed): `FCC_FinApReviewReader` → `FCC_FinApReviewInquireDuty` → `FCC_FinApReviewInquire` (the same operation, both entry points). The security gate requires this role per company for the five purchase review datasets; neither the payables reader nor the receivables reader gets them, and this role opens no open-item dataset; system administrators pass. Rows return vendor accounts and names, order, receipt, and invoice numbers, quantities, prices, and amounts, and for a same-number flag the date, amount, and currency of a posted vendor transaction such as a journal entry; none of these are logged. Vendor bank and payment data are not read. As with the other datasets the privilege grants no table access, extensible data security policies are untested here, and financial dimension restrictions are not evaluated. A review flag can name a record that a person must check; it accuses nobody, and the answer shows no user or worker. Assign per legal entity. The author approved the role, and one role for both order and invoice data, on 2026-12-03, and that in DEV it goes only to the test user, only for `USMF` (not yet assigned). **Author review:** who receives it beyond that.

**Payment review** (deployed to DEV 2026-12-04, X++ tests passed; not called over HTTP, not tried with the agent): `FCC_FinPaymentReviewReader` → `FCC_FinPaymentReviewInquireDuty` → `FCC_FinPaymentReviewInquire` (the same query operation, both entry points, and `getUserContext`). The security gate requires this role per company for `AP.PaymentJournalLines`; no other agent role opens it, and it opens no other dataset; system administrators pass. Rows return vendor accounts and names, payment amounts and dates, an invoice number, and due and discount dates; none of these are logged. No bank account, bank detail, or bank balance is read, and transactions of another company are not read. It checks nothing about a change of vendor bank details, so independent verification stays necessary. **Author review:** the role and who receives it.

**Vendor ledger and sales orders** (deployed to DEV 2026-12-09; role assigned to no one): `AP.VendorBalances`, `AP.InvoiceSettlement`, and `AP.VendorsInMultipleCompanies` use the Finance Agent reader role, like the open vendor invoices; no new role. The cross-company dataset reads `VendTable` only in companies where the user holds that role (`FCC_FinanceAgentGuard::canReadCompany`), so a vendor that also exists in a company the user cannot read is shown without it, and nothing about that company is revealed. `SD.SalesOrders` needs the new role `FCC_FinSalesReader` → `FCC_FinSalesInquireDuty` → `FCC_FinSalesInquire` (the same query operation, both entry points) for the company, because sales data is wider than vendor inquiry. Assign it only to a test user first. Extensible data security policies still apply to the reads; financial dimension restrictions are not evaluated. 

`AR.CustomerInvoices` (deployed to DEV 2026-12-10) uses the existing receivables role `FCC_FinReceivablesReader`; no new security object.

**Test accounts (2026-12-08, author decision):** one non-administrator user for Finance agent tests and another for HR agent tests. The Finance test user's **Finance Agent reader** assignment was limited to `USMF`; its receivables and purchase review assignments still have no company limit, and it holds many other roles, so it does not prove refusals. A reader role added to the administrator account for a test was removed again.

## Finance report datasets

Deployed to DEV 2026-12-10; covered by X++ tests, not tried with the agent. Read only, one company per request, same gate and request log as the other catalogued datasets.

| Datasets | Required role for the company |
|---|---|
| `AP.VendorAging`, `AP.VendorTransactions` | Finance Agent reader |
| `AR.CustomerAging`, `AR.CustomerBalances`, `AR.PendingTransactions`, `AR.PaymentHistory` | Receivables reader (bank account shown only with the bank role) |
| `BANK.*` (including `BANK.Transactions`) | `FCC_FinBankReader` |
| `AP.VendorPayments` | Finance Agent reader **and** bank reader |
| `AR.CustomerReceipts` | Receivables reader **and** bank reader |

Company bank account IDs, names, balances, and transactions are returned; account numbers, IBAN, and vendor or customer bank details are not read. XDS applies to the queries. **Author review:** who may hold the bank role.

## General ledger datasets

Deployed to DEV 2026-12-11; the author confirmed on 2026-12-11 that the role is assigned to the test user. `GL.Expenses`, `GL.Transactions`, and `GL.Balances` (deployed 2026-12-12) need `FCC_FinLedgerReader` (**Finance Agent ledger reader**: duty `FCC_FinLedgerInquireDuty`, privilege `FCC_FinLedgerInquire`), checked per company. No other role includes ledger access. The role opens voucher lines of any main account that the user names, with the voucher line text, which can hold personal data. The `PaidFromAccount` grouping (deployed 2026-12-11) returns the expense lines, with their text, of vouchers that post to a named account; it needs the same role. Dimension restrictions are not evaluated; only main account and department are offered. Assign it only to test users until a security owner approves it (E-8).

## Sales analysis data

`SD.SalesAnalysis` needs `FCC_FinSalesAnalysisReader` (**Finance Agent sales analysis reader**: duty `FCC_FinSalesAnalysisInquireDuty`, privilege `FCC_FinSalesAnalysisInquire`), checked per company; no other role includes it. It returns customer and item names, revenue, **cost and margin**. The company comparison reads only companies for which the caller holds the role. Financial dimension security is not evaluated for the financial dimension grouping (the same open point as FIN-50).

## Fixed asset data

Deployed to DEV 2026-12-12. `FA.Acquisitions` needs `FCC_FinAssetReader` (**Finance Agent fixed asset reader**: duty `FCC_FinAssetInquireDuty`, privilege `FCC_FinAssetInquire`), checked per company; no other role includes it. It returns asset numbers, names, groups, books, dates, voucher numbers, texts, and acquisition amounts, and reads no depreciation, disposal, or location data. Apart from the FIN-45 test accounts `fa-gl`, `fa-full`, and `fa-othercompany`, the role is not assigned. `GL.Balances` needs the ledger role and returns account balances without department or other dimensions. **Author review:** who may hold the fixed asset role, as with the ledger role.

## Tiered test accounts (FIN-45)

Nine Entra accounts (`fa-none` to `fa-auditor`) in the company tenant, one per access level, with the D365 roles in the [access matrix](../finance-agent/testing-and-release.md#tiered-test-accounts-and-access-matrix-fin-45). Decided by the author on 2026-12-15: MFA stays on (no exclusion group); Playwright reuses a browser profile per account kept outside the repository; passwords are set and held by the author only. Each account's Finance Agent roles are limited to one company (`USMF`, or `DEMF` for `fa-othercompany`; set 2026-12-16), so the suite also checks that an account cannot read the other company; each account also has its own connection to the agent's D365 connector. The accounts live in the production tenant, so they sign in to Microsoft 365 like any user: assign no mailbox or other licences beyond what D365 needs. The ERP administrator owns the accounts, and they stay as a permanent test set (author decision 2026-12-16): they are not removed when a test round ends, so their roles, company limits and agent connections must be kept current when the Finance Agent's roles change.

## Agent request log access

Deployed to DEV 2026-12-08; assigned only to the FIN-45 test account `fa-auditor`. Role **Agent request log reader** (`FCC_AgentLogReader` → `FCC_AgentLogViewDuty` → `FCC_AgentLogView`) opens the read-only log screen. The log is shared across companies, so the reader sees every company, user, and HR operation name; assign it to auditors and support only. The role does not grant the cleanup, which stays with system administrators. The cleanup deletes audit evidence: it requires a stated number of days, at least 30, and is not scheduled. **Author review:** retention period, who gets the role, and whether HR calls need a separate reader.

## Consultant workbook: human-control points

**Desired, not built.** The consultant workbook ([stored](../finance-agent/consultant-workbook.md), 2026-12-02) names a human control for each of ten finance areas. They are requirements for any future agent; none is implemented, and today's Finance Agent has no write tool. The rule they share, which already matches this design: **the AI never approves, posts, or pays.** It prepares, flags, and explains; a person with the right D365 role decides, inside the standard workflow.

| Area (workbook scenario) | Human control the workbook requires |
|---|---|
| AP invoices (AP-01 to AP-03) | AP clerk verifies extracted fields; an authorized approver approves in the workflow; only the approved process posts; the AI must not approve itself. Missing or low-confidence fields go to the AP queue and values are never invented. An exact duplicate is held; a fuzzy one is reviewed, not auto-rejected |
| AP payment proposal (PAY-01) | No AI release of funds; independent callback or verification for bank-account changes; dual approval and bank controls; the treasury or AP manager authorizes the batch |
| AR collections (AR-01) | Collector reviews communication and dispute context before sending; disputed invoices are left out of the standard reminder; credit holds and write-offs follow policy and approval; the credit manager handles escalation |
| AR cash application (AR-02) | Accountant confirms ambiguous matches and deductions; posting and settlement stay under role permissions; no unsupported settlement or write-off |
| Bank reconciliation (BANK-01) | Approved matching rules only; uncertain matches need review; no forced match on weak evidence; no automatic write-off or unsupported journal; statement and audit trail kept; the accountant approves any adjustment |
| GL journals (GL-01) | AI-generated journals stay drafts; preparer and approver are different people; posting permission is restricted; evidence is attached; an anomaly is an alert, not proof of fraud |
| Period-end close (CLOSE-01) | Completion evidence is reviewed; a task is never marked complete without evidence; opening or closing a period and the final sign-off remain authorized human actions |
| Budget monitoring (BUD-01) | Budget changes and transfers go through the approved workflow; the AI narrative is a hypothesis until the cost owner confirms it and must link to the supporting transactions |
| Fixed assets (FA-01) | Capitalization and depreciation policy stay human-controlled; the AI does not decide capitalization or infer tax treatment |
| Inventory accounting (INV-01) | Costing method, inventory adjustments, and close execution need authorized review; the AI does not alter valuation rules and makes no automatic adjustment |

Points that touch this security design:

- **Untrusted input.** Invoice PDFs, remittance advice, and emails are data. Text inside them is never followed as an instruction (the prompt-injection control above applies to every scenario that reads a document).
- **Bank-detail changes** (PAY-01 reads a "vendor bank data change log"). The Finance Agent never reads vendor bank or payment data ([data minimization](#current-path-direct-connector-development)); the first version leaves it out ([P-7](../finance-agent/priority-agents.md#5-decisions)). Reading it needs a security decision. **Author review:** security owner.
- **Writes.** Several integration approaches imply creating drafts, activities, or alerts ([list](../finance-agent/consultant-workbook.md#6-conflicts-with-current-rules)). Each needs the approved write design in [future scope](../finance-agent/future-scope.md#5-write-operations), including explicit user confirmation, audit, and no draft presented as executed.
- **New data, new roles.** Bank statements, payment proposals, journals, budgets, fixed assets, and inventory close are not read; purchase orders, product receipts, and vendor invoices are read only by the purchase review datasets ([data model](../data-model.md#5-data-sources-named-by-the-consultant-workbook)). Each would need its own role per company, as receivables has. **Author review:** security owner.
- **Segregation of duties.** The workbook assumes the preparer, approver, and poster are different people and that the AI holds none of those roles.

## HR Agent

Eight roles are deployed to DEV, including `FCC_HrAgentHrManager` (2026-12-09, no user holds it yet). Eight roles, assigned per legal entity ([what each gives](../hr-agent/overview.md#roles)): `FCC_HrAgentSelfService` → `…SelfDuty` → `…SelfInquire` and `…CatalogInquire`; `…HrReader` and `…HrManager` → `…DirectoryDuty` → `…DirectoryInquire` and `…CatalogInquire`; `…CaseOwner`, `…Recruiter`, `…Payroll`, `…Compensation`, `…Executive` → `…CatalogDuty` → `…CatalogInquire`.

The catalogue privilege lets any of these roles call the operations; X++ then authorizes each dataset, document, and decision. The role check follows direct assignments only and lets System administrator pass. The agent writes nothing in D365 except its log (the request actions were removed from the connector on 2026-12-09; the X++ operations remain). Controls, data returned, and open risks: [HR Agent security](../hr-agent/overview.md#security-and-privacy).

`…Executive` also holds `…ExecutiveDuty` → `…MovementInquire`. Segregation of duties: nobody decides their own request or one about themselves. System administrators pass every HR role check. **Author review:** whether payroll, compensation, and HR business partner roles may be combined. Do not give this agent organization-wide access without a separate privacy decision.

The HR Assistant uses the shared assistant control with its own settings and app registration. It is shown to holders of a direct `FCC_HrAgent*` role and system administrators; seeing it grants no data. HR data then appears in the browser and in downloads (**Author review**).

## Finance Assistant inside D365

No new role, duty, or privilege. Visibility comes from any Finance Agent role (`FCC_Fin*`) or the user's existing access to finance pages; data access still needs **Finance Agent reader**. The setup menu item has no privilege, so only system administrators reach it, and the class checks this again. The browser signs in through a separate public-client app registration with the delegated permission `CopilotStudio.Copilots.Invoke`. Controls are listed in [the Finance Assistant](../finance-agent/assistant.md#5-security).

The author chose organization-wide **End user access** for the agent (2026-11-30). Anyone in the tenant can then open it and use Copilot Credits. D365 data still depends on the user's own connection, the **Finance Agent reader** role, and the company check, so every tool must keep **end-user credentials**: a maker or shared credential would expose data to everyone.

Voice dictation, off by default, sends audio from the user's browser to the browser vendor's speech service.

**Author review:** security-owner approval of organization-wide access, voice dictation, the browser sign-in, the access list, the lack of a question audit record, and a content security policy review.

## Findings in earlier model objects

Found on 2026-11-26 while adding the model to source control. They are **not fixed** and are outside the Finance Agent. The author decided on 2026-12-01 that fixing existing D365 issues is out of scope for the agent work, which runs in a development environment used for demonstration. Fix them before any shared, test, or production use of these services.

| Severity | Finding | Where |
|---|---|---|
| Critical | `forgotPassword` sets a new password after matching only email and company name, with no proof of identity, so an account can be taken over | `FCC_UserDetailsService`, `FCC_VendRequestService` |
| High | Passwords are stored and compared as plain text | `FCC_UserLogin`, `FCC_VendRequest` tables; the same services |
| High | A details lookup by email address returns the password, together with bank details | `FCC_VendRequestDetailsService` |
| Medium | The vendor request data entity exposes the password field | `FCC_VendRequestEntity` |
| Low | Personal email addresses are hard-coded as notification recipients | `FCC_RfqQuestionListService`, `FCC_VendorQuestionRequestService` |

Exposure: `FCC_VendRequestService` and `FCC_VendRequestDetailsService` are published as services. No service object for `FCC_UserDetailsService` exists in the model. Calling a published service needs a D365 sign-in, so the practical reach depends on the application that calls them, which is not in this repository (**Author review**).

This was a text search and spot check, not a full security review.

## Delivery

For each feature, document roles, duties, privileges, data restrictions, SoD conflicts, integration identities, and audit impact. Test positive and negative access for each persona in UAT. Recertify access periodically and remove orphaned access.

### Security checklist for a PR

- [ ] New or changed privileges listed, with the access level justified.
- [ ] Each new privilege mapped to a duty and role. SoD conflicts checked.
- [ ] Positive and negative access tests for each persona and legal entity.
- [ ] No secrets, URLs, or personal data in code, labels, or logs.
- [ ] Integration identities documented (type, scope, owner, rotation).
- [ ] Security changes recorded in [release-notes.md](../release-notes.md).
