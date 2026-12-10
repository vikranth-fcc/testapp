# Documentation Standard

The single set of rules for where documentation lives and how it stays in step with the code. Source code is the source of truth. A change is not complete until the documents match it.

## 1. Location and naming

Rules for all files, including cleanup, are in the [file management standard](file-management.md).

- All new Markdown goes under `.github/docs/`, in the most specific folder, with a lowercase kebab-case filename. Do not create Markdown in the repository root or in source or build folders.
- Search for an existing document on the topic and update it. Do not create a second document for the same topic.
- Add every new or moved document to the [documentation index](../README.md) and fix the links that point to it.
- Report any other Markdown outside `.github/docs/` instead of moving it without being asked. The expected exceptions are `CONTRIBUTING.md` and the files under `.claude/`.

| Folder | Content |
|---|---|
| `.github/docs/` | Repository-wide documents: architecture, specification, design, data, configuration, deployment, troubleshooting, release notes |
| `finance-agent/` | The Finance Agent and the Finance Assistant inside D365 |
| `finance-intelligence/` | The wider Finance Intelligence program |
| `hr-agent/` | The HR Agent (each further agent gets `<domain>-agent/`) |
| `modules/` | One document per D365 module |
| `services/` | Batch, data management, integration, security, and third-party notices |
| `standards/` | Engineering rules, this standard, and agent roles |
| `prompts/` | Reusable prompts |

## 2. When to update

Update documentation when features, behavior, APIs, schemas, configuration, security controls, integrations, infrastructure, pipelines, dependencies, or user experience change. Ignore formatting-only and comment-only changes, test data, and temporary build output unless they change documented behavior.

The table of which change affects which document is in [.claude/CLAUDE.md](../../../.claude/CLAUDE.md).

## 3. Steps for every change

1. Analyze the changed files and decide the documentation impact.
2. Update the affected documents in the same commit.
3. Add the change to [release notes](../release-notes.md).
4. Check diagrams, relative links, and anchors.
5. Report the result (section 5).

## 4. Writing rules

- Markdown, saved as UTF-8. Use Mermaid diagrams where they help.
- Describe what is implemented. Do not claim a component exists without source, configuration, or deployment evidence.
- Mark unknowns **Author review** or **TBD**. Never replace a marker with a guess.
- Use consistent D365 terminology.
- Documents describe the **current** state. Do not keep revision history tables or superseded detail; Git holds the history. Update the date in a **Status** line when you change the document.
- Never put secrets, tokens, connection strings, environment URLs, user names or addresses, or real financial data in documentation.

## 5. Completion report

| Item | Content |
|---|---|
| Impact analysis | Changed areas and affected documents, or why there is no impact |
| Documentation updated | Each file created or changed, with a summary |
| Missing information | Open assumptions, owners, values, contracts, or evidence |
| Compliance status | Exactly one of `PASS`, `PASS WITH WARNINGS` (non-blocking information missing), or `FAIL` (required documentation missing, inaccurate, or not verifiable) |
