---
name: new-file
description: File management rules for this project. Use BEFORE creating, copying, moving, or renaming any file in or for this project, with any tool (Write, a shell command, a script), including documents, agent texts, connector copies, scripts, logs, exports, and backups. Also use after a deployment, after replacing a file, and when asked to clean up.
---

# File management

The rules are in [file-management.md](../../../.github/docs/standards/file-management.md). **Read it now**; do not work from memory. Change rules there, not here.

## Before creating

1. Search (`Glob`, `Grep`) for a file that already covers it. If found, update it and stop.
2. If it is only for this conversation, answer in chat and stop.
3. Pick its category in section 2 and use that location. If none fits, ask the user.
4. Name it by section 5. Add a new document to `.github/docs/README.md`.

## Before finishing

1. Remove what you replaced and your temporary files (section 4). Fix links.
2. Run `python .claude/hooks/new_file_check.py audit` and `python .claude/hooks/docs_sync_check.py links`.
3. Fix what they report. Ask before deleting anything that is not in Git or that you did not make.
4. Tell the user which files you created, moved, and removed.
