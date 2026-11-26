# D365 F&O AI Agent Architecture

## Context

```mermaid
flowchart LR
    User[Business User] --> Agent[AI Agent\nCopilot Studio / Azure AI]
    Agent --> Tools[Approved Agent Tools\nCustom Connector]
    Tools --> Integration[Integration Layer\nAzure Functions / OData / APIs]
    Integration --> FNO[D365 Finance & Operations]
    FNO --> Data[(ERP Business Data)]
    FNO --> Events[Business Events]
    Events --> Integration
    Agent --> Audit[Audit, Monitoring & Tracing]
    Integration --> Audit
```

## Responsibilities by layer

### D365 F&O

D365 F&O owns vendor, customer, invoice, order, inventory, product, journal, financial, and master data. It remains responsible for authorization, validation, transaction processing, and business rules.

### Integration layer

Use supported OData data entities, REST APIs, custom services, Business Events, Azure Functions, Logic Apps, or Power Automate. This layer owns contracts, transformation, orchestration, retries, throttling, idempotency, reconciliation, and failure handling.

### AI agent layer

The agent interprets natural-language intent, selects an approved tool, supplies validated parameters, and explains the returned result. It must not directly access the database or construct unsupported operations.

For the current Cloud Hosted Environment, expose finance operations through a Power Platform custom connector backed by Azure Functions. The Dynamics 365 ERP MCP server is an optional future integration for supported Tier 2 or Unified Developer Environments and is not required for the initial implementation.

### Response and operations

Responses must be grounded in tool results. Audit and monitoring must capture the user, request, tool, endpoint, correlation ID, outcome, and approval state without exposing secrets or unnecessary sensitive data.

## Request flow

1. Authenticate the user and resolve role, company, and legal-entity context.
2. Classify the request as read-only, recommendation, or business action.
3. Ask for missing or ambiguous filters.
4. Select an approved tool and validate its parameters.
5. Invoke the integration layer.
6. Let D365 F&O enforce authorization and business logic.
7. Aggregate and analyze the returned records.
8. Present facts, calculations, and recommendations separately.
9. Require confirmation and approval for controlled actions.
10. Record the request and outcome for audit and support.

## Component design requirements

For each component document:

- Purpose and owner
- Dependencies and interfaces
- Data exchanged
- Authentication and security boundary
- Failure scenarios and recovery
- Monitoring and alerting
- Deployment and rollback considerations

## Architectural constraints

- Prefer standard D365 F&O functionality and supported extensions.
- Do not use direct SQL, unsupported APIs, or database access.
- Keep D365 business logic in D365 F&O.
- Use typed custom APIs and tools for the current Cloud Hosted Environment.
- Start with read-only capabilities.
- Use small, restartable, idempotent integration operations.
- Keep sensitive transactions behind explicit approval workflows.
- Record unknown or unimplemented components rather than inventing implementation evidence.
