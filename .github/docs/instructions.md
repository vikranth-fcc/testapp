# Repository Instructions

## Documentation file management

- Every new Markdown file must be stored under `.github/docs/` in the most specific applicable folder.
- Use `.github/docs/agents/` for agent documentation, `.github/docs/modules/` for module documentation, `.github/docs/services/` for service and operational documentation, `.github/docs/prompts/` for reusable prompts, and `.github/docs/skills/` for repository skills.
- Update an existing document instead of creating a duplicate when the topic already exists.
- Do not create new Markdown files in the repository root or source-code directories.
- Follow `.github/docs/skills/file-management.md` for documentation placement and validation.

## Engineering rules

1. Use extensions and supported extensibility points; never overlayer standard objects.
2. Follow Microsoft Dynamics 365 Finance & Operations and X++ best practices.
3. Use SysOperation Framework for long-running, scheduled, or batch-capable processes.
4. Follow Microsoft naming conventions for models, classes, methods, tables, fields, labels, and extensions.
5. Use Chain of Command where behavior must be extended and the method is extensible.
6. Avoid direct SQL and unsupported database access. Use application APIs, queries, Data Entities, and framework services.
7. Prefer Data Entities, OData, DMF, Dual-write, and approved Azure integration patterns.
8. Keep transactions small, make operations restartable, and preserve idempotency.
9. Do not log secrets, personal data, tokens, or payment information.

## Testing requirements

Every change must include appropriate unit, integration, security, and regression tests. Test valid, invalid, boundary, duplicate, retry, authorization, legal-entity, and failure scenarios. Batch and integration tests must prove restartability, idempotency, reconciliation, and observability. Record test evidence in the pull request.

## Code review checklist

- Standard functionality and configuration were evaluated first.
- Extension model and Chain of Command usage are supportable.
- Naming, labels, access modifiers, and ownership are correct.
- No direct SQL, hard-coded IDs, credentials, or environment-specific URLs.
- Query performance, indexes, set-based operations, and transaction scope were reviewed.
- Security roles, duties, privileges, and data-area behavior are addressed.
- Errors are actionable and do not expose sensitive information.
- Tests cover success, failure, security, and regression behavior.
- Data migration, deployment, rollback, and monitoring plans are documented.

## Deployment process

1. Link the change to an approved requirement or defect.
2. Build and validate the model in DEV.
3. Run automated tests, static checks, and database synchronization where applicable.
4. Deploy a release candidate to UAT through the approved LCS pipeline.
5. Execute functional, integration, security, regression, and performance validation.
6. Obtain business acceptance and change approval.
7. Deploy to PROD in the approved window with backup, monitoring, and rollback plans.
8. Validate smoke tests, batch health, integrations, and reconciliation after deployment.
9. Close the release with evidence and update operational documentation.

## Pull request standards

PRs must contain a concise summary, requirement link, affected models and modules, design decision, screenshots or API examples where useful, test evidence, security and data impact, deployment and rollback steps, and known limitations. Keep PRs focused. Require review from the appropriate technical and functional owners; do not merge failing builds or unresolved security findings.
