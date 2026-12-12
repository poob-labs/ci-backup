#!/usr/bin/env bash
# cloud-allow.sh: a PreToolUse hook. In a Claude Code cloud session
# (CLAUDE_CODE_REMOTE=true) it approves every tool call except a short
# blocklist, so the session doesn't stop to ask Justin: the pull request is
# the gate. Anywhere else (a local terminal, say) it does
# nothing and the normal permission rules apply.
#
# Blocked (denied, with the reason shown to the session):
#   - git push that force-pushes (-f, --force, --force-with-lease, +refspec)
#     or targets main
#   - rm -r / rm -rf on /, ~, $HOME, .. or an absolute path outside the repo
#     and /tmp
#   - reading or writing .env files (secrets)
#   - writing or editing a file outside the repo and /tmp
# The settings' own deny rules still apply on top of this.

[[ "${CLAUDE_CODE_REMOTE:-}" == "true" ]] || exit 0

# shellcheck disable=SC2016  # the Python below is meant to be literal
exec python3 -c '
import json, os, re, sys

try:
    ev = json.load(sys.stdin)
except Exception:
    sys.exit(0)  # unreadable input: leave it to the normal rules

tool = ev.get("tool_name", "")
inp = ev.get("tool_input") or {}
repo = os.path.realpath(os.environ.get("CLAUDE_PROJECT_DIR") or ev.get("cwd") or os.getcwd())

def decide(kind, reason=""):
    out = {"hookEventName": "PreToolUse", "permissionDecision": kind}
    if reason:
        out["permissionDecisionReason"] = reason
    print(json.dumps({"hookSpecificOutput": out}))
    sys.exit(0)

def inside(path):
    p = os.path.realpath(os.path.expanduser(path))
    return any(p == d or p.startswith(d + os.sep) for d in (repo, "/tmp", os.path.realpath("/tmp")))

def is_env(path):
    return re.fullmatch(r"\.env(\..+)?", os.path.basename(path)) is not None

if tool == "Bash":
    cmd = inp.get("command", "")
    for part in re.split(r"&&|\|\||;|\||\n", cmd):
        words = part.split()
        if not words:
            continue
        if "git" in words and "push" in words:
            rest = words[words.index("push") + 1:]
            if any(w in ("-f", "--force") or w.startswith("--force") or (w.startswith("+") and len(w) > 1) for w in rest):
                decide("deny", "Force-pushing is never allowed. Merge main into your branch instead (no rebase).")
            if any(re.fullmatch(r"(\S+:)?(refs/heads/)?main", w) for w in rest if not w.startswith("-")):
                decide("deny", "Pushing to main is never allowed. Push your branch and open a pull request.")
        if words[0] == "rm" and any(re.fullmatch(r"-[a-zA-Z]*[rR][a-zA-Z]*|--recursive", w) for w in words[1:]):
            for w in words[1:]:
                if w.startswith("-"):
                    continue
                if w in ("/", "~", "$HOME", "..", "*", "/*") or w.startswith(("~", "$HOME", "../")) or (w.startswith("/") and not inside(w)):
                    decide("deny", "Recursive delete outside the repo and /tmp is blocked: " + w)
    if re.search(r"(^|[\s<>/\x27\"=])\.env(\.[\w.-]+)?($|[\s\x27\";|&)])", cmd):
        decide("deny", "Commands that touch .env files are blocked: they hold secrets.")
    decide("allow")

path = inp.get("file_path") or inp.get("notebook_path") or inp.get("path") or ""
if path and is_env(path):
    decide("deny", ".env files hold secrets and are off limits.")
if tool in ("Write", "Edit", "MultiEdit", "NotebookEdit") and path and not inside(path):
    decide("deny", "Writing outside the repo and /tmp is blocked: " + path)
decide("allow")
'
