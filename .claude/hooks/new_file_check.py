"""Enforce .github/docs/standards/file-management.md.

Usage:
  new_file_check.py         PreToolUse hook for Write: check a file before it is created.
  new_file_check.py audit   List violations already on disk (exit 1 if any).
  new_file_check.py stop    Stop hook: block finishing while the audit fails.
"""
import hashlib
import json
import os
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(os.environ.get("CLAUDE_PROJECT_DIR") or pathlib.Path(__file__).resolve().parents[2]).resolve()
CORE_DOCS = {"README", "architecture", "functional-specification", "technical-design", "data-model", "configuration",
             "deployment-guide", "troubleshooting", "release-notes", "handoff", "backlog"}
VERSIONED = re.compile(r"(\d{8}|\d{4}-\d{2}-\d{2}|[-_ ](v\d+|final|new|copy|old|bak|backup)$)", re.I)


def problem(rel):
    """Why a repository path breaks the standard, or None."""
    path = pathlib.PurePosixPath(rel)
    if rel.startswith("metadata/"):
        return None
    if VERSIONED.search(path.stem):
        return "dated or versioned file name; update the existing file instead (Git holds history)"
    if path.suffix.lower() != ".md" or rel.startswith(".claude/") or rel == "CONTRIBUTING.md":
        return None
    if not rel.startswith(".github/docs/"):
        return "Markdown belongs under .github/docs/"
    if path.parent.as_posix() == ".github/docs" and path.stem not in CORE_DOCS:
        return "only core documents sit in the docs root; use the category folder"
    return None


def audit():
    listed = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=ROOT,
                            capture_output=True, text=True, encoding="utf-8").stdout.splitlines()
    files = [f for f in listed if (ROOT / f).is_file()]
    found = [f"{f}: {problem(f)}" for f in files if problem(f)]

    docs = ROOT / ".github" / "docs"
    index = (docs / "README.md").read_text(encoding="utf-8", errors="replace")
    linked = {(docs / link).resolve() for link in re.findall(r"\]\(([^)#\s]+\.md)", index)}
    found += [f"{p.relative_to(ROOT).as_posix()}: not in the documentation index"
              for p in docs.rglob("*.md") if p.name != "README.md" and p.resolve() not in linked]

    same = {}
    for f in files:
        if f.startswith((".github/docs/", "scripts/")):
            same.setdefault(hashlib.sha256((ROOT / f).read_bytes()).hexdigest(), []).append(f)
    found += [f"identical copies: {', '.join(group)}" for group in same.values() if len(group) > 1]

    for name in ("FinanceAgent", "HrAgent"):
        local = pathlib.Path.home() / "Documents" / name
        backups = sorted(p.name for p in local.glob("*backup*") if p.is_dir())
        if len(backups) > 1:
            found.append(f"Documents/{name}: {len(backups)} backups, keep one ({', '.join(backups)})")
    return found


def check_write():
    try:
        target = pathlib.Path(json.load(sys.stdin)["tool_input"]["file_path"]).resolve()
        if target.exists():
            return
        rel = target.relative_to(ROOT).as_posix()
    except Exception:
        return  # not a new repository file
    out = {"hookEventName": "PreToolUse"}
    why = problem(rel)
    if why:
        out["permissionDecision"] = "deny"
        out["permissionDecisionReason"] = f"{rel}: {why}. See the new-file skill."
    else:
        out["additionalContext"] = (f"New file: {rel}. Follow the new-file skill: confirm no existing file "
                                    "covers it and that this is the right folder.")
    print(json.dumps({"hookSpecificOutput": out}))


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "write"
    if mode == "write":
        check_write()
    elif mode == "audit":
        found = audit()
        print("\n".join(found) if found else "File audit OK.")
        sys.exit(1 if found else 0)
    elif mode == "stop":
        try:
            payload = json.load(sys.stdin)
        except Exception:
            payload = {}
        found = [] if payload.get("stop_hook_active") else audit()
        if found:
            print(json.dumps({"decision": "block",
                              "reason": "File management violations (use the new-file skill; ask before deleting "
                                        "anything not in Git):\n" + "\n".join(found[:30])}))


if __name__ == "__main__":
    main()
