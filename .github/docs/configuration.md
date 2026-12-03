# Configuration

> Status: **Draft**, 2026-12-03. This lists every setting the solution depends on and where each value lives. **Never put real values for secrets, tokens, connection strings, or environment URLs in this repository.** Record only the setting name and where it is stored.

## Inventory: agents, connectors, apps, and users

As recorded in this project on 2026-12-01. It has **not** been checked against the live tenant (**Author review:** confirm in Copilot Studio, Power Apps, and Entra ID).

### Agents

One row per agent. Add each new agent here.

| Agent name | Purpose | Platform | Connector | Environment | State |
|---|---|---|---|---|---|
| `Finance Agent` | Vendor invoice questions: overdue, balances, aging | Copilot Studio | `Finance Agent D365 Direct` | Default Power Platform environment | Published (2026-11-30); in use in development |

### Connectors, apps, and registrations

| Type | Name | Used by | Purpose | Recorded state |
|---|---|---|---|---|
| Custom connector | `Finance Agent D365 Direct` | `Finance Agent` | Connector → D365 | **In use** and tested in development |
| Custom connector | `Finance Agent Read Only` | `Finance Agent` (production option) | Connector → Azure API → D365 | Definition only; not imported |
| D365 chat window | Finance Assistant | `Finance Agent` | The agent inside D365; not a separate agent or a Power App | Deployed to development; live test in progress |
| Power Apps (canvas or model-driven) | None recorded | | The Power Apps portal is used only to create the custom connector | |
| Power Automate flow | None recorded | | | |
| Entra app registration | `Finance Agent Connector` | `Finance Agent` | Connector sign-in to D365 with a managed identity; no client secret | In use |
| Entra app registration | `Finance Assistant` | Finance Assistant | Sign-in from the D365 chat window | Created (2026-11-30); redirect URI and consent to be confirmed by signing in |
| Entra app registration | `Finance Agent API` | Azure API | API sign-in | Not recorded as created |

### Users and connections

| Item | Detail | Recorded state |
|---|---|---|
| Test user | Created manually in D365; Finance license, MFA, a read-only finance role, and **Finance Agent reader** for `USMF`. The name is not stored here | Set up in development |
| Connector connections | Each user creates their own, so D365 applies that user's permissions. No shared or maker connection | Used in the direct connector tests |
| Agent access | Organization-wide end user access chosen (2026-11-30) | **Confirm it is set** |
| Second user | A test with another user | Not run |

The connector definitions are in Git. No export of the agent or of the deployed connectors is.

## 1. X++ project (`testapp/testapp.rnrproj`)

| Setting | Current value | Notes |
|---|---|---|
| `Model` | `FCC_KFASCustomization` | USR layer |
| `TargetFrameworkVersion` | `v4.6` | |
| Build tasks | `Microsoft.Dynamics.Framework.Tools.BuildTasks.17.0.targets` | |
| `GenerateCrossReferences` | `True` | |
| `RunAppCheckerRules` | `False` | Set to `True` before release (quality gate) |
| `LogAppcheckerDiagsAsErrors` | `False` | Consider `True` in pipeline builds |
| `DBSyncInBuild` | `False` | Run database sync separately when tables change |
| `DeployOnline` | `False` | |
| `Partition` | `initial` | |
| `Company` | empty | Set a startup company for debugging, such as `USMF` |

The model descriptor references the **Leave** module, added for the HR Agent.

## 2. D365 Finance

| Item | Value / location |
|---|---|
| Environment type | Non-production cloud-hosted environment |
| Environment URL | Secure configuration only. **Not** in the repo |
| Test legal entity | `USMF` |
| Test user | Entra ID user with a Finance license, created manually in **System administration → Users**. The UPN is not stored in the repo |
| Security role | The existing read-only finance role plus **Finance Agent reader** (`FCC_FinanceAgentReader`), both restricted to `USMF`. Finance Agent reader is assigned in DEV (confirmed 2026-12-01). **Author review:** record the existing role name |

HR Agent (not yet configured in any environment): [seven roles](hr-agent/overview.md#roles), assigned per legal entity; employee users must be linked to a worker.

### 2.1 Finance Assistant

Entered in **System administration → Finance Assistant setup** and stored in `FCC_FinanceAssistantParameters`. Do not record the values in the repo.

| Setting | Purpose |
|---|---|
| Show the assistant to finance users | Off by default |
| Allow voice dictation | Off by default. Audio goes to the browser vendor's speech service |
| Window languages offered to users | Arabic, Hindi, Telugu, Malayalam, English; all by default. Stored in `EnabledLanguages` as a comma list, empty for all |
| Directory (tenant) ID | Sign-in tenant |
| Application (client) ID | `Finance Assistant` app registration |
| Agent connection string | From the agent's app channel; must be on `*.environment.api.powerplatform.com` |

### 2.2 HR Assistant (not configured)

**System administration → HR Assistant setup**, stored in `FCC_HrAssistantParameters`: tenant ID, client ID, agent connection string, enabled, dictation, window languages. Needs its own single-page app registration (a separate one is recommended) with redirect URI `https://<D365 address>/resources/html/FCC_HrAssistantAuth.htm` and delegated `CopilotStudio.Copilots.Invoke`; no secret. Do not record values here.

## 3. Azure / API (not deployed)

| Setting | Required | Purpose | Store |
|---|---|---|---|
| `D365__BaseUrl` | Yes | D365 environment URL, HTTPS | App settings |
| `D365__Resource` | Yes | Token audience for D365; the API requests `<resource>/.default` | App settings |
| `Auth__TenantId` | Yes | Entra tenant | App settings |
| `Auth__ApiClientId` | Yes | API app registration (audience and on-behalf-of client) | App settings |
| `Auth__RequiredScope` | Yes | Delegated scope: `Finance.Read` | App settings |
| `Auth__ManagedIdentityClientId` | One of these two | User-assigned managed identity used as a federated credential (used if both are set) | App settings |
| `Auth__ClientSecret` | One of these two | Client secret | **Key Vault** reference |
| `Http__TimeoutSeconds` | No (default 30) | Timeout per D365 attempt | App settings |
| `Paging__SigningKey` | Yes | Base64 of at least 32 random bytes; signs continuation tokens | **Key Vault** reference |
| `Paging__PreviousSigningKey` | No | Earlier key, accepted for reading during rotation | **Key Vault** reference |
| `APPLICATIONINSIGHTS_CONNECTION_STRING` | For telemetry | Logs and audit entries | Key Vault reference |
| `FUNCTIONS_WORKER_RUNTIME=dotnet-isolated` | Local only; Flex Consumption sets the runtime in the app's configuration | Functions runtime | App settings |
| `AzureWebJobsStorage__accountName`, `__credential`, `__clientId` | Yes in Azure | Identity-based host storage | App settings |

Page size (100) is fixed in code. `finance-agent/api/src/FinanceAgent.Functions/local.settings.sample.json` shows the shape with placeholders. `host.json` removes the `api` route prefix and turns off Application Insights sampling so audit entries are kept.

## 4. Power Platform / Copilot Studio

### 4.1 Current: direct connector (development)

| Item | Value |
|---|---|
| Environment | Default Power Platform environment |
| Custom connector name | `Finance Agent D365 Direct` |
| Connector actions | `getOverdueVendorInvoices`, `summarizeVendorBalances`, `summarizeVendorAging`; `getFinancialCloseStatus` and `runFinancialQuery` after the updated definition is imported |
| Connector auth | OAuth 2.0, Microsoft Entra ID, delegated; managed identity credential; resource = D365 URL |
| Agent name | `Finance Agent` |
| Agent state | Published (2026-11-30) |
| Agent access | Organization-wide end user access chosen (2026-11-30); **confirm it is set** |
| Agent instructions | Shared block and direct path block from [agent instructions](finance-agent/instructions.md) |

Setup steps: [direct setup](finance-agent/direct-setup.md).

HR Agent (planned, nothing created): custom connector `HR Agent D365 Direct` from `hr-agent/connector/`, same authentication pattern; agent `HR Agent` with [its instructions](hr-agent/instructions.md), [playbooks](hr-agent/playbooks.md) as knowledge, and a flow that turns `contentBase64` into a downloadable file (not built). **Author review:** reuse the connector app registration or create one per agent.

### 4.2 Production option: API connector (not deployed)

| Item | Value |
|---|---|
| Environment | Approved Power Platform environment (name: **Author review**) |
| Custom connector name | `Finance Agent Read Only` |
| Connector actions | `getOverdueVendorInvoices`, `summarizeVendorBalances`, `summarizeVendorAging` only |
| Connector auth | OAuth 2.0, Microsoft Entra ID, delegated |
| Agent authentication | Required (no anonymous access) |
| Agent instructions | Shared block and API path block |
| DLP policy | Custom connector in the **Business** group. Block unapproved connectors |
| Publish channel | Teams or authenticated web, pilot group only |

## 5. Entra ID app registrations

| Registration | Type | Exposes / requests |
|---|---|---|
| Finance Agent Connector (direct, **current**) | Single-tenant | Requests D365 `CustomService.FullAccess`; federated credential of the connector's managed identity |
| Finance Agent API (not deployed) | Single-tenant | Exposes the delegated read scope. Requests D365 `CustomService.FullAccess` (for on-behalf-of) |
| API connector client (not deployed) | Single-tenant | Requests the API's delegated scope; exposes `access_as_user` to Azure API Connections |
| Finance Assistant | Single-tenant, single-page application | Requests Power Platform API `CopilotStudio.Copilots.Invoke`. Redirect URI `https://<D365 address>/resources/html/FCC_FinanceAssistantAuth.htm`. No secret |

Full settings: [the environment requirements](finance-agent/environment-requirements.md#3-microsoft-entra-id).

## Change rule

Any change to a value in this document must be recorded in [release-notes.md](release-notes.md) and, where relevant, in [deployment-guide.md](deployment-guide.md).
