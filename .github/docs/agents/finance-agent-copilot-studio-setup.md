# Copilot Studio setup for the current cloud environment

This setup intentionally does not use Dynamics 365 ERP MCP. The supported first implementation path is:

```text
Authenticated finance user
        ↓
Copilot Studio Finance Agent
        ↓
Power Platform custom connector
        ↓
CrewAI service/API
        ↓
Azure Function or approved REST API
        ↓
D365 Finance OData/custom service
```

Use the CrewAI service for finance-specific orchestration. The API layer must enforce authentication, legal-entity access, read-only restrictions, validation, and audit requirements.

## Prerequisites

- A non-production D365 Finance environment.
- An approved test legal entity, such as `USMF`.
- A least-privilege Finance test user with read-only vendor invoice access.
- An Azure subscription and resource group.
- A CrewAI service or approved REST API implementing the contracts in [`finance-agent/tool-contracts.json`](../../../finance-agent/tool-contracts.json).
- Microsoft Entra app registrations and OAuth configuration approved by the identity administrator.
- An approved Power Platform environment where custom connectors are allowed.
- The API's OpenAPI definition or equivalent connector action definitions.

Do not place secrets, tokens, connection strings, environment URLs, or financial data in repository documentation.

## 1. Create the CrewAI/API backend

The API must expose only bounded read-only operations for the first release:

- `getOverdueVendorInvoices`
- `summarizeVendorBalances`

The backend must authenticate the caller, enforce D365 Finance permissions and legal-entity access, reject wildcard companies and arbitrary queries, validate all request limits, return correlation and source metadata, and produce structured safe errors.

Map the API to a confirmed D365 Finance data entity, OData endpoint, or supported custom service. Do not use direct SQL.

## 2. Secure the API

1. Register the API in Microsoft Entra ID as a single-tenant application.
2. Expose only the required delegated scope(s).
3. Validate issuer, audience, tenant, scope, and user identity in the API.
4. Configure the approved D365 Finance authentication approach.
5. Store secrets in Azure Key Vault or use managed identity.
6. Configure timeout, retry, correlation, audit, and monitoring behavior.
7. Test authorization for the approved and unauthorized companies.

## 3. Create the custom connector

1. Sign in to `make.powerapps.com`.
2. Select the approved Power Platform environment.
3. Open **More** → **Discover all** → **Data** → **Custom connectors**.
4. Select **New custom connector**.
5. Import the approved OpenAPI definition or create the connector from blank.
6. Name it `Finance Agent Read Only`.
7. Configure the approved API host and base URL.
8. Add only the two read-only actions.
9. Configure OAuth 2.0 with Microsoft Entra ID according to the approved design.
10. Configure request and response schemas from [`finance-agent/tool-contracts.json`](../../../finance-agent/tool-contracts.json).
11. Save and test with a non-production connection.

The connector must not expose arbitrary URL paths, query strings, OData filters, table names, field names, or unrestricted company parameters.

## 4. Create the Copilot Studio agent

1. Open [Copilot Studio](https://copilotstudio.microsoft.com/).
2. Select the approved Power Platform environment.
3. Create a custom agent named `Finance Agent`.
4. Require an authenticated channel or authenticated web experience.
5. Do not enable anonymous access.
6. Save the agent.
7. Add the contents of `finance-agent-instructions.md` to the agent instructions.

## 5. Add the custom connector

1. Open the agent's **Tools** page.
2. Select **Add a tool**.
3. Select **New tool** → **Custom connector**.
4. Select `Finance Agent Read Only`.
5. Create or select the approved connection.
6. Add the two read-only actions.
7. Review the action inputs and outputs.
8. Save the tool configuration.

Do not use maker credentials to bypass D365 Finance security.

## 6. Validate and publish

Test authorized reads, missing context, unauthorized companies, empty results, pagination, timeouts, connector failures, and write-operation requests. Apply DLP policies, enable monitoring, use the approved ALM process, and publish only to a finance pilot group after Finance and Security approval.
