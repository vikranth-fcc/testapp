# Documentation File Management Skill

## Purpose

Keep repository documentation organized, discoverable, and synchronized under `.github/docs/`.

## Mandatory location rule

- Every new Markdown documentation file must be created under `.github/docs/`.
- Place each file in the most specific existing folder:
  - `.github/docs/agents/` for agent definitions, implementation guides, prompts, and agent operating instructions.
  - `.github/docs/modules/` for module-specific documentation.
  - `.github/docs/services/` for service, integration, batch, security, and operational documentation.
  - `.github/docs/prompts/` for reusable prompts.
  - `.github/docs/skills/` for repository skills and working conventions.
  - `.github/docs/` for repository-wide architecture, instructions, and governance documentation.
- Do not create new Markdown files in the repository root, source-code folders, temporary folders, or generated-output folders.
- Use lowercase kebab-case filenames unless an existing naming convention requires otherwise.
- Before creating a file, search `.github/docs/` for an existing document that should be updated instead.
- Do not create duplicate documentation for the same topic.

## File management behavior

When generating or moving documentation:

1. Identify the document type and its owning folder.
2. Check for an existing file with the same purpose.
3. Update the existing file when appropriate instead of creating a duplicate.
4. Create the file under the correct `.github/docs/` folder.
5. Update links and references when a document is moved.
6. Keep implementation code, configuration, test data, and secrets separate from documentation.
7. Never store credentials, tokens, connection strings, or confidential financial data in documentation.

## Validation

Before completing a change:

- Confirm every new `.md` file is under `.github/docs/`.
- Confirm relative links point to the correct location.
- Confirm the document follows the relevant folder's naming and content conventions.
- Report any pre-existing Markdown files outside `.github/docs/` without moving them unless the change explicitly requires migration.
