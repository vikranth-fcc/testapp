# Finance Agent: API setup (production option)

> Status: **Not deployed**, 2026-12-01. No Azure subscription is available today.

Custom connector and Azure Function path. It does not use Dynamics 365 ERP MCP ([when to add it](testing-and-release.md#when-to-add-mcp)). For testing without Azure, use the [direct setup](direct-setup.md).

```text
Authenticated finance user
        ↓
Copilot Studio Finance Agent
        ↓
Power Platform custom connector
        ↓
Azure Function (finance-agent/api)
        ↓  on-behalf-of the same user
D365 Finance custom service (FCC_FinanceAgentServiceGroup)
```

## Prerequisites

Order resources, licenses, and permissions using the [environment requirements](environment-requirements.md).

- A non-production D365 Finance environment.
- An approved test legal entity, such as `USMF`.
- A least-privilege Finance test user ([how to prepare one](environment-requirements.md#51-prepare-a-test-user)).
- D365 Finance developer or administrator, Power Platform maker, and Entra administrator support.
- Finance-owner approval for the test scenarios.
- An Azure subscription and resource group.
- Microsoft Entra app registrations and OAuth configuration approved by the identity administrator.
- An approved Power Platform environment where custom connectors are allowed.

Do not place secrets, tokens, connection strings, environment URLs, or financial data in repository documentation.

## 1. Deploy the D365 service and API

1. Build `testapp.sln` in Visual Studio and deploy the model (see [deployment-guide.md](../deployment-guide.md#3-x-model-fcc_kfascustomization)). Then synchronize the database so that the new role can be assigned.
2. In D365, assign the **Finance Agent reader** role to the test user and restrict it to the approved legal entity. Assign it directly, not through another role.
3. Run `dotnet test` and publish the Functions app (see the [README](../README.md#building-and-testing-the-api)).
4. Create a Flex Consumption Function App (.NET 10 isolated worker, Functions v4), deploy the publish output, require HTTPS, and connect Application Insights.
5. Add the settings listed in [configuration.md](../configuration.md#3-azure--api-not-deployed). The app does not start if a required one is missing.

## 2. Secure the API

1. Register the API in Microsoft Entra ID as a single-tenant application with `requestedAccessTokenVersion` set to `2`.
2. Expose one delegated scope, `Finance.Read`.
3. Add the delegated **Microsoft Dynamics ERP** permission `CustomService.FullAccess` and have an administrator consent.
4. Give the app a credential: a user-assigned managed identity as a federated credential (preferred), or a client secret in Key Vault.
5. Test an approved and an unapproved company.

## 3. Create the custom connector

1. Sign in to `make.powerapps.com`.
2. Select the approved Power Platform environment.
3. Open **More** → **Discover all** → **Data** → **Custom connectors**.
4. Select **New custom connector**.
5. Import `finance-agent/connector/finance-agent.swagger.json`.
6. Replace `REPLACE-WITH-API-HOST`, `REPLACE-WITH-TENANT-ID`, and `REPLACE-WITH-API-CLIENT-ID` in the connector settings. Do not commit the real values.
7. On **Security**, choose OAuth 2.0 with Microsoft Entra ID, using a separate client app registration that is permitted to request `Finance.Read`. Set the resource to the API application, turn on on-behalf-of login, and register the redirect URL the connector shows (see [the connector registration](environment-requirements.md#32-connector-app-registration-finance-agent-connector)).
8. Save, create a per-user connection, and test all three actions against non-production.

The connector must not expose arbitrary URL paths, query strings, OData filters, table names, field names, or unrestricted company parameters.

## 4. Create the Copilot Studio agent

1. Open [Copilot Studio](https://copilotstudio.microsoft.com/).
2. Select the approved Power Platform environment.
3. Create a custom agent named `Finance Agent` on the **standard harness**.
4. Require an authenticated channel or authenticated web experience.
5. Do not enable anonymous access.
6. Save the agent.
7. Paste the [shared block](instructions.md#1-shared-block) and then the [API path block](instructions.md#2a-api-path-block) into the agent instructions.

## 5. Add the custom connector

1. Open the agent's **Tools** page.
2. Select **Add a tool**.
3. Select **New tool** → **Custom connector**.
4. Select `Finance Agent Read Only`.
5. Create or select the approved connection.
6. Add only the three read-only actions: `getOverdueVendorInvoices`, `summarizeVendorBalances`, and `summarizeVendorAging`.
7. Review the action inputs and outputs against [`tool-contracts.json`](../../../finance-agent/tool-contracts.json).
8. Save the tool configuration.

Do not use maker credentials to bypass D365 Finance security.

## 6. Validate and publish

Follow [testing and release](testing-and-release.md). Publish only to a finance pilot group after Finance and Security approval.
