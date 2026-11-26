# Release Notes

Maintained according to [agents/release-management-agent.md](agents/release-management-agent.md). Newest release first.

---

## Unreleased: documentation baseline

**Release Version:** n/a (documentation only)
**Release Date:** 2026-11-26
**Environment Targets:** none (no deployable change)

### Business summary

Project documentation is now complete enough to start implementation. It covers the functional scope, technical design, data model, configuration, deployment, and troubleshooting for the read-only Finance Agent.

### Technical summary

**Added**
- `functional-specification.md`, `technical-design.md`, `data-model.md`, `configuration.md`, `deployment-guide.md`, `troubleshooting.md`, `release-notes.md`.
- `modules/production.md`.
- Automated documentation sync: `/sync-docs` skill, plus SessionStart and Stop hooks in `.claude/`.
- Repository inventory in `architecture.md`.

**Changed**
- `agents/finance-agent-implementation-guide.md` and `agents/finance-agent.md` now use the custom connector → API path instead of Dynamics 365 ERP MCP.
- Expanded `services/` documents and the short `prompts/`.
- `README.md` index updated.

**Fixed**
- Character encoding in agent documents: Windows-1252 converted to UTF-8, and the ₹, arrow, and tree characters restored.

**Removed**
- `testapp/requirements.txt`, an outdated duplicate of the release management agent definition.

**Security**
- None.

### Deployment checklist
- [x] No deployment required.

### Rollback checklist
- [x] Not applicable.

---

## Template

```text
## [version]: [title]

Release Version: [version]
Release Date: [YYYY-MM-DD]
Environment Targets: [DEV | UAT | PROD]

Business Summary
- [user-visible outcome]

Technical Summary
Added / Changed / Fixed / Removed / Security
- [components, models, solutions, integrations, configuration, security changes]

Deployment Checklist
- [ ] [prerequisite]
- [ ] [deployment step]
- [ ] [validation step]

Rollback Checklist
- [ ] [rollback trigger]
- [ ] [rollback action]
- [ ] [data recovery or reconciliation action]
```
