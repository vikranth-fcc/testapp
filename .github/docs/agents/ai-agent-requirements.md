# D365 F&O AI Agent Requirements

## Objective

Provide authorized D365 Finance & Operations users with a natural-language interface for retrieving, analyzing, and safely acting on ERP information. D365 F&O remains the system of record; the agent is an assisting layer and must not bypass ERP security, business logic, or approval controls.

## Users

- Finance managers
- Procurement managers
- Warehouse and inventory managers
- Sales managers
- Data governance teams
- D365 F&O administrators and technical consultants

## Functional requirements

### Natural-language requests

The agent must understand requests such as:

- “Show me all overdue vendor invoices.”
- “Find overdue vendor invoices above ₹1,00,000.”
- “Identify the top five vendors with the highest outstanding balances.”
- “Which products are below their minimum stock levels?”
- “Find purchase orders past their expected delivery date.”

It must identify the business process, entities, fields, filters, date range, company, currency, grouping, sorting, and requested action. It must ask a clarification question when required information is missing or ambiguous.

### Authorized retrieval and analysis

- Retrieve data only through approved OData entities, REST APIs, custom services, business events, or approved Azure integration workflows.
- Apply the requesting user's permissions, company/legal-entity context, and field-level restrictions.
- Filter, group, total, rank, and summarize the returned records.
- Include the criteria, date range, company, currency, and record references when available.
- Distinguish D365 F&O facts from calculations and AI-generated recommendations.
- State when no records are found, data is incomplete, or a requested field is unavailable.

### Initial business scenarios

#### Finance

- Identify overdue vendor invoices.
- Filter invoices by amount or due date.
- Summarize outstanding balances by vendor.
- Rank vendors by outstanding balance.
- Analyze expense trends and highlight unusual patterns for review.

#### Inventory

- Identify products below minimum stock levels.
- Check inventory availability.
- Highlight slow-moving products and stock discrepancies.
- Prepare replenishment recommendations for review.

#### Procurement

- Identify delayed purchase orders.
- Summarize delayed orders by vendor.
- Monitor vendor delivery performance.
- Summarize pending purchase requisitions and bottlenecks.
- Compare vendors using approved data.

#### Sales

- Track pending sales orders.
- Identify delayed deliveries and fulfillment issues.
- Summarize order status by customer.
- Provide sales performance summaries.

#### Data governance

- Identify incomplete master data.
- Highlight possible duplicates for review.
- Summarize validation failures and data-quality issues.

### Business actions

Read-only scenarios are the initial scope. Any future write operation must:

- Invoke an approved D365 F&O business operation.
- Enforce D365 F&O validations and permissions.
- Require explicit user confirmation.
- Use human approval for journal posting, payment approval, master-data changes, purchase-order approval, and inventory adjustments.
- Be fully audited and recoverable where applicable.

## Non-functional requirements

- Authenticate with Microsoft Entra ID and OAuth 2.0.
- Enforce least privilege and role-based access.
- Prevent cross-company or unauthorized data access.
- Use retries, timeouts, correlation IDs, monitoring, and actionable error handling.
- Support pagination, aggregation, and bounded result sets.
- Log user identity, request, selected tool, endpoint, status, errors, and approvals without logging secrets or unnecessary sensitive data.
- Ground responses in current D365 F&O results; the agent must never invent business records or unsupported assumptions.
- Keep agent instructions, tool contracts, integration workflows, D365 business logic, and security configuration separable and maintainable.

## Acceptance criteria

1. An authorized finance user can retrieve overdue invoices within their permitted company.
2. Amount, date, status, and vendor filters are applied correctly.
3. Totals and rankings reconcile to the returned D365 F&O records.
4. An unauthorized user or company receives a safe denial without data leakage.
5. Ambiguous requests produce a clarification question.
6. Empty results and integration failures produce clear responses.
7. Sensitive write operations cannot execute without confirmation and required approval.
8. Requests and tool invocations are traceable through audit and correlation records.
9. Responses identify their source context and do not fabricate data.
