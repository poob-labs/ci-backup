# Spec

Written by the planning session from Justin's idea and his answers to its
questions. He reads no pull request: being asked was his check. Once the
planning PR merges, a spec change is a question to Justin in chat first,
then its own PR.

The org's side is settled in poob-labs/org's `docs/SPEC.md`, A65 (Justin,
Dec 12, 2026): when the home runner pool can't take jobs, org CI moves to
GitHub's machines by itself, and moves back by itself once the pool is
proved safe again, watched every 5 minutes from this public repo under its
own narrow bot. Its parts (a) to (d) are built here; this spec says them
as tests. Where this spec and A65 differ, A65 wins and this spec is fixed.

## Goal

When the home runners go down (a box off, a bad runner image, the wall
broken), every org pull request today just waits, sometimes for hours,
until someone notices. With the watcher, within about 15 minutes of the
pool going down, org CI runs on GitHub's machines instead and the stuck
runs start again there; once a home runner is back and the canary has
passed, CI moves home by itself. Justin does nothing either way, and can
see which way it stands in one line.

## Who it's for

- **Justin**: CI that keeps going when a box is down, and one line that
  says where it runs and why: in the PoobLabs app's GitHub backup tile, in
  the org's `status`, and on this repo's Actions tab.
- **Claude threads**: their pull requests' checks keep running instead of
  waiting on a dead pool.
- **The public**: this repo is public (so its scheduled runs cost
  nothing). Strangers can read its code and its runs' one-line logs, and
  open pull requests, which Justin alone merges. They must learn nothing
  about the home network or the private repos from it.

## Out of scope

- Fixing the pool, restarting a box or a runner: that's the runners repo's
  and the boxes' own health checks.
- Any repo outside poob-labs, and the GPU box's personal-repo runners.
- Changing a repo list, a runner group, a ruleset or anything but the
  three org variables named below.
- Notifications of its own. The PoobLabs app and the org's `status`
  already show `CI_BACKUP`.
- Forcing it either way by hand: the org's runbook has the steps
  ("GitHub backup", forcing on and back), and a run by hand here only
  looks sooner.

## Acceptance criteria

Numbered and testable. `docs/PLAN.md` tasks point at them by number, and a
task is done when its criteria are met as written. Numbers never change:
add new ones at the end, strike out a dropped one (`~~A4.~~`) instead of
renumbering.

Words used below:

- **A pool runner** is a self-hosted runner of the org in the runner group
  named `pool` that has the label `pool`. **Online** is GitHub's status
  `online`.
- **A stuck job** is a job, in any repo the backup bot is installed on,
  whose status is `queued`, whose labels include `pool` or `pool-small`,
  and that was created more than 10 minutes before the look. The canary's
  own jobs are never stuck jobs (Justin, Dec 26, 2026; A2). **A stuck
  run** is a run with a stuck job.
- **The canary** is the workflow `runner-canary.yml` in `poob-labs/org`.
- **GitHub's machines** is the value `"ubuntu-24.04"` (with the quotes:
  the org's callers read these variables as JSON).
- **The two values** are the org variables `CI_RUNS_ON` and
  `CI_RUNS_ON_SMALL`. **Backup is on** while the org variable `CI_BACKUP`
  exists, and off when it doesn't.

**A1.** The workflow. `.github/workflows/watch.yml` runs every 5 minutes
and by hand (`workflow_dispatch`), and only from `main`: a run on any
other branch does nothing. It runs on `ubuntu-24.04`, never on the pool,
one run at a time (a run that starts while one is going waits; none is
cancelled). Its job uses the environment `backup` and signs in as the
backup bot with that environment's variable `BACKUP_BOT_CLIENT_ID` and
secret `BACKUP_BOT_PRIVATE_KEY`, for the org `poob-labs`, and hands the
bot's token to the watcher. No other workflow or job in this repo names
that environment, that secret or a token with more than read access to
this repo's code.

**A2.** Down. On each look, the pool is down when no pool runner is
online, or when there is at least one stuck job. Otherwise it's up. A job
waiting for a runner with other labels never counts, nor one in a repo the
bot isn't installed on, nor one of the canary's: each of those waits for
one named box, so they queue behind that box's real work while the pool is
fine.

**A3.** Switching on. When backup is off and the pool is down, the
watcher, in this order:

- reads the two values;
- creates `CI_BACKUP`, visible to private repos only, holding JSON with
  exactly `when` (the look's time, ISO 8601 UTC), `why` (the reason, in
  the words of A9's line), `CI_RUNS_ON` and `CI_RUNS_ON_SMALL` (the two
  values as read);
- sets each of the two values to GitHub's machines, changing only its
  value, so each keeps its visibility and its list of repos.

If either value is GitHub's machines already, it is still recorded and set
the same way. If creating `CI_BACKUP` fails, it changes neither value. If
setting a value fails after `CI_BACKUP` was created, it stops there, says
so, and the next look finishes the job (A5's first case).

**A4.** Starting stuck runs again. Each look while backup is on (including
the one that switched it on), for each stuck run: it cancels the run,
waits for it to finish cancelling (up to 2 minutes), then re-runs its
failed and cancelled jobs, which now read GitHub's machines. It leaves
alone a run that is already a re-run (attempt 2 or later), so it never
restarts the same run twice, and every run of the canary, which must run
on the pool. A run that won't cancel in time, or won't re-run, is counted
in the line and left; the rest still go.

**A5.** While on. Each look while backup is on, in this order:

- if either of the two values isn't GitHub's machines, it sets it so
  (a switch that stopped half-way, A3);
- it starts stuck runs again (A4);
- with no pool runner online, it stays on;
- with a pool runner online, it reads the canary's runs on `main` that
  started at or after `CI_BACKUP`'s `when`. If one of them passed, it
  switches back (A6). Else if one is queued or running, it waits. Else if
  one failed, it stays on and says the canary failed. Else (none) it
  starts the canary on `main` and stays on.

**A6.** Switching back. It sets each of the two values back to what
`CI_BACKUP` recorded (value only, as in A3), then deletes `CI_BACKUP`. If
setting a value fails, it doesn't delete `CI_BACKUP`, so the next look
tries again. Moving back happens only this way: after a canary run that
started after the switch has passed.

**A7.** A `CI_BACKUP` the watcher can't read (not JSON, or without a
`when` or either value as a string) leaves backup on: the watcher changes
none of the three variables, starts no canary, and its run fails, saying
`CI_BACKUP` needs fixing by hand (the org's runbook says how).

**A8.** It writes nothing else. Over any look, the only changes it asks of
GitHub are: creating, changing and deleting the three org variables
`CI_BACKUP`, `CI_RUNS_ON` and `CI_RUNS_ON_SMALL`; cancelling and
re-running runs (A4); and starting the canary (A5).

**A9.** One line. Each run prints exactly one line: the mode, a colon,
then why, at most 200 characters. The modes are `off` (backup off, pool
up), `on` (backup on, staying on), `switched on`, `switched back`, and
`error` (it couldn't finish its look). Why gives the reason and, where it
acted, how many runs it started again and how many it couldn't. The line
never holds a runner's name or label beyond `pool` and `pool-small`, a
box's name or address, a repo's name, a variable's value, a token, or any
text GitHub sent; an error names the step that failed and GitHub's status
code only. The run passes on every mode but `error`, which fails it, as
A7 does.

**A10.** Its own check. `.github/workflows/check.yml` runs
`scripts/check.sh --install` and `scripts/check.sh` as the job `check` on
each pull request and push to `main`, on `ubuntu-24.04`, with a token
that can only read the code and no secret. `scripts/check.sh` runs lint,
the tests with line coverage held to `coverage-floor.txt`, and a smoke
run that boots the real watcher against a stand-in GitHub.

**A11.** The README says what the watcher does, how to read its state
(the line on the Actions tab, the org's `status`, the PoobLabs app), what
Justin sets up once (the bot, its environment), and points to the org's
runbook for forcing it either way.

## Assistant API

None, on purpose (decided by the planning session, Dec 12, 2026). The
watcher has no server: it is a 5-minute workflow, and its whole state is
one org variable, `CI_BACKUP`, which the org's `status` and the PoobLabs
app's backup tile already read. A server here would be a public door into
the org's CI for nothing.

- Base path, auth, reads, writes: none.
- Docs: the README's "Reading its state" says where the state is.

## Deploy path

No server. A merge to `main` is the deploy: GitHub runs `main`'s
`watch.yml` every 5 minutes. Set up once, by Justin, after the watcher
merges (README, Deploy): make the backup bot from the org's manifest
(`node . app create backup`, org runbook "The fourth bot: backup") and
install it on all the org's repos; make this repo's environment `backup`
with `main` as its only allowed branch; put the bot's key and client id in
it. Healthy means the Actions tab shows a run every 5 minutes or so, each
green with an `off:` line. GitHub turns a public repo's schedule off after
60 days without a commit; the org's `apply` turns it back on (A65 (g)).

## Risks

- **The bot's key.** It can move every org repo's CI to GitHub's machines
  and back, and cancel and re-run runs. It lives only in the environment
  `backup`, which only `main` may use, and `main` takes only Justin's
  merges. Pull requests (strangers' included) run `check` with no secret.
- **A public log.** Every run's log is public. The one-line rule (A9) and
  errors that carry only a status code keep runner names, addresses,
  repos and values out.
- **A false alarm.** A burst that queues a job over 10 minutes switches
  CI to GitHub's machines until the canary passes. That costs the org's
  included GitHub minutes for private repos, not money unless the plan
  runs out, and the move back is automatic. The canary's own jobs did this
  twice (Dec 21 and 26, 2026: about 1,390 minutes), so they no longer
  count (A2). The price: with one box off and the other working, a canary
  waiting for the box that's off no longer switches backup on. Real jobs
  do, if the box that's left can't start them within 10 minutes.
- **Re-runs that don't move.** If GitHub's re-run kept the old runner
  choice, a restarted run would wait again; a re-run is never restarted
  twice (A4), so it can't loop. Unverified until the first real outage:
  GitHub reads org variables again on a re-run, as far as its docs say.
- **A failed canary keeps backup on** until someone fixes the pool and
  runs the canary by hand (A5): the safe way round, as the org's A27 asks.
