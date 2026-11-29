# Finance Agent Implementation Artifacts

Source-controlled implementation artifacts for the first read-only Finance Agent milestone.

## Scope

The initial scenario is:

> Find overdue vendor invoices above ₹1,00,000 and summarize the outstanding balance by vendor.

The agent must run against a non-production Dynamics 365 Finance environment and use the authenticated user's permissions and legal-entity context.

## Related artifacts

- `finance-agent-instructions.md` — instructions to configure in Copilot Studio.
- `finance-agent-copilot-studio-setup.md` — setup steps for the current cloud environment using a custom connector and Azure Function or approved REST API.
- [`finance-agent/tool-contracts.json`](../../../finance-agent/tool-contracts.json) — typed, bounded contracts for the initial read-only tools.
- [`finance-agent/connector/finance-agent.swagger.json`](../../../finance-agent/connector/finance-agent.swagger.json) — custom connector definition.
- [`finance-agent-capabilities.md`](finance-agent-capabilities.md) — capability status and open decisions.
- `finance-agent/api/` — Azure Functions API, core library, and tests.
- `FCC_FinanceAgent*` X++ objects under `metadata/`, referenced by `testapp/testapp.rnrproj` (see [data-model.md](../data-model.md#1-custom-objects)).

## Configuration sequence

1. Implement the bounded read-only API described in `finance-agent-copilot-studio-setup.md`.
2. Create and secure the Power Platform custom connector for that API.
3. Create an authenticated custom agent named `Finance Agent` in the approved Copilot Studio environment.
4. Add the instructions from `finance-agent-instructions.md`.
5. Add only the custom connector's approved read-only actions.
6. Map the action inputs and outputs to [`finance-agent/tool-contracts.json`](../../../finance-agent/tool-contracts.json).
7. Restrict execution to the approved test legal entity and test user.
8. Run the valid, clarification, authorization, write-operation, and failure tests in `finance-agent-implementation-guide.md`.

No credentials, tokens, environment URLs, or financial data belong in repository documentation.

## Current limitations

The code is not deployed. The repository holds no Copilot Studio export. The Function App, app registrations, connector, and agent must be created in the approved environments before the tools can return live data. The Dynamics 365 ERP MCP path is intentionally not used for the current cloud environment.
