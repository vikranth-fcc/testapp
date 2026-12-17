# Deployment Guide

> Status: **Draft**, 2026-12-16 (AOSService app pool restart after a build). This turns the process in the [engineering rules](standards/engineering.md#deployment-process) into executable steps for the X++ model, the Finance Agent, the Finance Assistant, and the catalogued query. Only development has been deployed. Steps marked **Author review** depend on pipeline or environment details that are not yet recorded.

## 1. Promotion path

```mermaid
flowchart LR
    DEV[DEV<br/>build + unit test] -->|release candidate| UAT[UAT<br/>functional, security,<br/>regression, performance]
    UAT -->|business + change approval| PROD[PROD<br/>approved window]
    PROD -->|failure trigger| RB[Rollback]
```

## 2. Prerequisites (every release)

- [ ] Change linked to an approved requirement or defect.
- [ ] PR merged with test evidence, security impact, and a rollback plan (see [pull request standards](standards/engineering.md#pull-request-standards)).
- [ ] Entry added to [release-notes.md](release-notes.md).
- [ ] Deployment window and change approval confirmed for UAT/PROD.
- [ ] Backup / restore point identified for the target environment.

## 3. X++ model (`FCC_KFASCustomization`)

### 3.1 Build in DEV

1. Open `testapp.sln` in Visual Studio 2022 on the development VM or UDE.
2. **Dynamics 365 → Model Management → Update model parameters**: confirm the model is `FCC_KFASCustomization`.
3. Set `RunAppCheckerRules=True` for release builds.
4. **Build → Rebuild Solution** (Debug | Any CPU). The build must finish with no errors and no new best-practice warnings.
5. If tables, entities, enums, or security objects changed (the aging operation adds a privilege entry point): **Dynamics 365 → Synchronize database**. Build does not sync it (`DBSyncInBuild=False`).
6. Run the SysTest unit tests for the model: `FCC_FinanceAgentSecurityTest`, `FCC_FinanceAssistantTest`, and `FCC_FinQueryEngineTest` (Test Explorer in Visual Studio). It needs a synchronized database and rolls back its data. When only Finance Agent security objects changed, `SyncEngine.exe -syncmode=partialsecurity` with the privilege, duty, and role names is enough (used in DEV on 2026-11-29). Run it in a development environment only. From a command line, use `vstest.console.exe` with the Dynamics 365 extension folder as `/TestAdapterPath` and the model assembly as the test source.

Before building, run `scripts/sync-model.ps1 Check` and resolve differences (`Import` to apply Git changes; `Export` to capture local ones). The package contains the whole model, including earlier objects that are not in this project; review their [security findings](services/security.md#findings-in-earlier-model-objects) before deploying.

### 3.2 Create the deployable package

- **Pipeline (preferred):** the Azure DevOps build pipeline produces the deployable package. **Author review:** pipeline name and location.
- **Manual (DEV only):** **Dynamics 365 → Deploy → Create Deployment Package**, select `FCC_KFASCustomization`.

### 3.3 Deploy to UAT and PROD

1. Upload the package to the LCS Asset Library (or the Power Platform admin center for unified environments).
2. Apply it to UAT through **Maintain → Apply updates**, then run the UAT test cycle.
3. After business sign-off and change approval, apply the same package to PROD in the approved window.
4. Post-deployment: run smoke tests, check batch job health, and check integration endpoints.

### 3.4 Rollback

Reapply the previous deployable package. If schema changed, restore the database from the pre-deployment point. Data written after deployment must then be reconciled.

## 4. Finance Agent

Deploy the X++ model first. Then follow **one** path.

### 4.1 Current path: direct connector

1. Assign **Finance Agent reader** to each test user for the test company.
2. Follow the [direct setup](finance-agent/direct-setup.md): app registration, connector, and agent.
3. Paste the instructions, publish, and run the [tests](finance-agent/testing-and-release.md#test-the-agent).

### 4.2 Production option: API (not deployed)

Create a random 32-byte key, store it in Key Vault, and reference it as `Paging__SigningKey`.

1. Run `dotnet test tests/FinanceAgent.Tests`, then `dotnet publish src/FinanceAgent.Functions -c Release -o publish` in `finance-agent/api`.
2. Provision the resources in [the environment requirements](finance-agent/environment-requirements.md) and apply the settings in [configuration.md](configuration.md#3-azure--api-not-deployed).
3. Deploy the publish output. **Author review:** CI/CD pipeline.
4. Call each operation with the test user's token for `USMF`. There is no health endpoint.
5. Confirm that a call for an unauthorized company returns `AUTHORIZATION_DENIED`.
6. Follow the [API setup](finance-agent/api-setup.md) for the connector and agent.

### 4.3 Updating a connector or agent

1. Update the existing connector from the new definition, and check that the **Security** settings and federated credential are unchanged.
2. Confirm that only the three read-only actions exist.
3. Add any new action to the agent and paste the current [instructions](finance-agent/instructions.md).
4. Outside development, import the managed solution that contains the agent. Never edit the agent directly in UAT or PROD. Publish to the pilot security group only.

### 4.4 Validation checklist

- [ ] Valid, clarification, authorization, write-refusal, and failure tests pass ([testing guide](finance-agent/testing-and-release.md#test-the-agent)).
- [ ] Totals reconcile to the D365 vendor-transactions inquiry.
- [ ] API path only: audit records include the correlation ID, and monitoring alerts fire in a test.

### 4.5 Rollback

| Layer | Action |
|---|---|
| Agent | Unpublish, or reimport the previous solution version |
| Connector | Reimport the previous OpenAPI definition |
| API (if deployed) | Swap back to the previous deployment slot or redeploy the previous artifact |
| Emergency | Disable the connector in the data policy. This stops all agent data access at once |

The agent is read-only, so rollback never needs data correction in D365.

### 4.6 Finance Assistant in D365

1. Build the model and synchronize the database (table `FCC_FinanceAssistantParameters`; synchronize it again when fields change, such as `AllowDictation` or `EnabledLanguages`, which `FCC_HrAssistantParameters` also has). In DEV, `SyncEngine.exe -syncmode=partiallist -synclist=FCC_FinanceAssistantParameters -skipInitialSchema=true` was enough (2026-11-30).
2. Publish the resource files. A Visual Studio build of the project is expected to do this; a command-line compile with `xppc.exe` does **not** (observed in DEV on 2026-11-30). After a command-line build, copy the files from `<package store>\FCC_KFASCustomization\FCC_KFASCustomization\AxResource\ResourceContent\{Html,Scripts,Styles,Images}` to the folders of the same names under `<AosService>\WebRoot\Resources` (development environments only), and repeat this after every change to them. Users then reload with **Ctrl+F5**. Check that, for example, `https://<D365 address>/resources/scripts/FCC_FinanceAssistantControl.js` opens while signed in. **Author review:** confirm that the deployable package publishes them in higher environments.
3. Run `FCC_FinanceAssistantTest`.
4. Follow [the setup steps](finance-agent/assistant.md#4-setup) and the live tests.

Rollback: clear **Show the assistant to finance users**. Nothing else changes in D365. Files copied by hand to `WebRoot` can be deleted by their `FCC_FinanceAssistant` prefix.

### 4.7 Finance Intelligence query

1. Run `python scripts/build-semantic-catalog.py --check`.
2. Build, then synchronize the table `FCC_AgentAuditLog` (Finance writes to it from 2026-12-02; `FCC_FinAuditLog` stays for older rows) and the security objects `FCC_FinPayablesInquire` and `FCC_FinanceAgentInquireDuty` (and the role `FCC_FinanceAgentReader`).
3. Run `FCC_FinQueryEngineTest` and the earlier Finance Agent tests.
4. Compare one company's results with the three existing operations.

After the table synchronization, confirm that the table has all its columns, including created date and user. In DEV the commands were `SyncEngine.exe -syncmode=partiallist -synclist=FCC_FinAuditLog` and `-syncmode=partialsecurity` with `-privilegelist`, `-dutylist`, and `-rolelist` (2026-11-30).

Rollback: remove the privilege from the duty and redeploy. The log table can stay.

**Vendor ledger and sales order datasets** (deployed to DEV 2026-12-09; build 0 errors, 11 of 11 new and 140 of 140 model X++ tests passed, backup `backup-20261209-ledger`, script `deploy-20261209-ledger.ps1` in the same folder; the steps below are what it does): new classes `FCC_FinVendorLedgerEngine`, `FCC_FinSalesEngine`, `FCC_FinLedgerSalesTest`, new security objects `FCC_FinSalesInquire`, `FCC_FinSalesInquireDuty`, `FCC_FinSalesReader`, and changed `FCC_FinQueryRequest`, `FCC_FinQueryRow`, `FCC_FinQueryEngine`, `FCC_FinQueryValidator`, `FCC_FinSecurityGate`, `FCC_FinSemanticCatalog` (generated: run `python scripts/build-semantic-catalog.py`), `FCC_FinPayablesQueryEngine`, and `FCC_FinReceivablesQueryEngine`. Same steps as [partial deployment](#48-deploying-part-of-the-model): back up, compile with `xppc` (a compile check without downtime: copy `metadata/FCC_KFASCustomization` to an empty folder and run `xppc.exe` against it, as in the handoff; it found the Retail reference error described in [troubleshooting](troubleshooting.md#a-static-select-on-the-sales-order-tables-needs-the-retail-reference)), `SyncEngine.exe -syncmode=partialsecurity -rolelist=FCC_FinSalesReader`, restart, and run `FCC_FinLedgerSalesTest`, `FCC_FinQueryEngineTest`, `FCC_FinReceivablesQueryTest`. Then follow [direct setup, section 8](finance-agent/direct-setup.md#8-vendor-ledger-and-sales-order-datasets). Rollback: restore the backup.

**Receivables dataset** (deployed to DEV 2026-12-01): needs `FCC_AgentGuard`, which its access check uses, and a security synchronization of `FCC_FinReceivablesInquire`, `FCC_FinReceivablesInquireDuty`, and `FCC_FinReceivablesReader`. Run `FCC_FinReceivablesQueryTest` and `FCC_FinQueryEngineTest`. Assign the role only to test users, then compare figures with D365 customer inquiries. Rollback: restore the model backup.

**Purchase invoice review datasets** (deployed to DEV 2026-12-03; 70 of 70 X++ tests passed): the model descriptor gains the `ProcessAutomation` reference, so copy the descriptor with the model files. Copy `FCC_FinApReview*` classes and security objects and the changed `FCC_FinQuery*`, `FCC_FinSecurityGate`, and `FCC_FinSemanticCatalog` classes, build, synchronize `FCC_FinApReviewInquire`, `FCC_FinApReviewInquireDuty`, and `FCC_FinApReviewReader`, restart, and run `FCC_FinApReviewTest`, `FCC_FinQueryEngineTest`, and `FCC_FinReceivablesQueryTest`. Then re-import the connector and assign the role only to test users. Compare one order, one receipt, and a few invoices with D365, and time a matching and a duplicate request over a large window. In DEV the order was: back up `bin`, `XppMetadata`, model source, and descriptor; stop the batch service and IIS Express; copy the files; `xppc` into the package store; `SyncEngine.exe -syncmode=partialsecurity`; start both. Rollback: restore the model backup, including the descriptor.

**Request logging of the three Finance Agent operations** (deployed to DEV 2026-12-01; since 2026-12-02 in the shared `FCC_AgentAuditLog`). After one agent call, confirm its log record. Rollback: restore the model backup.

**Balances, fixed asset acquisitions, and page links** (deployed to DEV 2026-12-12; build 0 errors; 182 of 182 model X++ tests passed; backup `backup-20261212-0344-assets`, script `deploy-20261212-assets.ps1`, both outside Git): new `FCC_FinAssetReportEngine`, `FCC_FinAssetReportTest`, `FCC_FinAssetInquire`, `FCC_FinAssetInquireDuty`, `FCC_FinAssetReader`; changed `FCC_FinLedgerReportEngine`, `FCC_FinLedgerReportTest`, `FCC_FinD365Link`, `FCC_FinD365LinkTest`, `FCC_FinReportEngine`, `FCC_FinQueryRequest`, `FCC_FinQueryRow`, `FCC_FinQueryValidator`, `FCC_FinSecurityGate`, `FCC_FinSemanticCatalog` (generated), `FCC_FinAgentContextCompany`, `FCC_FinanceAgentService`, and the project file. Synchronize the new security objects (`-privilegelist=FCC_FinAssetInquire -dutylist=FCC_FinAssetInquireDuty -rolelist=FCC_FinAssetReader`); no table changes. Rollback: restore the backup.

**Sales analysis** (deployed to DEV 2026-12-16; 179 of 179 Finance X++ tests passed; script `deploy-20261216-salesanalysis.ps1` in `Documents\FinanceAgent\logs`): copy the changed `FCC_Fin*` classes and the three `FCC_FinSalesAnalysis*` security objects into the package store, build, then synchronize them with `SyncEngine.exe -syncmode=partialsecurity` (`-privilegelist`, `-dutylist`, `-rolelist`), and run the `FCC_Fin` tests. Then restart the IIS app pool `AOSService` (`Restart-WebAppPool AOSService`): it serves D365 on this VM next to IIS Express, and until it was restarted (2026-12-16, 18:00) DEV answered every sales request with INVALID_PARAMETER. Do not use `sync-model.ps1 Import` while another branch is deployed: it overwrites that branch's files.

**General ledger datasets** (deployed to DEV 2026-12-11; 172 of 172 model X++ tests passed; backup `backup-20261211-0323-ledger`, script `deploy-20261211-ledger.ps1`, both outside Git): new `FCC_FinLedgerReportEngine`, `FCC_FinLedgerReportTest`, `FCC_FinLedgerInquire`, `FCC_FinLedgerInquireDuty`, `FCC_FinLedgerReader`; changed `FCC_FinReportEngine`, `FCC_FinQueryRequest`, `FCC_FinQueryRow`, `FCC_FinQueryValidator`, `FCC_FinSecurityGate`, `FCC_FinSemanticCatalog` (generated), `FCC_FinAgentContextCompany`, and `FCC_FinanceAgentService`. Back up, stop the services, import, compile, synchronize security (`SyncEngine.exe -syncmode=partialsecurity -privilegelist=FCC_FinLedgerInquire -dutylist=FCC_FinLedgerInquireDuty -rolelist=FCC_FinLedgerReader`), start, and run all model X++ tests. `FCC_FinLedgerReportTest` runs on the `USMF` demo data. IIS Express does not start with the VM: after a reboot start it, or let Visual Studio start it ([troubleshooting](troubleshooting.md#d365-does-not-answer-after-a-vm-restart)). Then [direct setup, section 11](finance-agent/direct-setup.md#11-general-ledger-datasets). Rollback: restore the backup.

### 4.8 Deploying part of the model

Used in DEV on 2026-12-01 to deploy Finance changes while the HR Agent stays out.

1. Confirm that every file the package store holds differently is an older committed version.
2. Compile a temporary copy of the package store source with only the chosen files over it.
3. Back up `bin`, `XppMetadata`, `Descriptor`, the model source, and the web files to be replaced.
4. Stop the batch service and the web server. On this VM the web server is **IIS Express** (application pool `Dynamics365`); the Windows web service is stopped.
5. Copy the files, compile with `xppc.exe` into the model's `bin`, and synchronize the changed security objects.
6. Copy changed resource files to `WebRoot\Resources`, restart both services, and run the X++ tests.

The close status adds a model reference (`ApplicationWorkspaces`), so its deployment (2026-12-01) also updated the model descriptor in the package store. The descriptor also carries the **Leave** reference of the HR Agent, which is harmless without HR objects.

Left out on 2026-12-01: all `FCC_Hr*` objects, `FCC_AgentAuditLog`, the system administration menu extension, and the assistant page file, which loads the HR files. These still differ between Git and DEV.

**Report files** (FIN-38, deployed to DEV 2026-12-14; build 0 errors; 202 of 202 model X++ tests passed; backup `backup-20261214-1800-reportfile`, script `deploy-20261214-reportfile.ps1`, both outside Git): new `FCC_FinReportTable`, `FCC_FinReportFile`, `FCC_FinReportFileTest`, and the image resource `FCC_FinReportLogo` (`AxResource\ResourceContent\Images`); changed `FCC_FinQueryRequest`, `FCC_FinQueryResponse`, `FCC_FinQueryValidator`, `FCC_FinIntelligenceService`. No table or security change. Re-import the connector, then follow [direct setup, section 13](finance-agent/direct-setup.md#13-report-files-fin-38-to-fin-40). Rollback: the backup folder.

**Year-end entries in ledger datasets** (FIN-33, deployed to DEV 2026-12-14; build 0 errors; 194 of 194 model X++ tests passed; backup `backup-20261214-1500-fin33`, script `deploy-20261214-fin33.ps1`, both outside Git): changed `FCC_FinQueryRequest`, `FCC_FinLedgerReportEngine`, `FCC_FinLedgerReportTest`. No table, security, or resource change. Then re-import the connector and paste `ledger-reports`. Rollback: the backup folder.

**Currency conversion and chat turn log** (deployed to DEV 2026-12-14; build 0 errors; 191 of 192 model X++ tests in the full run (the one failure was a test of mine that ran inside a transaction; replaced), then 36 of 36 in the currency, ledger and query-engine classes; backup `backup-20261214-0713-currency`, script `deploy-20261214-currency.ps1`, both outside Git): new `FCC_FinCurrencyConverter`, `FCC_FinCurrencyTest`; changed `FCC_FinQueryRequest`, `FCC_FinQueryValidator`, `FCC_FinQueryEngine`, `FCC_FinReportEngine`, `FCC_FinLedgerReportEngine`, `FCC_FinLedgerReportTest`, `FCC_FinanceAssistantControl`; the widget script `FCC_FinanceAssistantControl.js` copied to `WebRoot\Resources\Scripts` (it also carries the not yet tried session guard, UI-08). No table or security change. Reload D365 with **Ctrl+F5**, ask one question, and look for the `ChatTurn` row in the request log. Rollback: the backup folder.

**Request log timing, screen, and cleanup** (deployed to DEV 2026-12-08; 126 of 126 model X++ tests passed). Import and build, then synchronize the table `FCC_AgentAuditLog` (new column `DurationMs`), the privilege `FCC_AgentLogView`, the duty `FCC_AgentLogViewDuty`, and the role `FCC_AgentLogReader`. Run `FCC_AgentAuditLogTest` and the agent tests, then open **System administration → Agent request log**. In DEV the security sync also passed `-midisplaylist` and `-miactionlist` for the two menu items, and `SyncEngine.exe` connected with integrated security. Rollback: restore the previous model build; the extra column can stay.

**D365 page link** (deployed to DEV 2026-12-10; build 0 errors; 158 of 158 model X++ tests passed): `FCC_FinD365Link`, `FCC_FinD365LinkTest`, and the changed `FCC_FinQueryResponse` and `FCC_FinIntelligenceService`. Import, build, restart; no security synchronization. Then re-import the connector. Script `deploy-20261210-d365link.ps1` (outside Git). Rollback: restore the backup.

**Finance report datasets** (deployed to DEV 2026-12-10; build 0 errors; 156 of 156 model X++ tests passed). Import and build, then synchronize the privilege `FCC_FinBankInquire`, the duty `FCC_FinBankInquireDuty`, and the role `FCC_FinBankReader`, restart the services, and run the X++ tests. Backup `backup-20261210-0106-reports`, script `deploy-20261210-reports.ps1` (both outside Git). Rollback: restore the backup.

**Amounts, comparisons, and ageing** (deployed to DEV 2026-12-10; build 0 errors; 163 of 163 model X++ tests passed; script `deploy-20261210-testcases.ps1`, backup `backup-20261210-2002-testcases`): changed `FCC_FinReportEngine`, the four report engines, `FCC_FinQueryRequest`, `FCC_FinQueryRow`, `FCC_FinQueryValidator`, `FCC_FinSecurityGate`, `FCC_FinSemanticCatalog` (generated), and `FCC_FinReportTest`. No security or table synchronization. Back up, stop the services, import, compile, start, run the X++ tests, then re-import the connector and paste the changed agent texts. Rollback: restore the backup.

### 4.9 HR Agent

Not yet performed. Development first.

1. `.\scripts\sync-model.ps1 Import -WhatIf`, then `Import`.
2. Build the model (it now references **Leave**).
3. Synchronize the tables `FCC_AgentAuditLog`, `FCC_HrAgentCase`, and `FCC_HrAssistantParameters`, the four `FCC_HrAgent*Inquire` privileges, four `FCC_HrAgent*Duty` duties, and eight `FCC_HrAgent*` roles (the HR manager role was added 2026-12-09).
4. Run `FCC_HrAgentServiceTest`, `FCC_HrAgentCatalogServiceTest`, `FCC_HrAssistantTest`, and the existing model tests.
5. Assign the roles per company to test users linked to workers.
6. Compare each operation and dataset with the D365 HR pages for one company, open one file of each format, and try a denied company, a user without a role, and a self-decision.
7. Import `hr-agent/connector/hr-agent-d365-direct.swagger.json`, replacing the host and tenant placeholders only in the portal, following [direct setup](finance-agent/direct-setup.md).
8. Create the agent, paste [the instructions](hr-agent/instructions.md), add the playbooks as knowledge, build the file-download flow, keep every tool on end-user credentials, and share only with test users.

HR Assistant: also synchronize the table `FCC_HrAssistantParameters`, deploy **all** assistant objects together (the shared page file loads the HR files), copy resource files with both the `FCC_FinanceAssistant` and `FCC_HrAssistant` prefixes after a command-line build, run `FCC_HrAssistantTest`, register the app, enter the settings, and repeat the [Finance Assistant live tests](finance-agent/assistant.md#live-tests-still-to-do).

**HR business answers** (deployed to DEV 2026-12-09; 129 of 129 model X++ tests passed): the same steps as the request log change above: back up, stop the batch service and IIS Express, `xppc` into the package store, then `SyncEngine.exe -syncmode=partialsecurity -rolelist=FCC_HrAgentHrManager`, copy `FCC_HrAssistantProfile.js` to `WebRoot\Resources\Scripts`, restart. Run the tests with `vstest.console.exe <model dll> /TestAdapterPath:<Visual Studio Extensions folder that holds Microsoft.Dynamics.TestTools.17.0.TestAdapter.dll>`; the package store `Bin` folder is not the adapter folder. Then re-import the connector (20 actions) and assign `FCC_HrAgentHrManager` only to a test user. Rollback: restore the backup of `bin`, `XppMetadata`, `Descriptor`, and the model.

Rollback: clear the HR Assistant setting, unpublish the agent, remove the role assignments, and redeploy the previous package. The log table can stay.
