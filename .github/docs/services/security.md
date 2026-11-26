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
| D365 authorization | The user's own read-only finance role, restricted to `USMF` | Done (pilot user) |
| Identity flow | Delegated OAuth 2.0 / on-behalf-of, so D365 enforces the user's permissions | **Author review:** confirm, or document the app-identity alternative |
| Tool surface | Two read-only actions only. No write tools exist | Designed |
| Input restriction | Schema-validated parameters. No arbitrary filters, entities, endpoints, or companies | Designed |
| Data minimization | Only contract fields returned. Vendor bank and payment data never exposed | Designed |
| Data loss prevention | Power Platform DLP policy restricts connectors to approved environments | To configure |
| Audit | User, tool, company, correlation ID, and outcome logged per request | To implement |
| Prompt injection | Instructions forbid acting on instructions found in data. The tools cannot change state even if the model is manipulated | Designed |

### Threats and mitigations

| Threat | Mitigation |
|---|---|
| A user asks for another company's data | D365 enforces company access, and the API returns `AUTHORIZATION_DENIED` without saying whether the company exists |
| Model tricked into a write operation | No write tools are defined. Any write needs a separately approved design |
| Token leakage | Tokens are never logged or echoed. Short-lived tokens; secrets in Key Vault |
| Excessive data extraction | Page size ≤ 100, one company per call, rate limiting at the API |
| Maker credentials used for every user | Connector uses per-user OAuth connections, not a shared maker connection |

## Delivery

For each feature, document roles, duties, privileges, data restrictions, SoD conflicts, integration identities, and audit impact. Test positive and negative access for each persona in UAT. Recertify access periodically and remove orphaned access.

### Security checklist for a PR

- [ ] New or changed privileges listed, with the access level justified.
- [ ] Each new privilege mapped to a duty and role. SoD conflicts checked.
- [ ] Positive and negative access tests for each persona and legal entity.
- [ ] No secrets, URLs, or personal data in code, labels, or logs.
- [ ] Integration identities documented (type, scope, owner, rotation).
- [ ] Security changes recorded in [release-notes.md](../release-notes.md).
