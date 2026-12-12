# TODO(newproject): name

TODO(newproject): what it is. One paragraph for Justin: what it does, who uses it, where it runs.

## Run

- TODO(newproject): run

## Test

`scripts/check.sh` runs what CI runs: lint, tests, a smoke run that boots
the thing, and the leftover-placeholder scan.

- TODO(newproject): test

## Deploy

TODO(newproject): deploy

## Pull requests

One GitHub issue per pull request, built by Claude Code cloud sessions.
Claude handles reviews, by the guidelines in `AGENTS.md`. `check` is
the only required status and auto-merge is on, so a green PR merges itself
(squash).

Nobody runs steps on a machine after a merge: servers pull merged code and
apply it by themselves. So the PR's `## After merge` section is
`none`, or lines that start `- [ ] Needs Justin:` for the rare thing only
Justin can do (a secret only he can create). A first-time setup step is a
script under `deploy/setup/` that the server runs once by itself, never an
after-merge step. The rules sessions follow are in `CLAUDE.md`, and how
work is done in `docs/WORKING.md` and `docs/working/`: copies of the
template's working documents, never edited here.
