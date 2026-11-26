"""Detect project files changed since the last documentation sync.

Usage: python docs_sync_check.py <mode>
  session  SessionStart hook: tell Claude to run /sync-docs if files changed.
  stop     Stop hook: block stopping until docs are synced.
  list     Print changed files (used by the sync-docs skill).
  mark     Record that docs are now in sync.
  links    Check relative links and anchors in .github/docs.
"""
import json
import os
import pathlib
import re
import sys
import time

ROOT = pathlib.Path(os.environ.get("CLAUDE_PROJECT_DIR") or pathlib.Path(__file__).resolve().parents[2])
STAMP = ROOT / ".claude" / "docs-sync.stamp"
EXCLUDE_DIRS = {".git", ".vs", ".claude", "bin", "obj", "node_modules", "packages", "TestResults"}
EXCLUDE_PREFIXES = (".github/docs/",)
EXCLUDE_SUFFIXES = (".user", ".suo", ".cache", ".log", ".tmp")


def last_sync():
    try:
        return json.loads(STAMP.read_text(encoding="utf-8"))["syncedAt"]
    except Exception:
        return None


def mark():
    STAMP.write_text(json.dumps({"syncedAt": time.time(),
                                 "syncedAtLocal": time.strftime("%Y-%m-%d %H:%M:%S")}), encoding="utf-8")


def changed_files():
    since = last_sync()
    if since is None:  # first run: treat current state as the baseline
        mark()
        return []
    out = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
        for name in filenames:
            p = pathlib.Path(dirpath) / name
            rel = p.relative_to(ROOT).as_posix()
            if rel.startswith(EXCLUDE_PREFIXES) or name.endswith(EXCLUDE_SUFFIXES):
                continue
            try:
                if p.stat().st_mtime > since + 1:
                    out.append(rel)
            except OSError:
                pass
    return sorted(out)


def check_links():
    def slug(h):
        return re.sub(r"[^\w\- ]", "", h.strip().lower()).replace(" ", "-")
    broken = []
    for p in (ROOT / ".github" / "docs").rglob("*.md"):
        text = p.read_text(encoding="utf-8", errors="replace")
        for m in re.finditer(r"\]\(([^)\s]+)\)", text):
            url = m.group(1)
            if url.startswith(("http://", "https://", "mailto:")):
                continue
            path, _, anchor = url.partition("#")
            target = (p.parent / path).resolve() if path else p.resolve()
            rel = p.relative_to(ROOT).as_posix()
            if not target.exists():
                broken.append(f"{rel}: missing {url}")
            elif anchor and target.suffix == ".md":
                heads = {slug(h) for h in re.findall(r"^#+\s+(.*)$", target.read_text(encoding="utf-8", errors="replace"), re.M)}
                if anchor not in heads:
                    broken.append(f"{rel}: bad anchor {url}")
    return broken


def summary(files, limit=40):
    shown = "\n".join(f"- {f}" for f in files[:limit])
    more = f"\n- ...and {len(files) - limit} more" if len(files) > limit else ""
    return shown + more


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "list"
    if mode == "mark":
        mark()
        print("Docs sync stamp updated.")
    elif mode == "links":
        broken = check_links()
        print("\n".join(broken) if broken else "All documentation links OK.")
        sys.exit(1 if broken else 0)
    elif mode == "list":
        files = changed_files()
        print(summary(files, 500) if files else "No files changed since the last docs sync.")
    elif mode == "session":
        files = changed_files()
        if files:
            print(json.dumps({
                "systemMessage": f"Docs may be out of date: {len(files)} file(s) changed since the last docs sync.",
                "hookSpecificOutput": {
                    "hookEventName": "SessionStart",
                    "additionalContext": "These project files changed since the documentation was last synced "
                                         "(possibly edited outside Claude Code):\n" + summary(files) +
                                         "\n\nRun the sync-docs skill as part of your first response, "
                                         "before or alongside the user's request.",
                },
            }))
    elif mode == "stop":
        try:
            payload = json.load(sys.stdin)
        except Exception:
            payload = {}
        if payload.get("stop_hook_active"):
            return  # already continued once for this; never loop
        files = changed_files()
        if files:
            print(json.dumps({
                "decision": "block",
                "reason": "Project files changed but the documentation has not been synced:\n" + summary(files) +
                          "\n\nRun the sync-docs skill now: update the affected docs (or confirm none are affected), "
                          "then run `python .claude/hooks/docs_sync_check.py mark`.",
            }))


if __name__ == "__main__":
    main()
