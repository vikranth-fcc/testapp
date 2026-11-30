# Configuration

> Status: **Draft**, 2026-11-26. This lists every setting the solution depends on and where each value lives. **Never put real values for secrets, tokens, connection strings, or environment URLs in this repository.** Record only the setting name and where it is stored.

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

## 2. D365 Finance

| Item | Value / location |
|---|---|
| Environment type | Non-production cloud-hosted environment |
| Environment URL | Secure configuration only. **Not** in the repo |
| Test legal entity | `USMF` |
| Test user | Entra ID user with a Finance license, created manually in **System administration → Users**. The UPN is not stored in the repo |
| Security role | The existing read-only finance role plus **Finance Agent reader** (`FCC_FinanceAgentReader`), both restricted to `USMF`. **Author review:** record the existing role name and assign the new role |

### 2.1 Finance Assistant

Entered in **System administration → Finance Assistant setup** and stored in `FCC_FinanceAssistantParameters`. Do not record the values in the repo.

| Setting | Purpose |
|---|---|
| Show the assistant to finance users | Off by default |
| Allow voice dictation | Off by default. Audio goes to the browser vendor's speech service |
| Directory (tenant) ID | Sign-in tenant |
| Application (client) ID | `Finance Assistant` app registration |
| Agent connection string | From the agent's app channel; must be on `*.environment.api.powerplatform.com` |

## 3. Azure / API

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

| Item | Value |
|---|---|
| Environment | Approved development Power Platform environment (name: **Author review**) |
| Custom connector name | `Finance Agent Read Only` |
| Connector actions | `getOverdueVendorInvoices`, `summarizeVendorBalances` only |
| Connector auth | OAuth 2.0, Microsoft Entra ID, delegated |
| Agent name | `Finance Agent` |
| Agent authentication | Required (no anonymous access) |
| Agent instructions | Contents of [agents/finance-agent-instructions.md](agents/finance-agent-instructions.md) |
| DLP policy | Custom connector in the **Business** group. Block unapproved connectors |
| Publish channel | Teams or authenticated web, pilot group only |

For the test setup without an API, the connector is `Finance Agent D365 Direct`, with the D365 URL as the resource and one app registration; see [the direct setup](agents/finance-agent-direct-setup.md).

## 5. Entra ID app registrations

| Registration | Type | Exposes / requests |
|---|---|---|
| Finance Agent API | Single-tenant | Exposes the delegated read scope. Requests D365 `CustomService.FullAccess` (for on-behalf-of) |
| Custom connector client | Single-tenant | Requests the API's delegated scope; exposes `access_as_user` to Azure API Connections |
| Finance Assistant | Single-tenant, single-page application | Requests Power Platform API `CopilotStudio.Copilots.Invoke`. Redirect URI `https://<D365 address>/resources/html/FCC_FinanceAssistantAuth.htm`. No secret |

Full settings: [the environment requirements](agents/finance-agent-environment-requirements.md#3-microsoft-entra-id).

## Change rule

Any change to a value in this document must be recorded in [release-notes.md](release-notes.md) and, where relevant, in [deployment-guide.md](deployment-guide.md).

## Revision history

| Date | Change |
|---|---|
| 2026-11-26 | First draft. |
| 2026-11-26 | Replaced proposed API settings with the implemented ones and added the new role. |
| 2026-11-26 | Added identity-based storage settings and corrected the D365 permission. |
| 2026-11-26 | Added the direct connector settings reference. |
| 2026-11-29 | Added the continuation token signing keys. |
| 2026-11-30 | Added the Finance Assistant settings and app registration. |
| 2026-11-30 | Added the voice dictation setting. |
