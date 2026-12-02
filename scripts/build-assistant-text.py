"""Put the reviewed window texts into the assistant script.

The readable texts in finance-agent/assistant-text/strings.json are the single source. This script
checks them and writes them, as plain ASCII, between the GENERATED TEXT markers of the script.

    python scripts/build-assistant-text.py           write the block
    python scripts/build-assistant-text.py --check   fail when the script is out of date
"""
import io
import json
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parents[1]
SOURCE = REPO / "finance-agent/assistant-text/strings.json"
SCRIPT = REPO / ("metadata/FCC_KFASCustomization/FCC_KFASCustomization/AxResource/ResourceContent/"
                 "Scripts/FCC_FinanceAssistantControl.js")
BEGIN = "    // BEGIN GENERATED TEXT (scripts/build-assistant-text.py)"
END = "    // END GENERATED TEXT"
CODES = ["ar", "hi", "te", "ml", "en"]
FIELDS = re.compile(r"\{(\w+)\}")


def validate(model):
    problems = []
    if list(model["languages"]) != CODES:
        problems.append("languages must be %s" % CODES)
    english = model["ui"]["en"]
    for code in CODES:
        table = model["ui"].get(code)
        if table is None:
            problems.append("ui is missing %s" % code)
            continue
        if set(table) != set(english):
            problems.append("ui.%s keys differ: %s" % (code, sorted(set(table) ^ set(english))))
        for key, text in table.items():
            if not text.strip():
                problems.append("ui.%s.%s is empty" % (code, key))
            elif key in english and set(FIELDS.findall(text)) != set(FIELDS.findall(english[key])):
                problems.append("ui.%s.%s has other placeholders than English" % (code, key))
    for name, profile in model["profiles"].items():
        base = profile["en"]
        for code in CODES:
            entry = profile.get(code)
            if entry is None:
                problems.append("profiles.%s is missing %s" % (name, code))
                continue
            for key in ("greeting", "placeholder", "footer"):
                if not entry.get(key, "").strip():
                    problems.append("profiles.%s.%s.%s is empty" % (name, code, key))
            if len(entry["actions"]) != len(base["actions"]):
                problems.append("profiles.%s.%s has another number of actions" % (name, code))
                continue
            for shown, original in zip(entry["actions"], base["actions"]):
                if set(FIELDS.findall(shown["text"])) != set(FIELDS.findall(original["text"])):
                    problems.append("profiles.%s.%s action %r has other placeholders" % (name, code, shown["label"]))
                if shown["text"].endswith(" ") != original["text"].endswith(" "):
                    problems.append("profiles.%s.%s action %r must end like English (with or without a space)"
                                    % (name, code, shown["label"]))
    return problems


def block(model):
    payload = {"languages": model["languages"], "ui": model["ui"], "profiles": model["profiles"]}
    text = json.dumps(payload, ensure_ascii=True, indent=4, sort_keys=False)
    body = "\n".join(("    " + line) if line else line for line in text.split("\n"))
    return BEGIN + "\n    var TEXT = " + body.lstrip() + ";\n" + END


def main():
    model = json.loads(SOURCE.read_text(encoding="utf-8"))
    problems = validate(model)
    if problems:
        sys.exit("Texts are not consistent:\n  " + "\n  ".join(problems))
    raw = SCRIPT.read_bytes().decode("utf-8")
    crlf = "\r\n" in raw
    script = raw.replace("\r\n", "\n")
    a, b = script.find(BEGIN), script.find(END)
    if a < 0 or b < a:
        sys.exit("GENERATED TEXT markers not found in the script.")
    updated = script[:a] + block(model) + script[b + len(END):]
    if crlf:
        updated = updated.replace("\n", "\r\n")
    if "--check" in sys.argv:
        if updated != raw:
            sys.exit("The script does not match the texts. Run scripts/build-assistant-text.py.")
        print("Assistant texts are up to date.")
    else:
        if not updated.encode("utf-8").isascii():
            sys.exit("The script must stay plain ASCII.")
        io.open(SCRIPT, "w", encoding="utf-8", newline="").write(updated)
        print("Wrote %d characters of text." % len(block(model)))


if __name__ == "__main__":
    main()
