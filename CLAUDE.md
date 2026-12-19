# ci-backup

The GitHub backup's watcher (org spec A65): every 5 minutes, on GitHub's
machines, it checks whether the home runner pool can take poob-labs's jobs,
moves org CI to GitHub's machines when it can't, and back once the canary
has passed. This repo is public, and its bot's key can move every org
repo's CI, so every merge here is Justin's.

Justin owns this repo. Claude Code cloud sessions build it, one GitHub issue
per pull request; a Claude project thread starts each one. Nothing is
deployed: GitHub runs `main`'s `watch.yml` on its schedule. Read this file,
`docs/SPEC.md` and `docs/PLAN.md` before you change anything.
Before any work here, read `docs/WORKING.md`: it says how work is done.

## Commands

- `scripts/check.sh`: the one gate. Lint, tests, a smoke run that boots the
  thing, and a scan for leftover placeholders, in under two minutes. CI runs
  it as `check` and a Stop hook runs it when a session ends. Run it yourself
  before every pull request.
- `scripts/check.sh --install`: `npm ci`.
- One step alone: `node_modules/.bin/eslint .`, `node --test src/*.test.js`,
  `node test/smoke.js`.
- `BOT_TOKEN=<token> node src/cli.js`: one look by hand. Only ever with a
  token for the stand-in: a look with the real bot's token acts on the real
  org, and that's `watch.yml`'s alone.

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
  check. Nothing merges itself here: Justin merges every PR (the org pins
  this repo's `merge` to him). Never merge by hand.
- Tests sit with the code they cover and run in `scripts/check.sh`.
- Money math, parsers and other pure functions also get a property test.
- Secrets never go in the repo, issues, PR bodies or logs. They live in
  Actions secrets or on the box.
- Justin isn't a developer: docs and PR bodies in plain words.
- No Assistant API: the spec says why (no server; the state is one org
  variable).
- Node 22+, ES modules, no runtime package. Every GitHub call goes through
  `src/github.js`; tests point it at `test/stand-in.js`, never the real org.
- Anything that decides is a pure function with a test beside it
  (`src/x.test.js`); `src/watch.js` reads, decides and acts.
- Every run's log is public: the watcher prints one line (spec A9), and
  nothing else ever reaches the log: no runner, box, repo, value, token or
  text GitHub sent. Errors carry GitHub's status code only.

## Gotchas

Traps that cost a session time. Add one when a lesson repeats: symptom,
cause, fix, in a line or two.

- The four shared callers the template ships (org's gate, auto-merge,
  after-merge, conflicts) aren't here: a public repo can't use the org's
  private actions. `check.yml` is this repo's own; don't copy the org's in.
- The org variables' values are JSON: GitHub's machines is
  `"ubuntu-24.04"`, quotes included.
- A coverage gap in an entry point: keep entries tiny (`src/cli.js`) and
  test them by importing them.

## Deploy

Nothing is deployed: a merge to `main` is the change, and GitHub runs
`main`'s `watch.yml` every 5 minutes. The one-time setup is Justin's
(README, Deploy): the backup bot, and this repo's environment `backup`
holding its key, which only `main` may use.

## Pull requests

- Fill `.github/pull_request_template.md`: `Closes #N`, the check's last
  lines, the docs boxes, and `## After merge` last: `none`, or
  lines that start `- [ ] Needs Justin:` for the rare thing only he can do
  (a secret only he can create). Nobody runs other steps after a merge.
- There's no review gate. If the change touches deploy, data or money, run
  `/code-review` on your own diff and fix what it finds before opening.
- `check` is the only required status. Nothing merges itself: Justin
  merges a green, non-draft PR. Open it ready once your check passes:
  Codex reviews it and each push by itself (never ask it in a comment).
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
- The real org: never run a look with the real bot's token, and never
  ask for the key. The environment `backup` and its secret are Justin's.
