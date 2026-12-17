# Solution Architecture

> Current as of 2026-12-10. The repository contains the X++ project `testapp/testapp.rnrproj` for model **`FCC_KFASCustomization`** (USR layer) and the Finance Agent implementation under `finance-agent/`. The Finance Agent X++ service is deployed in the development environment and used through the direct connector; the Azure API is not deployed. Items still marked **TBD** need confirmation from the deployed Finance & Operations environments, LCS, and source control.

## Repository inventory

| Item | Current state |
|---|---|
| Solution | `testapp.sln` (Visual Studio 17.14) |
| X++ project | `testapp/testapp.rnrproj`: model `FCC_KFASCustomization`, USR layer, .NET Framework 4.6, Dynamics build tasks 17.0 |
| Build settings | Cross-references on; App Checker rules off; DB sync in build off; online deploy off |
| X++ objects in the project | 17 Finance Agent objects (12 classes including one test class, 1 service, 1 service group, 1 privilege, 1 duty, 1 role) and 24 Finance Assistant objects (6 classes including one test class, 1 table, 1 action menu item, 1 menu extension, 15 resources). Also 37 Finance Intelligence, close status, and user context objects (25 classes including six test classes, 1 table, 1 service, 4 privileges, 3 duties, 3 roles; purchase review deployed to DEV 2026-12-03, payment review 2026-12-04). Also 9 finance report objects (6 classes including one test class, 1 privilege, 1 duty, 1 role; deployed to DEV 2026-12-10). Also 97 HR Agent, HR Assistant, and shared agent objects (63 classes including three test classes, 3 tables, 2 services, 1 service group, 4 privileges, 4 duties, 7 roles, 1 action menu item, 12 resources). Source of the whole model is under `metadata/`. The general ledger datasets add 5 objects (2 classes including one test class, 1 privilege, 1 duty, 1 role), deployed to DEV 2026-12-11; 172 of 172 model X++ tests passed |
| Integration artifacts | Direct and API connector definitions in `finance-agent/connector/`, `finance-agent/tool-contracts.json`, `finance-agent/contracts/`, `finance-agent/semantic-model/`, `finance-agent/api/` (.NET 10 Azure Functions app and tests), `hr-agent/connector/`, `hr-agent/assets/app-icons/`, `finance-agent/assets/app-icons/` |
| Not in repository | Deployed Function App, Entra app registrations, custom connector instance, Copilot Studio export |

## Finance Agent architecture (current)

```mermaid
flowchart LR
    U[Finance user] --> T[Copilot Studio / Teams]
    U --> FA[Finance Assistant<br/>in D365]
    T --> AG[Finance Agent]
    FA --> AG
    AG --> C[Custom connector<br/>D365 Direct]
    C --> S[D365 custom service]
    S --> DB[(Open vendor<br/>transactions)]
```

Details: [technical design](technical-design.md). The Azure API path is built and not deployed.

## Further agents

The assistant inside D365 is one shared control with a Finance and an HR profile. Every agent follows the [agent blueprint](standards/agent-blueprint.md): the Finance Agent's flow with its own name, images, colors, instructions, and operations. The [HR Agent](hr-agent/overview.md) is the first to follow it: its backend is deployed to DEV, with no connector or agent yet.

## Solution overview

The target solution is a Microsoft Dynamics 365 Finance & Operations implementation supporting finance, procurement, inventory, sales, production, and human resources processes. The platform should remain the system of record for ERP transactions, with extensions and integrations implemented through supported platform patterns.

## Business objectives

- Standardize and control end-to-end ERP processes.
- Improve financial close, operational visibility, and auditability.
- Reduce manual data entry through automation and integrations.
- Provide governed master data and reliable reporting.
- Deliver extensibility without overlayering or blocking platform updates.

## D365 modules

| Area | Expected capability | Status |
|---|---|---|
| Finance | General ledger, AP, AR, fixed assets, budgeting, cash and bank management, financial reporting | Validate configuration |
| Procurement | Requisitions, purchase orders, vendors, purchasing policies, invoice matching | Validate configuration |
| Inventory | Products, inventory dimensions, costing, reservations, warehouse operations | Validate configuration |
| Sales | Customers, quotations, sales orders, pricing, shipment, invoicing | Validate configuration |
| Production | Bills of material, routes, production orders, master planning | Validate configuration |
| Human resources | Workers, positions, organizations, leave, benefits, payroll dependencies | Validate configuration |

## Environment landscape

```mermaid
flowchart LR
    DEV[DEV / Build and unit test] --> UAT[UAT / Functional and integration test]
    UAT --> PROD[PROD / Controlled operations]
    DEV --> LCS[Lifecycle Services]
    UAT --> LCS
    PROD --> LCS
    LCS --> MON[Monitoring, diagnostics, deployment history]
```

| Environment | Purpose | Data | Change control |
|---|---|---|---|
| DEV | Development, debugging, unit testing | Synthetic or masked | Developer branch and PR |
| UAT | End-to-end, regression, security, and business acceptance | Refreshed and masked | Release candidate |
| PROD | Business operations | Production | Approved deployment and rollback plan |

Known environment facts:

- The Finance Agent work uses a non-production **cloud-hosted environment**. Dynamics 365 ERP MCP is not used there.
- The test legal entity is **`USMF`**. A least-privilege, read-only finance test user is set up and restricted to it (see [testing and release](finance-agent/testing-and-release.md#test-user-readiness)).

Environment URLs are intentionally kept out of the repository and must live in secure configuration. Topology, the full legal-entity list, platform and application versions, and refresh schedules are **TBD**.

## Integration architecture

```mermaid
flowchart LR
    ERP[D365 Finance & Operations]
    DMF[Data Management Framework]
    ODATA[OData / REST]
    DW[Dual-write]
    AIS[Azure Integration Services]
    DV[Dataverse]
    EXT[External systems]
    BI[Reporting / data warehouse]

    ERP --> DMF
    ERP --> ODATA
    ERP <--> DW
    ODATA <--> AIS
    AIS <--> EXT
    DW <--> DV
    DMF --> BI
    AIS --> BI
```

Use Data Entities and OData for supported synchronous or near-real-time business integration. Use DMF packages for bulk and recurring movement. Use Azure Integration Services for orchestration, transformation, retries, dead-letter handling, and external connectivity. Confirm the system of record, ownership, idempotency key, error contract, and monitoring owner for every interface.

## Security architecture

Use role-based security with duties and privileges, segregation of duties, least privilege, legal-entity and organization scoping, and periodic access reviews. Protect secrets in Azure Key Vault or an approved managed secret store. Do not place credentials in X++, configuration files, logs, or source control. Record security changes in the release evidence and test them with representative personas.

The [Finance Assistant](finance-agent/assistant.md) adds one outbound connection from the **user's browser** to Microsoft Entra ID and the Power Platform API.

The wider [Finance Intelligence program](finance-intelligence/architecture.md) has a first payables query layer, deployed to DEV.

## Data entities

Expected entity categories include customers, vendors, products, released products, on-hand inventory, purchase orders, sales orders, journals, workers, and financial dimensions. The model has an earlier custom entity (`FCC_VendRequestEntity`). The Finance Agent uses no data entity: it reads vendor invoice data through the custom service `FCC_FinanceAgentServiceGroup`. The full list of entities in use, staging mappings, and data-area behavior are **TBD** and must come from the Data Management configuration.

## Batch framework

The agents have one job, the on-demand [request log cleanup](services/batch-jobs.md#batch-job-inventory) (deployed to DEV 2026-12-08). The system administration menu also has the read-only [agent request log](services/agent-operations.md#2-what-is-tracked).

Long-running and retryable work should use SysOperation with a data contract, service, controller, batch-capable execution, and explicit parameters. Use batch groups to isolate workloads and configure alerts, recurrence, dependencies, and history retention. Avoid unbounded loops, transaction scopes spanning large datasets, and work that cannot be restarted safely.

## External systems

The repository did not expose a verified external-system inventory. Confirm ERP dependencies such as banks, tax providers, payment gateways, payroll, warehouse systems, e-commerce, CRM/Dataverse, identity, reporting, and regulatory services. Maintain an interface catalog with owner, protocol, frequency, data classification, SLA, retry policy, and reconciliation method.

## Extension model

Use extension models, table and form extensions, delegates, event handlers, Chain of Command, extensible enums, data entity extensions, and feature flags. Never overlayer standard objects. Keep business logic in appropriate domain classes rather than forms, preserve upgrade compatibility, and document dependencies on protected or internal APIs.

## Customizations versus standard features

| Decision | Preferred approach |
|---|---|
| Configuration gap | Configure standard capability first |
| Small behavior change | Extension, event handler, or Chain of Command |
| New business process | New service, data contract, and UI only where justified |
| Integration | Standard Data Entity, OData, DMF, or approved connector |
| Reporting | Standard inquiry, analytical workspace, entity export, or governed BI |

Customization inventory:

| Customization | Justification | Alternatives considered | Test coverage | Retire when |
|---|---|---|---|---|
| Finance Agent read-only service (`FCC_FinanceAgent*`) | The agent needs bounded, company-authorized reads of open vendor invoices | The standard open-transaction entities checked (`VendPaymentBIVendTransOpen`, `VendPaymentBIInvoicesDue`) are not public | Compiles. `FCC_FinanceAgentSecurityTest`: 29 tests passed in DEV | A standard public service or entity covers the need |
| Finance Assistant (`FCC_FinanceAssistant*`, `DefaultDashboard` extension) | Users reach the agent inside D365 | The standard Copilot sidecar is bound to Microsoft's own agent and is not supported in this type of development environment | 5 X++ tests passed in DEV; 96 browser checks passed (2026-11-30). Live test in progress | D365 offers a supported way to show a custom agent in the client |
| Finance Intelligence query (`FCC_Fin*`) | One catalogued query for payables, receivables (both deployed to DEV), and purchase invoice review (deployed to DEV 2026-12-03), and payment journal review (deployed to DEV 2026-12-04), and, deployed to DEV (2026-12-09), vendor balances, vendors in several companies, settled invoices, and sales orders (and posted customer invoices, deployed 2026-12-10, `FCC_FinCustomerInvoiceEngine`), instead of a new operation per question | Free-form queries (unsafe); one operation per question | Query X++ tests passed in DEV (52 with the security tests on 2026-12-02). 70 query, purchase review, and security tests passed on 2026-12-03. Not yet called over HTTP | The program is stopped or the platform offers the capability |
| D365 page link (`FCC_FinD365Link`) | Link from an answer to the open invoice list pages | A query result has no way to the D365 detail | Deployed to DEV 2026-12-10; `FCC_FinD365LinkTest` 2 tests passed. Link not yet opened or tried with the agent | The agent platform links to D365 itself |
| Finance report datasets (`FCC_Fin*ReportEngine`, `FCC_FinBankReader`) | Vendor and customer aging, histories, payments by bank, bank balances and reconciliations for the agent | Standard reports and inquiries are not reachable by the agent; standard entities give broader access | 14 X++ tests passed in DEV 2026-12-10; not tried with the agent | The platform offers the capability |
| Report files from any dataset (`FCC_FinReportFile`, `FCC_FinReportTable`, `FCC_FinPdfLayout`, `FCC_FinPdfWriter`, FIN-38) | PDF, XLSX, CSV, DOCX with the company logo, built in D365 and saved by a flow; the model reads no rows. No file when the result is empty, incomplete, or fails (`REPORT_EMPTY`, `REPORT_INCOMPLETE`, `REPORT_FAILED`); PDF and Word print every column and cell | Deployed to DEV 2026-12-14; completeness guards and full-column PDF and Word written 2026-12-15, **not yet compiled or deployed** |
| Currency conversion of query results (`FCC_FinCurrencyConverter`, BR-34) | Amounts in the currency the user asks for, with a notice when no exchange rate is set up | Deployed to DEV 2026-12-14 |
| Exchange rates for every agent (`FCC_AgentExchangeRate`, `getExchangeRates`, FIN-66) | Rates and conversions from the currency module, with cross rates through USD, EUR or the accounting currency | Deployed to DEV 2026-12-16 |
| General ledger datasets (`FCC_FinLedgerReportEngine`, `FCC_FinLedgerReader`) | Expense comparisons and voucher lines for the agent, with their own role | Trial balance and Financial reporting are not reachable by the agent; standard ledger entities give broader access | Deployed to DEV 2026-12-11; 9 X++ tests passed; not tried with the agent | The platform offers a role-limited ledger query to the agent |
| Fixed asset datasets (`FCC_FinAssetReportEngine`, `FCC_FinAssetReader`) | Acquisitions of a period for one depreciation book, for the agent, with their own role | Standard fixed asset reports and inquiries are not reachable by the agent; standard entities give broader access | Deployed to DEV 2026-12-12; X++ tests passed | The platform offers a role-limited fixed asset query to the agent |
| Sales analysis (`FCC_FinSalesAnalysisEngine`, `FCC_FinSalesAnalysisReader`) | Revenue, items, margin, dimensions and company comparison answered in chat | Standard sales reports and Power BI are not reachable by the agent |
| HR Agent services and HR Assistant (`FCC_Hr*`, `FCC_Agent*`) | Role-checked HR reads, files, drafts, a request queue with a log, and access inside D365 | Standard HR entities or OData (broader access); standard workflow (not reachable from the agent without further design) | Compiles. 27 tests written, not run; assistant checked in a browser with simulated services | A standard public service covers the need |
| Earlier model objects (vendor request workflow, RFQ and lookup services) | Not recorded (**Author review**) | Not recorded | Not recorded | Not recorded |

## Risks and technical debt

- Unverified environment, integration, and customization inventory.
- Potential dependency on unsupported direct SQL or overlayering.
- Incomplete automated regression and performance coverage.
- Master-data ownership and reconciliation gaps.
- Batch contention and insufficient operational monitoring.
- Excessive custom fields or bespoke workflows increasing upgrade cost.

Prioritize discovery, code and metadata inventory, security review, interface reconciliation, and performance baselines.

## Future roadmap

1. Baseline models, packages, versions, environments, and configuration.
2. Produce an authoritative integration and data-entity catalog.
3. Rationalize customizations against standard functionality.
4. Establish automated build, test, quality gates, and deployment evidence.
5. Improve observability, reconciliation, and batch performance.
6. Plan platform updates and retire unsupported custom code.
