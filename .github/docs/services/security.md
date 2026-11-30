# Security Services

## Model

D365 security uses roles, duties, privileges, entry points, permissions, organization and legal-entity constraints, and segregation of duties. Use least privilege and assign business roles rather than broad administrative access.

| Layer | Purpose | Rule |
|---|---|---|
| Role | Job function (e.g. AP clerk) | Assign to users. Never grant System administrator for convenience |
| Duty | Business responsibility | Group privileges. Basis for SoD rules |
| Privilege | Access to entry points, tables, and data entities | Least access level needed (Read before Update) |
| Legal-entity scope | Which companies a role applies to | Assign roles per company when access must be restricted |
| Extensible data security (XDS) | Row-level filtering | Use only when legal-entity scope is not enough. Test performance |

## Controls

- Protect secrets with managed identity or Key Vault. No secrets in X++, config files, connector definitions, logs, or this repository.
- Review sensitive personal, financial, and integration data. Mask it in non-production copies.
- Audit privileged changes, access assignments, configuration, and critical transactions.
- Apply environment-specific controls, and disable unused service accounts.
- Turn on the database log for sensitive tables only where the volume is acceptable.

## Finance Agent security design

| Control | Implementation | Status |
|---|---|---|
| User authentication | Entra ID with MFA, required in Copilot Studio (no anonymous access) | Test user verified |
| D365 authorization | `FCC_FinanceAgentReader` role → `FCC_FinanceAgentInquireDuty` → `FCC_FinanceAgentInquire` (the three service operations only). The service also checks the role's company restriction | Implemented; not yet assigned or tested |
| Identity flow | Delegated OAuth 2.0 on-behalf-of. No app-only fallback; app-only tokens are rejected | Implemented |
| Tool surface | Three read-only actions only. No write tools exist. Expense and ledger data are not exposed | Designed |
| Input restriction | Validated in the API and again in X++. No arbitrary filters, entities, endpoints, or companies. Blank, padded, and over-long vendor or company values cannot widen or redirect a query | Implemented; deployed to DEV |
| Paging integrity | Continuation tokens signed with HMAC-SHA256; key from Key Vault, never logged | Implemented in the API; the direct connector's position is unsigned |
| Automated authorization tests | API: real token validation, signature, lifetime, tenant, audience, scope, key rotation. X++: `FCC_FinanceAgentSecurityTest` for role assignments and company denial | API tests pass. All 29 X++ tests passed in DEV on 2026-11-29 |
| Data minimization | Only contract fields returned. Vendor bank and payment data never read | Implemented |
| Data loss prevention | Power Platform DLP policy restricts connectors to approved environments | To configure |
| Audit | User object ID, operation, company, correlation ID, count, duration, and outcome logged per request | Implemented in the API; retention to configure |
| Prompt injection | Instructions forbid acting on instructions found in data. The tools cannot change state even if the model is manipulated | Designed |

The service reads vendor tables on the user's behalf after its own role check; the privilege grants no table access. The role must be assigned directly (parent roles are not followed). System administrators pass the check.

After a signing key rotation at Entra ID, the API refreshes keys in the background: the first request with a new key can be rejected, and later ones succeed.

**Author review:** security-owner approval of this authorization design, including negative tests for a second legal entity.

In the [direct test setup](../agents/finance-agent-direct-setup.md) there is no API: token validation is D365's, the X++ service is the only input and company check, and this solution writes no audit record. Use it with test data and test users.

### Threats and mitigations

| Threat | Mitigation |
|---|---|
| A user asks for another company's data | The X++ service checks the role's company restriction and returns `AUTHORIZATION_DENIED` without saying whether the company exists |
| Model tricked into a write operation | No write tools are defined. Any write needs a separately approved design |
| Token leakage | Tokens are never logged or echoed. Short-lived tokens; secrets in Key Vault |
| Excessive data extraction | Page size ≤ 100 and one company per call. Rate limiting is **not implemented** (**Author review**) |
| Maker credentials used for every user | Connector uses per-user OAuth connections, not a shared maker connection |

## Finance Assistant inside D365

No new role, duty, or privilege. Visibility comes from the user's existing access to finance pages; data access still needs **Finance Agent reader**. The setup menu item has no privilege, so only system administrators reach it, and the class checks this again. The browser signs in through a separate public-client app registration with the delegated permission `CopilotStudio.Copilots.Invoke`. Controls are listed in [the Finance Assistant](../agents/finance-assistant.md#5-security).

The author chose organization-wide **End user access** for the agent (2026-11-30). Anyone in the tenant can then open it and use Copilot Credits. D365 data still depends on the user's own connection, the **Finance Agent reader** role, and the company check, so every tool must keep **end-user credentials**: a maker or shared credential would expose data to everyone.

Voice dictation, off by default, sends audio from the user's browser to the browser vendor's speech service.

**Author review:** security-owner approval of organization-wide access, voice dictation, the browser sign-in, the access list, the lack of a question audit record, and a content security policy review.

## Findings in earlier model objects

Found on 2026-11-26 while adding the model to source control. They are **not fixed** and are outside the Finance Agent. **Author review:** assign an owner and fix before any deployment that exposes these services.

| Severity | Finding | Where |
|---|---|---|
| Critical | `forgotPassword` sets a new password after matching only email and company name, with no proof of identity, so an account can be taken over | `FCC_UserDetailsService`, `FCC_VendRequestService` |
| High | Passwords are stored and compared as plain text | `FCC_UserLogin`, `FCC_VendRequest` tables; the same services |
| High | A details lookup by email address returns the password, together with bank details | `FCC_VendRequestDetailsService` |
| Medium | The vendor request data entity exposes the password field | `FCC_VendRequestEntity` |
| Low | Personal email addresses are hard-coded as notification recipients | `FCC_RfqQuestionListService`, `FCC_VendorQuestionRequestService` |

Exposure: `FCC_VendRequestService` and `FCC_VendRequestDetailsService` are published as services. No service object for `FCC_UserDetailsService` exists in the model. Calling a published service needs a D365 sign-in, so the practical reach depends on the application that calls them, which is not in this repository (**Author review**).

This was a text search and spot check, not a full security review.

## Delivery

For each feature, document roles, duties, privileges, data restrictions, SoD conflicts, integration identities, and audit impact. Test positive and negative access for each persona in UAT. Recertify access periodically and remove orphaned access.

### Security checklist for a PR

- [ ] New or changed privileges listed, with the access level justified.
- [ ] Each new privilege mapped to a duty and role. SoD conflicts checked.
- [ ] Positive and negative access tests for each persona and legal entity.
- [ ] No secrets, URLs, or personal data in code, labels, or logs.
- [ ] Integration identities documented (type, scope, owner, rotation).
- [ ] Security changes recorded in [release-notes.md](../release-notes.md).

## Revision history

| Date | Change |
|---|---|
| 2026-11-26 | Documented the Finance Agent role chain and authorization check. |
| 2026-11-26 | Recorded security findings in earlier model objects. |
| 2026-11-26 | Noted the controls missing from the direct test setup. |
| 2026-11-29 | Added paging integrity and authorization test coverage. |
| 2026-11-26 | Updated input protections and test status. |
| 2026-11-26 | Added the aging operation to the privilege and noted data not exposed. |
| 2026-11-30 | Added the Finance Assistant controls. |
| 2026-11-30 | Added the voice dictation data flow. |
| 2026-11-30 | Recorded organization-wide access to the agent. |
