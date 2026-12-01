# Deployment Guide

> Status: **Draft**, 2026-12-01. This turns the process in the [engineering rules](standards/engineering.md#deployment-process) into executable steps for the X++ model, the Finance Agent, the Finance Assistant, and the catalogued query. Only development has been deployed. Steps marked **Author review** depend on pipeline or environment details that are not yet recorded.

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

1. Build the model and synchronize the database (table `FCC_FinanceAssistantParameters`; synchronize it again when fields change, such as `AllowDictation`). In DEV, `SyncEngine.exe -syncmode=partiallist -synclist=FCC_FinanceAssistantParameters -skipInitialSchema=true` was enough (2026-11-30).
2. Publish the resource files. A Visual Studio build of the project is expected to do this; a command-line compile with `xppc.exe` does **not** (observed in DEV on 2026-11-30). After a command-line build, copy the files from `<package store>\FCC_KFASCustomization\FCC_KFASCustomization\AxResource\ResourceContent\{Html,Scripts,Styles,Images}` to the folders of the same names under `<AosService>\WebRoot\Resources` (development environments only), and repeat this after every change to them. Users then reload with **Ctrl+F5**. Check that, for example, `https://<D365 address>/resources/scripts/FCC_FinanceAssistantControl.js` opens while signed in. **Author review:** confirm that the deployable package publishes them in higher environments.
3. Run `FCC_FinanceAssistantTest`.
4. Follow [the setup steps](finance-agent/assistant.md#4-setup) and the live tests.

Rollback: clear **Show the assistant to finance users**. Nothing else changes in D365. Files copied by hand to `WebRoot` can be deleted by their `FCC_FinanceAssistant` prefix.

### 4.7 Finance Intelligence query

1. Run `python scripts/build-semantic-catalog.py --check`.
2. Build, then synchronize the table `FCC_FinAuditLog` and the security objects `FCC_FinPayablesInquire` and `FCC_FinanceAgentInquireDuty` (and the role `FCC_FinanceAgentReader`).
3. Run `FCC_FinQueryEngineTest` and the earlier Finance Agent tests.
4. Compare one company's results with the three existing operations.

After the table synchronization, confirm that the table has all its columns, including created date and user. In DEV the commands were `SyncEngine.exe -syncmode=partiallist -synclist=FCC_FinAuditLog` and `-syncmode=partialsecurity` with `-privilegelist`, `-dutylist`, and `-rolelist` (2026-11-30).

Rollback: remove the privilege from the duty and redeploy. The log table can stay.

### 4.8 HR Agent

Not yet performed. Development first.

1. `.\scripts\sync-model.ps1 Import -WhatIf`, then `Import`.
2. Build the model (it now references **Leave**).
3. Synchronize the table `FCC_AgentAuditLog` and the security objects `FCC_HrAgentSelfInquire`, `FCC_HrAgentDirectoryInquire`, `FCC_HrAgentSelfDuty`, `FCC_HrAgentDirectoryDuty`, `FCC_HrAgentSelfService`, `FCC_HrAgentHrReader`.
4. Run `FCC_HrAgentServiceTest` and the existing model tests.
5. Assign the roles per company to test users linked to workers.
6. Compare each operation with the D365 HR pages for one company, including a denied company and a user without a role.
7. Import `hr-agent/connector/hr-agent-d365-direct.swagger.json`, replacing the host and tenant placeholders only in the portal, following [direct setup](finance-agent/direct-setup.md).
8. Create the agent, paste [the instructions](hr-agent/instructions.md), keep every tool on end-user credentials, and share only with test users.

Rollback: unpublish the agent, remove the role assignments, and redeploy the previous package. The log table can stay.
