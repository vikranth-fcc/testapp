# Finance Agent: Azure and Power Platform requirements

> Status: **Draft**, 2026-12-01. For the **API path, which is not deployed**; no Azure subscription is available today. The path in use is the [direct setup](direct-setup.md). Specifications to request from the Azure, identity, Power Platform, and D365 administrators for a **non-production pilot** (10 users or fewer). Licensing and platform support change often: confirm against the [sources](#9-sources) when ordering. No prices are given; use the Azure pricing calculator and the Copilot Studio licensing guide.

## 1. Before you order

| Requirement | Detail |
|---|---|
| One Microsoft Entra tenant | Azure subscription, Power Platform environment, D365 Finance, and the users must all be in it. On-behalf-of sign-in depends on this |
| D365 Finance | Non-production environment reachable over HTTPS from Azure, with the model deployed |
| Region | Put Azure resources and the Power Platform environment in the same geography as D365 |
| Build machine | .NET 10 SDK. Azure Functions Core Tools v4 to run locally and Azure CLI to deploy |

## 2. Azure

### 2.1 Subscription

| Item | Specification |
|---|---|
| Subscription | One **paid** subscription in the tenant above: Pay-As-You-Go, or one under an Enterprise Agreement, Microsoft Customer Agreement, or CSP Azure plan |
| Not suitable | Azure free account or student subscriptions: Functions free grants apply to paid consumption subscriptions only, credit subscriptions have a spending limit that disables services, and the Flex quota is 15 cores. Subscriptions based on monthly credits (such as Visual Studio) also have the spending limit and are not recommended for a shared pilot |
| Resource tiers | No premium Azure tier, reservation, or paid support plan is required by this design |
| Resource providers to register | `Microsoft.Web`, `Microsoft.Storage`, `Microsoft.ManagedIdentity`, `Microsoft.Insights`, `Microsoft.OperationalInsights`, `Microsoft.PowerPlatform` (for pay-as-you-go billing), and `Microsoft.KeyVault` |
| Resource group | One for the pilot, for example `rg-financeagent-nonprod` |
| Deployer access | **Contributor** on the resource group, plus **Role Based Access Control Administrator** (or Owner) to assign the roles in 2.3 |
| Cost control | A monthly budget with alerts on the resource group and on the Power Platform billing resource |

### 2.2 Resources

| Resource | Specification | Required |
|---|---|---|
| Function App | **Flex Consumption** plan, Linux, runtime `dotnet-isolated` **10**, Functions v4, 2048 MB instance memory, no always-ready instances for the pilot, HTTPS only, minimum TLS 1.2, FTP and basic publishing credentials disabled | Yes |
| Storage account | Standard general purpose v2, locally redundant, public blob access disabled; used by the Functions host and deployment with identity-based access | Yes |
| User-assigned managed identity | Attached to the Function App. Used for storage access and as the API app's federated credential | Yes |
| Log Analytics workspace | 30 days retention or the audit policy, whichever is longer (**Author review**) | Yes |
| Application Insights | Workspace-based, linked to the workspace above | Yes |
| Key Vault | Standard, RBAC authorization, soft delete and purge protection. Holds the paging signing key, and the client secret if one is used | Yes |
| API Management | Rate limiting in front of the API | Not for the pilot unless Security requires it (**Author review**) |

Networking: a public HTTPS endpoint is enough for the pilot, because every call needs a valid Entra ID user token. Private networking is a separate design if policy requires it.

### 2.3 Role assignments for the managed identity

| Role | Scope |
|---|---|
| Storage Blob Data Owner | Storage account |
| Monitoring Metrics Publisher | Application Insights, if it is configured for Entra ID authentication |
| Key Vault Secrets User | Key Vault |

### 2.4 Application settings

Names and meanings are in [configuration.md](../configuration.md#3-azure--api-not-deployed). For identity-based host storage use `AzureWebJobsStorage__accountName`, `AzureWebJobsStorage__credential` = `managedidentity`, and `AzureWebJobsStorage__clientId`.

## 3. Microsoft Entra ID

Needs an **Application Developer** or **Cloud Application Administrator** to register the apps, and an administrator who can grant tenant consent.

### 3.1 API app registration (`Finance Agent API`)

| Setting | Value |
|---|---|
| Account types | This organization only |
| Application ID URI | `api://<api-client-id>` |
| Access token version | `requestedAccessTokenVersion` = `2` |
| Exposed delegated scope | `Finance.Read` |
| API permissions (delegated) | **Microsoft Dynamics ERP**: `CustomService.FullAccess` (Access Dynamics AX Custom Service). Microsoft's service endpoint guidance also lists the data and online-access permissions as a minimum; add them only if the token exchange or service call fails without them (**Author review**). Grant admin consent |
| Credential | **Federated credential** for the managed identity: issuer `https://login.microsoftonline.com/<tenant-id>/v2.0`, subject = the identity's object (principal) ID, audience `api://AzureADTokenExchange`. Fallback: a client secret in Key Vault |
| Redirect URI | None |

The permission name says "Full Access", but what a user can do is still limited by their D365 security roles.

### 3.2 Connector app registration (`Finance Agent Connector`)

| Setting | Value |
|---|---|
| Account types | This organization only |
| API permissions (delegated) | `Finance Agent API` → `Finance.Read`. Grant admin consent |
| Exposed delegated scope | `access_as_user` (for on-behalf-of login) |
| Authorized client application | Azure API Connections, `fe053c5f-3692-4f14-aef2-ee34fc081cae`, for `access_as_user` |
| Credential | Client secret, entered only in the connector. Record the expiry date and an owner for rotation |
| Redirect URI | Platform **Web**: the URL the custom connector shows after it is saved |

## 4. Power Platform and Copilot Studio

### 4.1 Environment

| Item | Specification |
|---|---|
| Type | **Sandbox** environment with **Dataverse**. Not the default environment. A developer environment cannot use pay-as-you-go |
| Region | Same geography as D365 |
| Access | Limited to a security group of makers and pilot users |
| Maker credentials | **Settings → Product → Features → Control maker credential options**: allow **End-user credentials** only |
| Data policy | A policy that allows the `Finance Agent Read Only` custom connector and the chosen channel in the same group, and blocks unapproved connectors |
| ALM | One solution holding the agent and connector. A second environment is needed before any production use |

### 4.2 Licensing and capacity

Create a **standard harness** agent: the tools are three bounded reads, so the more capable harnesses are not needed. Billing differs by harness. **As built (2026-12-08):** both agents are on the Microsoft Copilot harness ([billing](../services/agent-operations.md#1-cost-and-speed)).

Choose one way to pay for Copilot Credits:

| Option | What to obtain | Note |
|---|---|---|
| **Pay-as-you-go** (suggested for the pilot) | The Azure subscription above, a billing plan in the Power Platform admin center linking it to the environment, and a security group set as **Copilot Studio authors** | No upfront commitment |
| Prepaid Copilot Credit packs | Tenant subscription, plus the free Copilot Studio user license for each maker, and credits allocated to the environment | Predictable monthly capacity; unused credits do not carry over |
| Trial | Trial license | Testing only: the agent **cannot be published** |

- Published agents on the standard harness need no special license for their users. They need a Teams license if the agent is published to Teams, and their D365 Finance license.
- The connector is a **custom (premium) connector**. The standalone Copilot Studio subscription explicitly covers premium connectors. **Author review:** have the licensing partner confirm connector coverage for the chosen option.
- Estimate credit use with the Copilot Studio agent usage estimator.

### 4.3 Roles

| Who | Role |
|---|---|
| Platform administrator | Power Platform administrator: environment, data policy, billing plan |
| Maker | Environment Maker in the pilot environment, and Copilot Studio authoring access |
| Pilot users | Access to the agent channel; **Can view** on the custom connector; each creates their own connection |

### 4.4 Custom connector settings

Import [`finance-agent.swagger.json`](../../../finance-agent/connector/finance-agent.swagger.json), then set on **Security**:

| Field | Value |
|---|---|
| Authentication type | OAuth 2.0 |
| Identity provider | Microsoft Entra ID |
| Client ID / secret | Connector app registration |
| Tenant ID | Your tenant ID |
| Resource URL | `api://<api-client-id>` |
| Scope | `api://<api-client-id>/Finance.Read` |
| Enable on-behalf-of login | True |

The host is the Function App host name.

## 5. D365 Finance

| Item | Specification |
|---|---|
| Deployment | `FCC_KFASCustomization` built and deployed. Review the [security findings](../services/security.md#findings-in-earlier-model-objects) first |
| Users | Each pilot user exists in D365, linked to the same Entra identity, with a Finance license |
| Roles | Read-only finance role **and** `Finance Agent reader`, assigned directly and restricted to the pilot company |
| Negative test user or company | A second legal entity the pilot user cannot access |

### 5.1 Prepare a test user

1. Create or identify the user in Microsoft Entra ID, in the environment's tenant, with a Finance license.
2. Import the user in D365. If **Import users** is unavailable, go to **System administration → Users → Users → New**, enter a unique user ID and name, keep the default Microsoft Entra ID **Provider** for an internal user, enter the sign-in name in **Email**, select the test company, and save. Confirm that D365 resolves the identity. If **New** is also unavailable, ask a D365 administrator.
3. After the user is saved, assign only the roles in the table above.
4. Confirm that the user can view the intended vendor invoices, cannot access other legal entities, and cannot post journals, approve payments, or change master data.

Manual creation does not bypass licensing or security requirements. Non-Entra users are not supported.

## 6. Values to hand over

Share these through a secure channel. Do **not** commit them to this repository.

| From | Value |
|---|---|
| Azure admin | Subscription, resource group, region, Function App name and host name, managed identity client ID and object ID |
| Entra admin | Tenant ID, API client ID, connector client ID, connector secret (to the maker only), consent confirmation |
| Power Platform admin | Environment name, billing option, data policy confirmation |
| D365 admin | Environment URL, pilot company, role assignment confirmation |

## 7. Request checklist

- [ ] Azure subscription, resource group, providers registered, deployer roles, budget.
- [ ] Function App, storage account, managed identity, Log Analytics, Application Insights.
- [ ] Two app registrations, federated credential, scopes, admin consent.
- [ ] Sandbox environment with Dataverse, data policy, end-user credentials only.
- [ ] Copilot Credit billing option and maker access.
- [ ] D365 deployment, users, and role assignments.
- [ ] Named owners: agent, support, finance approver, security approver, secret rotation.

## 8. Open decisions (Author review)

| Decision | Default in this document |
|---|---|
| Publish channel | Teams, pilot group only |
| Billing option | Pay-as-you-go |
| Log retention | 30 days minimum |
| Rate limiting | None for the pilot |

## 9. Sources

- [Azure Functions supported versions](https://learn.microsoft.com/azure/azure-functions/functions-versions#languages)
- [Flex Consumption plan](https://learn.microsoft.com/azure/azure-functions/flex-consumption-plan)
- [Copilot Studio licensing (standard harness)](https://learn.microsoft.com/microsoft-copilot-studio/billing-licensing)
- [Copilot Studio harnesses](https://learn.microsoft.com/microsoft-copilot-studio/harnesses-overview)
- [Set up pay-as-you-go](https://learn.microsoft.com/power-platform/admin/pay-as-you-go-set-up)
- [On-behalf-of authentication for custom connectors](https://learn.microsoft.com/microsoft-copilot-studio/advanced-custom-connector-on-behalf-of)
- [D365 service endpoint authentication](https://learn.microsoft.com/dynamics365/fin-ops-core/dev-itpro/data-entities/services-home-page#authentication)
