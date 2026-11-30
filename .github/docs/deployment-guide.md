# Deployment Guide

> Status: **Draft**, 2026-11-26. This turns the process in [instructions.md](instructions.md#deployment-process) into executable steps for the two deliverables: the X++ model, and the Finance Agent (API → connector → Copilot Studio). Steps marked **Author review** depend on pipeline or environment details that are not yet recorded.

## 1. Promotion path

```mermaid
flowchart LR
    DEV[DEV<br/>build + unit test] -->|release candidate| UAT[UAT<br/>functional, security,<br/>regression, performance]
    UAT -->|business + change approval| PROD[PROD<br/>approved window]
    PROD -->|failure trigger| RB[Rollback]
```

## 2. Prerequisites (every release)

- [ ] Change linked to an approved requirement or defect.
- [ ] PR merged with test evidence, security impact, and a rollback plan (see [instructions.md](instructions.md#pull-request-standards)).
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
6. Run the SysTest unit tests for the model, including `FCC_FinanceAgentSecurityTest` (Test Explorer in Visual Studio). It needs a synchronized database and rolls back its data. When only Finance Agent security objects changed, `SyncEngine.exe -syncmode=partialsecurity` with the privilege, duty, and role names is enough (used in DEV on 2026-11-29). Run it in a development environment only. From a command line, use `vstest.console.exe` with the Dynamics 365 extension folder as `/TestAdapterPath` and the model assembly as the test source.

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

Deploy in this order. Each layer depends on the one before it.

### 4.1 API (Azure Function)

Deploy the X++ model and assign the **Finance Agent reader** role first; the API relies on D365 applying `top`. Create a random 32-byte key, store it in Key Vault, and reference it as `Paging__SigningKey`.

1. Run `dotnet test tests/FinanceAgent.Tests`, then `dotnet publish src/FinanceAgent.Functions -c Release -o publish` in `finance-agent/api`.
2. Provision the resources in [the environment requirements](agents/finance-agent-environment-requirements.md) and apply the settings in [configuration.md](configuration.md#3-azure--api).
3. Deploy the publish output. **Author review:** CI/CD pipeline.
4. Call each operation with the test user's token for `USMF`. There is no health endpoint.
5. Confirm that a call for an unauthorized company returns `AUTHORIZATION_DENIED`.

### 4.2 Custom connector

1. Import or update the OpenAPI definition in the target Power Platform environment.
2. Confirm that only the three read-only actions exist and their schemas match `finance-agent/tool-contracts.json`.
3. Test with a non-production connection.

When operations are added, update the existing connector from the new definition, check that the **Security** settings and federated credential are unchanged, add the new action to the agent, and paste the new instructions.

### 4.3 Copilot Studio agent

1. Import the managed solution that contains the agent (outside DEV). Never edit the agent directly in UAT/PROD.
2. Check that the instructions match [agents/finance-agent-instructions.md](agents/finance-agent-instructions.md).
3. Check that authentication is required and the DLP policy is applied.
4. Publish to the pilot security group only.

### 4.4 Validation checklist

- [ ] Valid, clarification, authorization, write-refusal, and failure tests pass (implementation guide, Step 7).
- [ ] Totals reconcile to the D365 vendor-transactions inquiry.
- [ ] Audit records include the correlation ID for each test.
- [ ] Monitoring alerts fire in a test.

### 4.5 Rollback

| Layer | Action |
|---|---|
| Agent | Unpublish, or reimport the previous solution version |
| Connector | Reimport the previous OpenAPI definition |
| API | Swap back to the previous deployment slot / redeploy the previous artifact |
| Emergency | Disable the connector in the DLP policy. This stops all agent data access at once |

The agent is read-only, so rollback never needs data correction in D365.

### 4.6 Finance Assistant in D365

1. Build the model and synchronize the database (table `FCC_FinanceAssistantParameters`; synchronize it again when fields change, such as `AllowDictation`). In DEV, `SyncEngine.exe -syncmode=partiallist -synclist=FCC_FinanceAssistantParameters -skipInitialSchema=true` was enough (2026-11-30).
2. Publish the resource files. A Visual Studio build of the project is expected to do this; a command-line compile with `xppc.exe` does **not** (observed in DEV on 2026-11-30). After a command-line build, copy the files from `<package store>\FCC_KFASCustomization\FCC_KFASCustomization\AxResource\ResourceContent\{Html,Scripts,Styles,Images}` to the folders of the same names under `<AosService>\WebRoot\Resources` (development environments only), and repeat this after every change to them. Users then reload with **Ctrl+F5**. Check that, for example, `https://<D365 address>/resources/scripts/FCC_FinanceAssistantControl.js` opens while signed in. **Author review:** confirm that the deployable package publishes them in higher environments.
3. Run `FCC_FinanceAssistantTest`.
4. Follow [the setup steps](agents/finance-assistant.md#4-setup) and the live tests.

Rollback: clear **Show the assistant to finance users**. Nothing else changes in D365. Files copied by hand to `WebRoot` can be deleted by their `FCC_FinanceAssistant` prefix.

## Revision history

| Date | Change |
|---|---|
| 2026-11-26 | First draft. |
| 2026-11-26 | Added API build and deployment steps and the X++ source control warning. |
| 2026-11-29 | Added the X++ security tests, deployment order, and the paging key. |
| 2026-11-26 | Added steps for the new operation. |
| 2026-11-30 | Added the Finance Assistant deployment steps. |
