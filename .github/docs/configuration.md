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
| Security role | Read-only finance role, restricted to `USMF`. **Author review:** record the role name |

## 3. Azure / API

| Setting | Purpose | Store |
|---|---|---|
| `D365__BaseUrl` | D365 environment URL | App settings → Key Vault reference |
| `D365__Resource` / scope | Token audience for D365 | App settings |
| `Auth__TenantId` | Entra tenant | App settings |
| `Auth__ApiClientId` | API app registration (audience) | App settings |
| `Auth__RequiredScope` | Delegated scope, such as `Finance.Read` (**Author review**) | App settings |
| OBO client secret / certificate | On-behalf-of token exchange | **Key Vault**, or managed identity with federated credentials |
| `Limits__MaxPageSize` | `100` (matches the contract) | App settings |
| `Http__TimeoutSeconds` | `30` (proposed) | App settings |
| `ApplicationInsights__ConnectionString` | Telemetry | Key Vault reference |

Setting names are proposals until the API is implemented. **Author review:** confirm them against the code.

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

## 5. Entra ID app registrations

| Registration | Type | Exposes / requests |
|---|---|---|
| Finance Agent API | Single-tenant | Exposes the delegated read scope. Requests D365 `user_impersonation` (for on-behalf-of) |
| Custom connector client | Single-tenant | Requests the API's delegated scope |

## Change rule

Any change to a value in this document must be recorded in [release-notes.md](release-notes.md) and, where relevant, in [deployment-guide.md](deployment-guide.md).

## Revision history

| Date | Change |
|---|---|
| 2026-11-26 | First draft. |
