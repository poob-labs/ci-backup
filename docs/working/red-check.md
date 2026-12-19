# Making a red pull request green

How a thread finds why a pull request is red and fixes the cause. The
rules for every job are in `docs/WORKING.md`; this document doesn't repeat
them.

## When this is your job

- Your own pull request has a red check: a build sends you here from
  `docs/working/build.md`, and you go back there once it's green.
- Justin asks you to fix a red pull request.
- A red pull request that isn't your own (Dependabot's, another
  session's) is a job only when Justin asks for it.
- Claim the job's issue as `docs/WORKING.md` says in "One job at a time".
  For a pull request with no issue (Dependabot's), file one whose title
  says the job, and claim that.

## Read

- `CLAUDE.md`: how this repo's check runs, and its gotchas.
- The pull request: its body (the line at the top says what's done and
  what's next), the issue it closes, and its checks on the newest commit.
- Which status is red. `check` is the one status GitHub requires; it is
  red when any of its parts is, and each part is a status of its own on
  the same commit. List them, with the newest commit's id as `SHA`:

  ```sh
  gh api repos/{owner}/{repo}/commits/SHA/status --jq '.statuses[] | [.context, .state, .description] | @tsv'
  gh api repos/{owner}/{repo}/commits/SHA/check-runs --jq '.check_runs[] | [.id, .name, .conclusion] | @tsv'
  ```

- A failed job's log, with the check run's id as `ID` (for a GitHub
  Actions job it is the job's id too); its last lines name the failing
  step:

  ```sh
  gh api repos/{owner}/{repo}/actions/jobs/ID/logs | tail -n 80
  ```

What each red status means, and what you do:

| Status | What it means | What you do |
|---|---|---|
| `check/pr-body` | The body has no `## After merge` section in its shape: `none`, or only `- [ ]` lines, and nothing after it | Fix the body; a section still headed `## Jarvis: after merge` gets the new heading. An edit to the body runs the check again; no commit is needed |
| `check/gate` | The repo's own check failed: `scripts/check.sh --install`, then `scripts/check.sh`. On a draft it is red by design and says "a draft: the check runs when it's marked ready" | On a draft (one that waits on Justin's yes): nothing to fix; it runs when the pull request is marked ready on his yes. Otherwise read the failing step's log, find the cause, fix it |
| `check/working-docs` | This repo's copy of the working documents is behind the source or was edited (`docs/WORKING.md`, "When these documents are out of date") | Never edit the documents. Let the update from `org/working-docs` merge, then run your own check again |
| `check/codex` | Never red: it only says what Codex answered (found nothing, left findings, didn't answer) | Findings go to `docs/working/review-findings.md` |

**Green, but it doesn't merge?** Three things hold a green pull request:
it is still a draft; a review conversation isn't resolved
(`docs/working/review-findings.md`); or it conflicts with `main`
(`docs/WORKING.md`, "Keeping work safe to resume"). This tells which:

```sh
gh api repos/{owner}/{repo}/pulls/N --jq '{draft, mergeable, mergeable_state}'
```

## See what's there already

- **No branch yet:** there is nothing red to fix. A red pull request
  always has a branch; if Justin named one that doesn't exist, tell him.
- **A branch, but no pull request:** there is no check to read. If it's
  your build's branch, go back to `docs/working/build.md` and open the
  pull request once the whole check passes.
- **An open pull request, red:** fix it below, on the same branch and the
  same pull request.
- **An open pull request, green:** nothing is red now. An earlier thread
  may have fixed it: read its top line and the newest commits, and go back
  to the job that sent you.
- **Merged or closed:** nothing left to fix here. Tell Justin. Never
  reopen a closed pull request.
- **A `needs-justin` issue of this job that Justin answered:** his
  answer, in the chat or on that issue, is the decision (a secret added, a
  choice made). Carry on with it, and close that issue
  with a comment saying what was done.

## Do the work

- **Find the cause.** Run the same check yourself (`scripts/check.sh`,
  all of it) and see it fail the same way before you change anything.
- **Fix the cause**, on the same branch and the same pull request; never
  open another. Where the code was at fault, add a test that fails
  without the fix: run it once without the fix and see it fail.
- **Never** to get green: a skipped, deleted or loosened test, a lowered
  coverage floor, a removed check step, an empty commit, or a pull request
  closed and reopened for a fresh run. Never change CI to get past a
  check.
- **Not the change's fault** (a runner that died, a download or an install
  that failed, a service that timed out): run the failed job again once:

  ```sh
  gh api repos/{owner}/{repo}/actions/jobs/ID --jq .run_id
  gh api -X POST repos/{owner}/{repo}/actions/runs/RUN_ID/rerun-failed-jobs
  ```

  If it fails the same way again, stop and tell Justin what failed, in
  plain words.
- **Never loosen to get green.** Nothing holds such a change but you:
  if the fix would drop a test, lower a floor or change CI, that isn't
  the fix. A sound change of that kind says what and why in the body.
- **A fix that needs what only Justin can give** (a secret, a GitHub
  setting, a decision): ask him as `docs/WORKING.md` says in "Asking
  Justin".
- Commit and push each step that passes, and keep the body's top line
  true.

### Lessons from reviews

- Green on your machine, red in CI: run it under the language version CI
  pins; the standard library changes between minor versions.
- A version written in two places makes every Dependabot bump red: read
  it from the file Dependabot updates, or have Dependabot skip that tool.

## The pull request

- The same pull request, always: push the fix to its branch. Don't open
  another, and don't close it.
- Add a line to "What changed" in the body: what was red, the cause, and
  what fixed it.
- Replace the check's last lines in the body with those of your newest
  passing run.
- A draft stays a draft and a ready one stays ready: a draft is marked
  ready only on Justin's yes (`docs/working/build.md`), not by this job.

## Before you end

- Stay until the checks on your newest commit have answered. Red again
  for a new reason: back to "Do the work". The same cause twice: tell
  Justin.
- Green: go back to the job that sent you, or, for a job Justin asked for,
  tell him in plain words what was wrong and what fixed it.
- Ending with it still red: update the body's top line, push what you
  have, leave `in-progress` on the issue and say in a comment where the
  job stands and what the next step is.
