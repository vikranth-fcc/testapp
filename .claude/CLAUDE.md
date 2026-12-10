# Project instructions

D365 Finance & Operations workspace: X++ model `FCC_KFASCustomization` (`testapp/testapp.rnrproj`) plus the read-only Finance Agent design. All documentation lives in `.github/docs/`; start at `.github/docs/README.md`.

Every agent follows `.github/docs/standards/agent-blueprint.md`: same flow as the Finance Agent; only name, images, colors, instructions, and operations differ.

X++ source lives in the package store and is copied to `metadata/`. After changing X++ objects run `scripts/sync-model.ps1 Export`; run `Check` before committing.

## New files

Follow `.github/docs/standards/file-management.md`: no copies, one category and location per file, remove stale files. Before creating, moving, or removing any file, with any tool, use the `new-file` skill.

## Keep documentation in sync — mandatory

Every change to code, configuration, contracts, or infrastructure must update the affected docs **in the same piece of work**. A task is not complete until the docs match. Follow `.github/docs/standards/documentation.md`.

| When this changes | Update |
|---|---|
| X++ objects (classes, tables, forms, entities, extensions) | `data-model.md` (custom objects), `technical-design.md`, `architecture.md` (repository inventory, customization inventory), relevant `modules/*.md` |
| Business behavior, scope, rules | `functional-specification.md` (scope, BR-xx, AC-xx) |
| `finance-agent/tool-contracts.json` | `finance-agent/tool-contracts.md`, `data-model.md` (mapping), `technical-design.md` (operations), `README.md` (tools table) |
| API / connector / Copilot Studio agent | `technical-design.md`, `finance-agent/api-setup.md`, `services/integrations.md` (interface catalog) |
| HR Agent objects, contracts, or `hr-agent/connector/` | `hr-agent/overview.md`, `hr-agent/tool-contracts.md`, `hr-agent/instructions.md`, `data-model.md`, `services/security.md`, `services/integrations.md` |
| Settings, project file properties, app settings | `configuration.md` |
| Roles, privileges, identities, auth flow | `services/security.md` |
| Batch jobs | `services/batch-jobs.md` (inventory) |
| DMF / entities / migration | `services/data-management.md`, `data-model.md` |
| Build, pipeline, deployment steps | `deployment-guide.md` |
| New failure mode or incident learning | `troubleshooting.md` |
| Any of the above | `release-notes.md` (current Unreleased entry: state, Added/Changed/Fixed/Removed/Security, open items) |
| New or moved doc | `README.md` index and layout tree |

Rules:

- Update existing docs rather than creating duplicates; new `.md` files go under `.github/docs/` only (this file is the exception).
- Documents describe the current state; Git holds history. Update the **Status** date of a changed doc and remove superseded detail.
- When a change resolves an **Author review** item, replace the marker with the confirmed fact; never replace it with a guess.
- Never put secrets, tokens, environment URLs, user UPNs, or real financial data in docs.
- Save Markdown as UTF-8.
- Before finishing, check that relative links and anchors resolve, and tell the user which docs were updated and what still needs author review.
