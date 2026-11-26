# D365 F&O AI Agent Integration and Security

## Integration patterns

Select the simplest supported pattern for each scenario:

- **OData and Data Entities:** Query approved business data and support constrained CRUD where appropriate.
- **REST APIs and Custom Services:** Execute business operations that require D365 application logic.
- **Business Events:** Notify external workflows when configured ERP events occur.
- **Azure Functions:** Implement focused transformation, validation, or background processing.
- **Azure Logic Apps and Power Automate:** Orchestrate connectors, notifications, approvals, and workflows.

The integration contract must define request and response schemas, ownership, authentication, authorization, legal-entity behavior, pagination, throttling, timeout, retry, idempotency, error codes, and reconciliation.

## Security requirements

- Use Microsoft Entra ID and OAuth 2.0.
- Use managed identities or service principals with least privilege for non-interactive calls.
- Propagate or validate the requesting user's identity and D365 F&O permissions.
- Enforce company/legal-entity and role boundaries on every request.
- Never expose tokens, credentials, payment data, or unnecessary personal data in prompts or logs.
- Deny unsupported tools and operations by default.
- Keep secrets in an approved secret-management service.
- Apply network, API, and environment controls appropriate to enterprise data.

## Agent tool rules

Each tool must have:

- A single, clearly defined business purpose.
- A strict input schema with allowed filters and limits.
- An explicit read-only or write classification.
- An output schema containing source context and correlation data.
- Authorization checks and safe error behavior.
- Pagination or aggregation for large result sets.
- No arbitrary endpoint, query, table, or field selection supplied by the model.

## Sensitive operations

Journal posting, payment approval, master-data changes, purchase-order approval, and inventory adjustments require an approved D365 operation, explicit user confirmation, authorization, business validation, and human approval where policy requires it. The agent must not imply that a recommendation or draft has been executed.

## Reliability and observability

Implement:

- Correlation IDs across agent, integration, and D365 requests.
- Bounded retries for transient failures.
- Timeouts and circuit protection where supported.
- Idempotency keys for retried operations.
- Dead-letter or exception handling for failed asynchronous messages.
- Alerts for authentication failures, authorization denials, repeated errors, latency, and reconciliation mismatches.
- Audit records for requests, tool selection, endpoint invocation, result status, confirmations, approvals, and business actions.

## Data and response controls

The agent must:

- Use only current data returned by approved tools.
- Identify the company, currency, date range, and applied filters.
- Separate source records, calculated totals, and recommendations.
- State when information is unavailable or incomplete.
- Never invent records, amounts, statuses, dates, or business explanations.
- Avoid returning data beyond the user's authorization.
