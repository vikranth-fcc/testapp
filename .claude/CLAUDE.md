# Project instructions

D365 Finance & Operations workspace: X++ model `FCC_KFASCustomization` (`testapp/testapp.rnrproj`) plus the read-only Finance Agent design. All documentation lives in `.github/docs/`; start at `.github/docs/README.md`.

X++ source lives in the package store and is copied to `metadata/`. After changing X++ objects run `scripts/sync-model.ps1 Export`; run `Check` before committing.

## Keep documentation in sync — mandatory

Every change to code, configuration, contracts, or infrastructure must update the affected docs **in the same piece of work**. A task is not complete until the docs match. Follow `.github/docs/skills/documentation-synchronization.md` and `.github/docs/skills/file-management.md`.

| When this changes | Update |
|---|---|
| X++ objects (classes, tables, forms, entities, extensions) | `data-model.md` (custom objects), `technical-design.md`, `architecture.md` (repository inventory, customization inventory), relevant `modules/*.md` |
| Business behavior, scope, rules | `functional-specification.md` (scope, BR-xx, AC-xx) |
| `finance-agent/tool-contracts.json` | `agents/finance-agent-tool-contracts.md`, `data-model.md` (mapping), `technical-design.md` (operations), `README.md` (tools table) |
| API / connector / Copilot Studio agent | `technical-design.md`, `agents/finance-agent-copilot-studio-setup.md`, `services/integrations.md` (interface catalog) |
| Settings, project file properties, app settings | `configuration.md` |
| Roles, privileges, identities, auth flow | `services/security.md` |
| Batch jobs | `services/batch-jobs.md` (inventory) |
| DMF / entities / migration | `services/data-management.md`, `data-model.md` |
| Build, pipeline, deployment steps | `deployment-guide.md` |
| New failure mode or incident learning | `troubleshooting.md` |
| Any of the above | `release-notes.md` (Unreleased entry: Added/Changed/Fixed/Removed/Security) |
| New or moved doc | `README.md` index and layout tree |

Rules:

- Update existing docs rather than creating duplicates; new `.md` files go under `.github/docs/` only (this file is the exception).
- Bump the **Revision history** table in any doc with significant changes.
- When a change resolves an **Author review** item, replace the marker with the confirmed fact; never replace it with a guess.
- Never put secrets, tokens, environment URLs, user UPNs, or real financial data in docs.
- Save Markdown as UTF-8.
- Before finishing, check that relative links and anchors resolve, and tell the user which docs were updated and what still needs author review.
