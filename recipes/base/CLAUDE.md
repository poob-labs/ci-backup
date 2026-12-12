# TODO(newproject): name

TODO(newproject): what it is. Two or three sentences: what it does, who uses it, where it runs.

Justin owns this repo. Claude Code cloud sessions build it, one GitHub issue
per pull request; a Claude project thread starts each one, and
servers pull merged code and apply it by themselves. Read this file,
`docs/SPEC.md` and `docs/PLAN.md` before you change anything.
Before any work here, read `docs/WORKING.md`: it says how work is done.

## Commands

- `scripts/check.sh`: the one gate. Lint, tests, a smoke run that boots the
  thing, and a scan for leftover placeholders, in under two minutes. CI runs
  it as `check` and a Stop hook runs it when a session ends. Run it yourself
  before every pull request.
- TODO(newproject): commands

## Done means

All of these, not some:

- `scripts/check.sh` passes, and `check` is green on the pull request.
- The issue's acceptance criteria are met as `docs/SPEC.md` words them. If
  one can't be, the PR body says which and why; don't quietly narrow it.
- New behaviour has a test; a bug fix has a test that failed before it.
- README's Run, Test and Deploy sections are still true.
- `docs/progress/` has a new file for this work.
- Nothing outside the issue changed; other finds are follow-ups in the PR body.

## Where we are

- `docs/PLAN.md`: milestones and the ordered task list. Each task is a
  GitHub issue, built in plan order, and names the spec criteria it covers.
- `docs/progress/`: what's been done, one file per pull request. Read the
  newest few before you start.
- While `docs/SPEC.md` and `docs/PLAN.md` hold placeholders, the job is
  planning: fill them, make `scripts/check.sh` real (`docs/GATE.md` says
  what it needs), write no feature code.

## Conventions

- One issue per pull request. Pull requests are squash-merged, so the PR
  title becomes the commit on `main`: make it say what changed.
- `docs/WORKING.md` says when to end the session and what to do about a red
  check. A green PR merges itself when `check` passes; never merge by hand.
- Tests sit with the code they cover and run in `scripts/check.sh`.
- Money math, parsers and other pure functions also get a property test.
- Secrets never go in the repo, issues, PR bodies or logs. They live in
  Actions secrets or on the box.
- Justin isn't a developer: docs and PR bodies in plain words.
- The Assistant API is documented in `docs/API.md` (or the README). A PR that
  changes an endpoint updates that doc in the same PR.
- TODO(newproject): conventions. The stack's layout, naming and style rules.

## Gotchas

Traps that cost a session time. Add one when a lesson repeats: symptom,
cause, fix, in a line or two.

TODO(newproject): gotchas. Known traps for this stack or deploy path, or "None yet."

## Deploy

TODO(newproject): deploy

A first-time setup step is a script under `deploy/setup/`, safe to run
twice, that the server runs once by itself: never an after-merge step.

## Pull requests

- Fill `.github/pull_request_template.md`: `Closes #N`, the check's last
  lines, the docs boxes, and `## After merge` last: `none`, or
  lines that start `- [ ] Needs Justin:` for the rare thing only he can do
  (a secret only he can create). Nobody runs other steps after a merge.
- There's no review gate. If the change touches deploy, data or money, run
  `/code-review` on your own diff and fix what it finds before opening.
- `check` is the only required status and auto-merge is on, so a green,
  non-draft PR merges itself. Keep it a draft until it's ready.
- Red CI: fix the cause on the same branch, as `docs/WORKING.md` says. Never
  skip, delete or loosen a test to get green.

## Don't touch

- `main`: no direct pushes, no force-pushes. The org's ruleset agrees.
- `.github/workflows/`, `scripts/check.sh`, `.claude/settings.json`: no
  label guards them, so nothing stops a careless change. A PR that changes
  them, deletes a test or adds a skip marker says what and why in its body.
- `docs/SPEC.md` once the plan has merged: a spec change is a question to
  Justin in chat first, then its own PR. Spotted one? Say so in the PR body.
- `.env*`: never read or commit them.
- Earlier files in `docs/progress/`: add a new one, never edit an old one.
- TODO(newproject): don't touch. Files or data of this project a session must never change, or "Nothing else."
