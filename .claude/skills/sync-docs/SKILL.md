---
name: sync-docs
description: Update the testapp documentation in .github/docs so it matches changed code, configuration, contracts, or project files. Use automatically whenever files outside .github/docs have changed (including edits made by hand in Visual Studio), when a docs-sync hook reports changed files, or when the user asks to update or sync the docs.
---

# Sync documentation with the project

Keep `.github/docs/` accurate after any change. Run every step; do not ask the user for permission to sync.

## 1. Find what changed

```bash
python .claude/hooks/docs_sync_check.py list
```

Also include any files you changed yourself in this session. Read each changed file (or the changed part) to understand **what** changed, not just which file.

## 2. Map changes to docs

Use the change → document table in `.claude/CLAUDE.md`. Summary:

- X++ objects → `data-model.md`, `technical-design.md`, `architecture.md` inventories, `modules/*.md`
- Business behavior → `functional-specification.md`
- `finance-agent/tool-contracts.json` → `agents/finance-agent-tool-contracts.md`, `data-model.md`, `technical-design.md`, `README.md`
- API / connector / agent → `technical-design.md`, `agents/finance-agent-copilot-studio-setup.md`, `services/integrations.md`
- Settings / `.rnrproj` properties → `configuration.md`
- Security → `services/security.md`; batch → `services/batch-jobs.md`; DMF → `services/data-management.md`
- Build or deploy → `deployment-guide.md`; new failure mode → `troubleshooting.md`

Ignore formatting-only, comment-only, and build-output changes. If nothing is doc-relevant, say so and go to step 5.

## 3. Update the docs

- Edit existing docs; never duplicate a topic. New docs go under `.github/docs/` in the right folder and are added to `README.md` (index and layout tree).
- Describe the code as it **is**. Replace an **Author review** marker only with a confirmed fact; add new markers for anything unknown.
- Add a row to the **Revision history** table of each significantly changed doc (today's date, one line).
- Add the change under the **Unreleased** entry in `release-notes.md` (Added / Changed / Fixed / Removed / Security). Create the Unreleased entry from the template if none exists.
- No secrets, tokens, environment URLs, user UPNs, or real financial data. Save as UTF-8.

## 4. Validate

```bash
python .claude/hooks/docs_sync_check.py links
```

Fix every broken link or anchor it reports.

## 5. Mark as synced

```bash
python .claude/hooks/docs_sync_check.py mark
```

## 6. Report

Tell the user in a few lines: which docs were updated and why, and which **Author review** items are new or still open.
