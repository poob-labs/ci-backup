# ci-backup

The GitHub backup's watcher. Every 5 minutes, on GitHub's machines, it
checks whether the home runner pool can take poob-labs's CI jobs. When it
can't (no home runner online, or a job stuck waiting over 10 minutes), it
moves org CI to GitHub's machines and starts the stuck runs again there.
Once a home runner is back and the canary has passed, it moves CI home.
Justin does nothing either way. The org's side is poob-labs/org's spec
A65; this repo's is `docs/SPEC.md`.

The watcher itself is task 2 of `docs/PLAN.md`: until it merges, the
workflow that runs it isn't here, and nothing moves by itself.

## Run

- Nothing to run by hand: GitHub runs the watcher every 5 minutes (task 2).
- `node src/cli.js` is one look, with the bot's token in `BOT_TOKEN`. Only
  the workflow runs it for real.

## Test

`scripts/check.sh` runs what CI runs: lint, tests, a smoke run that boots
the thing, and the leftover-placeholder scan.

- `scripts/check.sh --install` once, then `scripts/check.sh`. The tests and
  the smoke run use a stand-in GitHub on a local port, never the real org.

## Deploy

Nothing is deployed: a merge to `main` is the change.

**Reading its state.** While backup is on, the org variable `CI_BACKUP`
exists (when, why, and the values it moved). The org's `node . status`
shows a `backup: on` line, the PoobLabs app's GitHub backup tile says the
same, and each run on this repo's Actions tab prints one line: the mode
and why.

**Forcing it either way** is in poob-labs/org's `docs/RUNBOOK.md`,
"GitHub backup: CI moves by itself when the pool is down".

## Pull requests

One GitHub issue per pull request, built by Claude Code cloud sessions.
Codex reviews them, by the guidelines in `AGENTS.md`. `check` is the
only required status, and nothing merges itself: Justin merges every pull
request here (squash), because the watcher's bot can move every org repo's
CI.

Nobody runs steps on a machine after a merge. So the PR's `## After merge` section is
`none`, or lines that start `- [ ] Needs Justin:` for the rare thing only
Justin can do (a secret only he can create). The rules sessions follow are in `CLAUDE.md`, and how
work is done in `docs/WORKING.md` and `docs/working/`: copies of the
template's working documents, never edited here.
