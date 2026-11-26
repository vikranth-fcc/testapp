# D365 F&O AI Agent Implementation Prompt

Use this prompt when designing or implementing the solution:

> Design and implement an enterprise-grade AI Agent integration for Microsoft Dynamics 365 Finance & Operations.
>
> Enable authorized business users to use natural language to retrieve and analyze D365 F&O information. The agent must understand intent, identify entities and filters, ask clarification questions when necessary, invoke only approved integration tools, retrieve authorized data, and provide concise business-friendly responses.
>
> Treat D365 F&O as the system of record. Use supported OData data entities, REST APIs, custom services, Business Events, Azure Functions, Azure Logic Apps, Power Automate, or other approved integration components. Do not access the D365 F&O database directly or bypass D365 F&O security, validations, workflows, or business logic.
>
> Initially support read-only finance, inventory, procurement, sales-order, and data-governance scenarios. Include overdue vendor invoices, outstanding-balance analysis, low-stock products, delayed purchase orders, delayed sales deliveries, and incomplete or duplicate master data.
>
> Use Microsoft Entra ID, OAuth 2.0, role-based access control, least privilege, company/legal-entity filtering, audit logging, monitoring, correlation IDs, retries, timeouts, pagination, and safe error handling.
>
> Clearly distinguish facts returned by D365 F&O, calculations performed on returned records, and AI-generated recommendations. Never invent business data or make unsupported assumptions. Explain empty results, unavailable fields, incomplete data, authorization failures, and integration failures safely.
>
> Any future write operation must use an approved D365 F&O business operation, enforce application validations and permissions, require explicit confirmation, and require human approval for sensitive actions such as journal posting, payment approval, master-data changes, purchase-order approval, and inventory adjustments.
>
> Produce the architecture, component responsibilities, agent tools and contracts, required D365 F&O entities or services, authentication and authorization design, conversation flows, error strategy, audit and monitoring design, sample requests and responses, test plan, acceptance criteria, deployment plan, rollback plan, and known limitations. Prefer standard functionality and supported extensions, and document missing implementation evidence instead of inventing components.
