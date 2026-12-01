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

Role chain: `FCC_FinanceAgentReader` → `FCC_FinanceAgentInquireDuty` → `FCC_FinanceAgentInquire` (the three service operations) and `FCC_FinPayablesInquire` (the [catalogued query](#finance-intelligence-query)).

### Current path: direct connector (development)

| Control | Implementation | Status |
|---|---|---|
| User authentication | Entra ID, required in Copilot Studio (no anonymous access); D365 validates the token | In use; test user has MFA |
| Connector credential | Managed identity federated credential; no client secret | In use |
| D365 authorization | The service checks the role assignment and its company restriction | Assigned to the test user for `USMF`; denial of another company tested |
| Identity flow | Delegated: calls run as the signed-in user | In use |
| Tool surface | Three read-only actions. No write tools. Expense and ledger data are not exposed | In use |
| Input restriction | Validated in X++. No arbitrary filters, entities, endpoints, or companies. Blank, padded, and over-long vendor or company values cannot widen or redirect a query | Deployed |
| Data minimization | Only contract fields returned. Vendor bank and payment data never read | Implemented |
| Paging integrity | `afterRecId` is unsigned: a changed value is not detected | **Gap** |
| Audit | This solution writes no audit record | **Gap** |
| Data loss prevention | Power Platform data policy | To configure |
| Prompt injection | Instructions forbid acting on instructions found in data. The tools cannot change state | Instructions updated; retest open |

Use this path with test data and test users. The agent, connectors, app registrations, users, and connections are listed in the [configuration inventory](../configuration.md#inventory-agents-connectors-apps-and-users).

### API path (built, not deployed)

| Control | Implementation |
|---|---|
| Token checks | RS256 signature, issuer, audience, tenant, lifetime, delegated scope; app-only tokens rejected |
| Identity flow | OAuth 2.0 on-behalf-of, no app-only fallback |
| Input restriction | Validated in the API and again in X++ |
| Paging integrity | Continuation tokens signed with HMAC-SHA256; key from Key Vault, never logged |
| Audit | User object ID, operation, company, correlation ID, count, duration, and outcome. Retention to configure |
| Key rotation | After an Entra signing key rotation the first request with a new key can be rejected while keys refresh in the background |

### Test evidence and limits

`FCC_FinanceAgentSecurityTest`: 29 tests passed in DEV (2026-11-30, in the 45 of 45 run). API tests, including token validation: 176 of 176 passed (2026-12-01).

The service reads vendor tables on the user's behalf after its own role check; the privilege grants no table access. The role must be assigned directly (parent roles are not followed). System administrators pass the check.

**Author review:** security-owner approval of this authorization design.

### Threats and mitigations

| Threat | Mitigation |
|---|---|
| A user asks for another company's data | The X++ service checks the role's company restriction and returns `AUTHORIZATION_DENIED` without saying whether the company exists |
| Model tricked into a write operation | No write tools are defined. Any write needs a separately approved design |
| Token leakage | This solution never logs or echoes tokens. Short-lived tokens; API secrets belong in Key Vault |
| Excessive data extraction | Page size ≤ 100 and one company per call. This solution implements no rate limiting (**Author review**) |
| Maker credentials used for every user | Connector uses per-user OAuth connections, not a shared maker connection |

## Finance Intelligence query

`FCC_FinanceAgentReader` → `FCC_FinanceAgentInquireDuty` → `FCC_FinPayablesInquire` (`runFinancialQuery`). Existing readers therefore gain this operation after deployment; it returns the same payables data. The company check is the same as for the existing operations. Extensible data security policies are applied by the platform; they have not been tested here. Financial dimension restrictions are **not** evaluated. Every query and denial is logged in `FCC_FinAuditLog` without financial values.

## HR Agent

`FCC_HrAgentSelfService` → `FCC_HrAgentSelfDuty` → `FCC_HrAgentSelfInquire` (own profile, leave, qualifications, direct reports). `FCC_HrAgentHrReader` → `FCC_HrAgentDirectoryDuty` → `FCC_HrAgentDirectoryInquire` (directory search, headcount). Compiled, not deployed or tested. The check follows direct role assignments only and lets System administrator pass. Controls, excluded fields, and open approvals: [HR Agent security](../hr-agent/overview.md#security-and-privacy).

Assign the HR roles only to the intended people. Do not give this agent organization-wide access without a separate privacy decision.

## Finance Assistant inside D365

No new role, duty, or privilege. Visibility comes from the user's existing access to finance pages; data access still needs **Finance Agent reader**. The setup menu item has no privilege, so only system administrators reach it, and the class checks this again. The browser signs in through a separate public-client app registration with the delegated permission `CopilotStudio.Copilots.Invoke`. Controls are listed in [the Finance Assistant](../finance-agent/assistant.md#5-security).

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
