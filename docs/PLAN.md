# Plan

Companion to `docs/SPEC.md`, written by the planning session. When the
planning pull request merges, its thread files one GitHub issue per task below,
under one milestone per milestone heading, in this order. Keep the shape so
that works:

- Milestones are `### M1: short name` headings under Milestones.
- Tasks are one numbered list that keeps counting across milestones (`1.`
  to `N.`), in build order. Each is `N. **Title.** What to build, enough for
  a session that has read only CLAUDE.md, the spec and this file. Covers A1,
  A3.` and wraps onto lines indented three spaces.
- One task is one session and one pull request. Every spec criterion is
  covered by at least one task.

## Architecture

```
.github/workflows/
  check.yml        the required check: install + scripts/check.sh, read-only, no secret (A10)
  watch.yml        every 5 minutes and by hand, main only, environment backup (A1; task 2)
src/
  cli.js           what watch.yml runs: one look, exit status from main
  watch.js         main(): reads, decides, acts, prints the one line (A2 to A9)
  github.js        every GitHub call: REST through fetch, paging, errors with the status only
  line.js          the one line: mode, colon, why, one line, 200 characters at most (A9)
  decide.js        (task 2) pure: the pool's state + backup's state -> what to do
test/
  stand-in.js      a stand-in GitHub on a local port that records every call
  smoke.js         boots `node src/cli.js` against the stand-in (A9, A10)
scripts/check.sh   lint, test (coverage floor 100%), smoke
```

Decisions baked in:

- **Plain Node 22, no runtime package.** The watcher is a few hundred
  lines of REST calls; Node's own `fetch` and test runner do it, and a
  public repo holding a key that moves the org's CI is safer with nothing
  to update but itself. The bot signs in through the workflow's
  `actions/create-github-app-token` (pinned by SHA, as the org's
  workflows pin it), so no signing code lives here.
- **Decide apart from act.** `decide.js` (task 2) is a pure function from
  what was read (pool runners online, stuck runs, `CI_BACKUP`, the two
  values, the canary's runs) to what to do and the line, with a property
  test; `watch.js` reads, calls it, and does what it says. The stand-in
  GitHub holds every other test, so no test reaches the real org.
- **Reading the pool needs no repo list.** Stuck jobs are found in every
  repo the bot is installed on (installed on all the org's repos, as the
  org's runbook says), by their labels, so this repo never reads
  `poob-labs/org`'s config (the bot can't: it has no contents access).
- **The one line is the only output**, and errors carry GitHub's status
  code only, because every run's log is public (A9).
- **Its own `check`.** A public repo can't use the org's private shared
  actions, so the four shared callers the template ships are left out and
  `check.yml` is this repo's own (org A65, runbook "Its own workflows").
  There's no Codex wait or body check in it; Codex still reviews here.
- **Merges are Justin's** (the org pins `merge: justin`, a hard limit):
  so the plan is two tasks, not more.

Packages (development only, exact versions, the same as poob-labs/pooblabs
uses, checked there on Dec 12, 2026: `npm audit` 0 advisories, none
deprecated, MIT or Apache-2.0; OSV and deps.dev can't be reached from a
cloud session): eslint 10.16.0, @eslint/js 10.0.1, globals 17.15.0,
fast-check 4.11.0.

## Milestones

### M1: The repo and its gate

1. **The stack, the check and the frame.** Built in the planning pull
   request, because a scaffold can't merge until its check is real: Node
   22 ES modules in `src/`, ESLint, Node's test runner with line coverage
   held at 100%, the stand-in GitHub (`test/stand-in.js`), the GitHub
   client (`src/github.js`), the one-line printer (`src/line.js`), and a
   frame (`src/watch.js`, `src/cli.js`) that signs in and prints one line;
   the smoke run boots it against the stand-in. `check.yml` is the repo's
   own, on GitHub's machines. Covers A10.
   Tier: normal
   After: none
   Files: package.json, package-lock.json, eslint.config.js, coverage-floor.txt, scripts/check.sh, src/, test/, .github/

### M2: The watcher

2. **The watcher.** `watch.yml` (A1) and the look in `src/watch.js` with a
   pure `src/decide.js`: read the pool runners (runner group `pool`, label
   `pool`, online) and the stuck jobs across the bot's repos (A2), switch
   on (A3), start stuck runs again (A4), the looks while on, the canary
   and switching back (A5, A6), a `CI_BACKUP` it can't read (A7), nothing
   else written (A8), the one line and its modes (A9). Grow the stand-in
   to hold runners, runs, jobs, variables and the canary, and test each
   criterion against it; the smoke run boots a full look. README: what it
   does, reading its state, the one-time setup, and the org runbook's
   forcing steps (A11). Its after-merge section asks Justin to make the
   bot and the environment `backup` with its key and client id.
   Covers A1, A2, A3, A4, A5, A6, A7, A8, A9, A11.
   Tier: risky
   After: 1
   Files: .github/workflows/watch.yml, src/, test/, README.md, docs/
