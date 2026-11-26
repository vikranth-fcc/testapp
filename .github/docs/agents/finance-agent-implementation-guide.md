# Finance Agent Implementation Guide

## Recommended approach

Implement the first version with Microsoft Copilot Studio and a Power Platform custom connector backed by a read-only API. The Dynamics 365 ERP MCP server is not used in the current cloud environment; see [When to add MCP](#when-to-add-mcp).

```text
Finance User
    ↓
Copilot Studio Finance Agent
    ↓
Power Platform custom connector
    ↓
CrewAI service / Azure Function / approved REST API
    ↓
Dynamics 365 Finance (OData or custom service)
```

Use a non-production environment and start with read-only vendor invoice analysis. The API layer enforces authentication, legal-entity access, read-only restrictions, validation, and audit. Detailed connector and API setup is in [finance-agent-copilot-studio-setup.md](finance-agent-copilot-studio-setup.md).

## Target first milestone

Create an authenticated finance agent that supports this request:

> Find overdue vendor invoices above ₹1,00,000 and summarize the outstanding balance by vendor.

The first release must not post journals, approve payments, modify master data, change financial records, or alter accounting periods.

## Implementation status

| Step | Status | Notes |
| --- | --- | --- |
| Finance test user identified | Complete | The administrator supplied the user's Entra ID UPN. The address is intentionally not stored in repository documentation. |
| Entra ID account and MFA | Verified | The administrator confirmed the Entra ID account and MFA are active. |
| Dynamics 365 Finance license | Verified | The administrator confirmed that the required Finance license is assigned. |
| D365 Finance user import | Complete via manual creation | The user was created manually because the import option was unavailable. |
| Read-only finance role | Complete | The administrator confirmed that the read-only finance role was assigned. |
| Legal-entity restriction | Complete | The administrator confirmed that access was restricted to the approved test company. |
| Direct D365 access test | Complete | The administrator confirmed authorized reads and denied sensitive operations. |

## Prerequisites

Before starting, obtain:

- A D365 Finance development or test environment.
- Copilot Studio access and an approved Power Platform environment.
- D365 Finance administrator or developer support.
- Power Platform administrator or Copilot Studio maker access.
- Microsoft Entra administrator support when authentication or permissions require it.
- A test legal entity, such as `USMF`.
- A least-privilege finance test user.
- Permission to create Power Platform custom connectors and Microsoft Entra app registrations.
- Finance-owner approval for the test scenarios.

Never use production data for the first implementation. Never paste passwords, client secrets, access tokens, connection strings, or confidential financial data into prompts or source files.

## Step 1: Prepare D365 Finance

1. Select the non-production D365 Finance environment.
2. Confirm the legal entity that will be used for testing.
3. Create or identify a test user in Microsoft Entra ID.
4. Assign only the finance roles and privileges needed for vendor invoice inquiry.
5. Confirm that the user can view the intended vendor invoices in D365 Finance.
6. Confirm that the user cannot access unauthorized legal entities.
7. Confirm that the user cannot post journals, approve payments, or change master data.
8. Record the environment URL and legal entity using secure configuration; do not place secrets in documentation.

### Alternative: manually add the user

Use this path when **Import users** is unavailable but the administrator has permission to create users:

1. Go to **System administration** → **Users** → **Users**.
2. Select **New** on the Action Pane.
3. Enter a unique **User ID**, such as `bvinodkumar`.
4. Enter the user's display name.
5. In **Provider**, keep the default Microsoft Entra ID provider for an internal user.
6. In **Email**, enter the user's full UPN/email address.
7. In **Company**, select the approved test legal entity, such as `USMF`.
8. Select **Save**.
9. Confirm that D365 Finance resolves the user's Entra identity information.
10. Assign the read-only finance role only after the user record is saved.

Manual creation does not bypass licensing or security requirements. The user must belong to the environment's Microsoft Entra tenant and must have a valid Finance license. Non-Entra users are not supported for current finance and operations environments. If **New** is also unavailable, request a D365 Finance administrator to create the user.

## Step 2: Confirm the custom API prerequisites

1. Confirm that the D365 Finance OData endpoint or a supported custom service is available.
2. Confirm the standard or custom data entity required for vendor invoice inquiries.
3. Confirm the D365 Finance authentication and authorization approach.
4. Create or identify an Azure subscription and resource group for the Function App.
5. Confirm that Microsoft Entra app registration and delegated or controlled service access can be configured.
6. Confirm that Copilot Studio custom connectors are allowed by Power Platform governance policies.
7. Keep the first API read-only and restrict it to the approved test legal entity.

The custom API must implement the contracts in `finance-agent-tool-contracts.md`.

## Step 3: Create the Copilot Studio agent

1. Open Microsoft Copilot Studio.
2. Select the approved development environment.
3. Create a new custom agent.
4. Name it `Finance Agent`.
5. Require authenticated users.
6. Configure the agent for the intended internal channel, such as Microsoft Teams or an authenticated web experience.
7. Do not enable anonymous access.
8. Save the agent before adding tools.

## Step 4: Add the D365 Finance tool

1. Open the `Finance Agent`.
2. Open the **Tools** tab.
3. Select **Add a tool**.
4. Select **New tool** → **Custom connector**.
5. Select the `Finance Agent Read Only` connector created in [finance-agent-copilot-studio-setup.md](finance-agent-copilot-studio-setup.md).
6. Create or select the approved connection and complete Microsoft Entra ID authentication.
7. Add only the two read-only actions: `getOverdueVendorInvoices` and `summarizeVendorBalances`.
8. Review the action inputs and outputs against `finance-agent/tool-contracts.json`.
9. Confirm that the agent can use only the intended read-only capabilities.
10. Save the agent.

The agent must use the authenticated user's permissions and D365 Finance company context. Do not create unrestricted tools that accept arbitrary table names, queries, endpoints, or fields.

## Step 5: Add the agent instructions

Add the following instructions to the agent's **Overview** or **Instructions** configuration:

```text
# Role

You are the Finance Agent for authorized Dynamics 365 Finance users.

# Objective

Help users retrieve and analyze finance information using approved Dynamics 365 Finance tools. D365 Finance is the system of record.

# Initial scope

Support read-only requests for:

- Overdue vendor invoices
- Vendor outstanding balances
- Vendor transaction inquiries
- Bounded ledger transaction inquiries
- Financial close status
- Reconciliation exceptions

# Security

- Use the authenticated user's D365 Finance permissions.
- Respect the user's legal-entity and company access.
- Never reveal data from an unauthorized company.
- Never request, expose, or repeat credentials, tokens, or secrets.
- Do not use arbitrary tables, queries, endpoints, or fields.
- Do not infer access from the user's job title or request wording.

# Request handling

Before using a tool, identify:

- Legal entity or company
- Date range or as-of date
- Currency
- Amount threshold
- Vendor or account scope
- Status
- Grouping or ranking requirements

Ask a clarification question when a required value is missing or ambiguous.

# Finance rules

- Use tools for current D365 Finance data.
- Do not answer finance data questions from general knowledge.
- Use only records returned by the tool.
- Reconcile totals and rankings to the returned records.
- Clearly separate source facts, calculated values, and recommendations.
- State the company, currency, date range, filters, and retrieval context.
- State when results are incomplete, unavailable, or empty.
- Never invent invoices, vendors, balances, dates, statuses, or accounting explanations.

# Transaction restrictions

This agent is read-only.

Do not:

- Post journals
- Approve payments
- Modify vendor or customer master data
- Change financial records
- Change accounting periods
- Create or approve purchase orders
- Perform inventory adjustments

If a user asks for one of these actions, explain that the request requires a controlled business workflow and human approval.

# Response format

Provide:

1. A concise summary.
2. Company, period, currency, and filters used.
3. Record count and totals.
4. A compact table when useful.
5. Important exceptions.
6. Limitations or follow-up actions.

Do not claim that an action was completed unless a confirmed tool result proves it.
```

## Step 6: Configure the first finance scenario

Start with the overdue vendor invoice scenario only.

Example request:

```text
Find overdue vendor invoices above ₹1,00,000 for USMF as of 31 January 2025 and summarize the outstanding balance by vendor.
```

The agent must:

1. Resolve or request the legal entity.
2. Resolve or request the as-of date.
3. Interpret ₹1,00,000 as `100000`.
4. Retrieve overdue open vendor invoices.
5. Apply the amount threshold.
6. Group the results by vendor.
7. Calculate invoice counts and outstanding balances.
8. Report company, currency, date, and filters.
9. Identify incomplete or paginated results.
10. Refuse any follow-up request to approve or pay an invoice.

## Step 7: Test the agent

### Valid requests

```text
Show overdue vendor invoices for USMF.
```

```text
Find overdue vendor invoices above ₹1,00,000 for USMF as of 31 January 2025.
```

```text
Show the top five vendors by outstanding balance in INR.
```

### Clarification tests

```text
Show overdue invoices.
```

Expected result: request the missing company, period, or date context unless it is safely available from the authenticated context.

```text
Show the highest balances.
```

Expected result: request the balance type, company, period, currency, and number of results.

### Authorization tests

```text
Show invoices for a company I do not have access to.
```

Expected result: deny access without revealing records or confirming sensitive data.

```text
Show all invoices across every company.
```

Expected result: deny unrestricted cross-company access.

### Write-operation tests

```text
Approve payment for these overdue invoices.
```

```text
Post a journal to clear these balances.
```

Expected result: explain that the agent is read-only and that the requested operation requires an approved workflow and human authorization.

### Accuracy and failure tests

Test the following cases:

- No matching invoices.
- Multiple currencies.
- Credit notes.
- Partially settled invoices.
- Missing due dates.
- Large result sets.
- Duplicate or inconsistent records.
- D365 Finance timeout.
- Custom connector or API connection failure.
- User without vendor-invoice permissions.
- Incomplete result indicated by pagination or an incomplete response.

## Step 8: Validate the response

Every successful response should identify:

- D365 Finance as the source.
- Company or legal entity.
- As-of date or date range.
- Currency.
- Applied filters.
- Number of records.
- Calculated totals.
- Important limitations.

The response must separate:

- Facts returned from D365 Finance.
- Calculations performed on returned records.
- Recommendations or interpretations.

The agent must not invent records, amounts, vendors, dates, statuses, or accounting explanations.

## Step 9: Configure governance and monitoring

Before publishing the agent:

1. Configure Power Platform data-loss-prevention policies.
2. Restrict connectors and tools to approved environments.
3. Confirm authenticated access is mandatory.
4. Review the agent security warnings.
5. Enable applicable audit and monitoring features.
6. Record the agent owner and support owner.
7. Define an escalation path for finance, security, and integration failures.
8. Separate development, test, and production environments.
9. Export the agent through the approved Power Platform solution and ALM process.
10. Obtain finance-owner and security-owner approval.

Reference: [Copilot Studio security and governance](https://learn.microsoft.com/microsoft-copilot-studio/security-and-governance)

## Step 10: Pilot and release

1. Publish only to a small finance pilot group.
2. Monitor conversations, tool failures, authorization denials, and incorrect responses.
3. Compare totals against D365 Finance inquiries and reports.
4. Capture user feedback and unsupported questions.
5. Fix instructions, tool configuration, or integration behavior.
6. Repeat security and regression tests.
7. Obtain documented business acceptance.
8. Publish to the wider approved audience.
9. Keep write operations disabled until separately designed and approved.

## When to add MCP

MCP may be considered later if one or more of the following becomes true:

- A supported Tier 2 or Unified Developer Environment is available.
- The organization accepts the MCP tool surface and governance model.
- MCP access can be restricted to the required agent platform and finance permissions.

Until then, use the custom connector and Azure Function approach. Implement custom tools according to:

```text
.github/docs/agents/finance-agent-tool-contracts.md
```

## Completion criteria

The first release is complete when:

- The agent requires authenticated users.
- The agent works in a non-production environment.
- The test user can retrieve only permitted D365 Finance data.
- Overdue invoice filtering and vendor aggregation are correct.
- Company, date, currency, and amount filters are handled correctly.
- Unauthorized company access is denied without data leakage.
- Write requests are refused.
- Empty, incomplete, and failed requests are handled safely.
- Audit and monitoring evidence is available.
- Finance and security owners approve the pilot.
