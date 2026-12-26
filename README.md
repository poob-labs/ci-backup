# ci-backup

The GitHub backup's watcher. Every 5 minutes, on GitHub's machines, it
checks whether the home runner pool can take poob-labs's CI jobs. When it
can't (no home runner online, or a job stuck waiting over 10 minutes), it
moves org CI to GitHub's machines and starts the stuck runs again there.
Once a home runner is back and the canary has passed, it moves CI home.
Justin does nothing either way. The org's side is poob-labs/org's spec
A65; this repo's is `docs/SPEC.md`.

## Run

- Nothing to run by hand: GitHub runs `.github/workflows/watch.yml` every
  5 minutes, from `main` only. **Run workflow** on its Actions page looks
  at once instead of waiting.
- `node src/cli.js` is one look, with the bot's token in `BOT_TOKEN`. Only
  the workflow runs it for real.

What one look does:

- **Down** means no home runner (group `pool`, label `pool`) is online, or
  a job has waited over 10 minutes for `pool` or `pool-small`.
  The canary's own jobs don't count: they wait for one box each.
- **Switching on**: it writes the org variable `CI_BACKUP` (when, why, and
  the two runner values as they were), then points `CI_RUNS_ON` and
  `CI_RUNS_ON_SMALL` at GitHub's machines, then cancels each stuck run and
  re-runs its jobs there. A run is restarted once at most, and the canary
  never.
- **While on**: once a home runner is online it starts the canary; when a
  canary run that started after the switch passes, it puts the two values
  back and deletes `CI_BACKUP`. A failed canary keeps it on until someone
  fixes the pool and runs the canary by hand.

## Test

`scripts/check.sh` runs what CI runs: lint, tests, a smoke run that boots
the thing, and the leftover-placeholder scan.

- `scripts/check.sh --install` once, then `scripts/check.sh`. The tests and
  the smoke run use a stand-in GitHub on a local port, never the real org.

## Deploy

Nothing is deployed: a merge to `main` is the change.

**Set up once, by Justin**, after the watcher merges:

1. Make the backup bot from the org's manifest and install it on all the
   org's repos: poob-labs/org's `docs/RUNBOOK.md`, "The fourth bot:
   backup", step 1.
2. Make this repo's environment `backup`, with `main` as its only allowed
   branch: Settings, Environments, New environment, name `backup`; under
   Deployment branches pick "Selected branches" and add `main`.
3. Put the bot's key and client id in it, straight from the files: the
   same runbook section, step 2, sets the secret `BACKUP_BOT_PRIVATE_KEY`
   and the variable `BACKUP_BOT_CLIENT_ID`.

Until then each run fails at sign-in, and nothing moves.

**Reading its state.** While backup is on, the org variable `CI_BACKUP`
exists (when, why, and the values it moved). The org's `node . status`
shows a `backup: on` line, the PoobLabs app's GitHub backup tile says the
same, and each run on this repo's Actions tab prints one line: the mode
and why (`off`, `on`, `switched on`, `switched back`, or `error`, which
also turns the run red).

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
