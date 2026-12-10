# File management standard

> Status: **Current**, 2026-12-10. The single set of rules for creating, placing, and removing files. It applies to people and AI assistants. Writing and updating documents is covered by the [documentation standard](documentation.md).

## 1. No redundancy

- One fact, one file. Search before creating; if a file covers the topic, update it. Link to it instead of copying it.
- No dated, `-v2`, `-final`, `-new`, `-copy`, or `-old` file names in the repository. Git holds history.
- One document per topic, not one per stage: plan, gap analysis, and summary of a piece of work are one document.
- Open work is listed only in the [backlog](../backlog.md).
- Analysis, status reports, and summaries wanted for one conversation stay in the chat.

## 2. Categories

Every file has exactly one category, and the category decides where it goes.

| Category | Location | In Git |
|---|---|---|
| Repository-wide documentation | `.github/docs/` (only the documents already indexed under **Core**) | Yes |
| Agent documentation | `.github/docs/<domain>-agent/` | Yes |
| Module, service, standard, prompt documents | `.github/docs/modules/`, `services/`, `standards/`, `prompts/` | Yes |
| Agent instructions, skills, and knowledge texts | `.github/docs/<domain>-agent/`: `instructions.md`, and one file per Skill or child agent in `agent-texts/`. Paste from there; no local copies | Yes |
| X++ source | `metadata/`, through `scripts/sync-model.ps1` | Yes |
| Contracts, connector definitions, semantic models, API code, assets, tests | The existing folder for that kind under `finance-agent/` or `hr-agent/` | Yes |
| Reusable scripts | `scripts/` | Yes |
| Claude Code skills, hooks, settings | `.claude/` | Yes |
| Files with environment details (filled-in connector, deploy output, deployment backup) | `Documents\FinanceAgent` or `Documents\HrAgent` ([layout](#3-local-folders)) | No |
| One-off scripts and temporary output | The session temporary folder | No |
| Build output | `bin/`, `obj/`, `publish/` (ignored by Git) | No |

## 3. Local folders

| Folder | Content |
|---|---|
| Top level | Only current files that a person still has to use |
| `logs\` | Deploy scripts; build, sync, deploy, and test output |
| `archive\` | Superseded versions |
| `backup-<stamp>-<name>\` | The one deployment backup |

## 4. Cleanup of stale files

A file is stale when a newer one replaces it, the thing it describes is gone, or a document calls it obsolete.

| When | Do |
|---|---|
| A repository file is replaced or obsolete | Remove it in the same change and fix the links. Git keeps it |
| A file that was never committed is stale | Move it to `archive\`; delete only with the author's approval |
| A local file gets a new version | Move the old one to `archive\` in the same step |
| A deployment succeeds and its tests pass | Delete the previous backup. Keep exactly one, after checking it holds `bin`, `XppMetadata`, `Descriptor`, and the model folder. Never delete it after a failed build or test |
| A task ends | Remove the temporary files made for it |

Never delete a file someone else made without asking.

## 5. Structure and naming

- Documents and scripts use lowercase kebab-case names. Other files follow the convention of their folder.
- No new top-level folder, and no new folder under `.github/docs/`, without the author's approval. A new agent's `<domain>-agent/` folder follows the [agent blueprint](agent-blueprint.md).
- Add every new or moved document to the [documentation index](../README.md).
- Never put secrets, tokens, environment URLs, or user names in the repository.

## 6. Enforcement

| Check | When |
|---|---|
| `.claude/hooks/new_file_check.py` | Before Claude Code writes a new file: blocks misplaced Markdown and versioned names |
| `python .claude/hooks/new_file_check.py audit` | At the end of each Claude Code task, and by hand before a commit. Finds files made by any tool: misplaced or versioned names, documents missing from the index, identical copies, and more than one backup |

The checks cannot judge whether two documents say the same thing. Review that when updating.
