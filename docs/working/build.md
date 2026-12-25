# Building one issue

How a thread builds one issue: the code, its tests, and a pull request
opened ready. The rules for every job are in `docs/WORKING.md`;
this document doesn't repeat them.

## When this is your job

- Justin names an issue to build, or says to carry on with the plan. With
  no issue named, an open `ready` issue titled `Fix for task N: <what>`
  (or `Fix: <what>`) comes first, before any other; else take the one
  `docs/WORKING.md` picks ("Filling in the blanks"): the lowest-numbered
  open issue labelled `ready` that may start. A fix is built the same way.
- Before anything else, claim the issue as `docs/WORKING.md` says in "One
  job at a time", and check its order: the plan's tests pull request has
  merged, and every task on its `After:` line has a closed issue. If not,
  start nothing and tell Justin which one is in the way.

## Read

- `CLAUDE.md` and `README.md`. Where `CLAUDE.md` says how this repo works
  (its commands, its checks, its conventions), it wins over this document.
- `docs/SPEC.md`: each criterion on the task's `Covers` line, word for
  word.
- `docs/PLAN.md`: the task's paragraph and its milestone.
- The issue and its comments, and its approved mockups for a page.
- The issue's tier, from its label: `small`, `risky`, or neither, which
  means `normal`.
- Whether a ready pull request merges itself (`docs/WORKING.md`,
  "Filling in the blanks").

## See what's there already

You may not be the first thread on this issue. Fetch the branch and look
for a pull request from it.

- **No branch yet:** start it from `main`, and do the work below.
- **A branch, but no pull request:** an earlier thread stopped part way.
  Carry on from what the branch has (the issue's last comment says what's
  done and what's next), redo nothing that works, and open the pull
  request once the whole check passes.
- **An open draft:** it waits on Justin's yes in the chat. Read the line
  at the top of its body (what's done, what's next) and carry on from
  there.
- **An open pull request with a red check:** that's the next step;
  follow `docs/working/red-check.md`, on the same branch.
- **An open pull request, green:** go to "Before you end" and stay with
  it.
- **Merged:** there is nothing left to build. Tell Justin it's done.
  **Closed without merging:** don't reopen it; tell Justin and ask whether
  to start again.
- **A `needs-justin` issue of this job that Justin answered:** his answer,
  in the chat or on that issue, is the decision. Carry on with it on the
  same branch, and close that issue with a comment saying what was done.

## Do the work

- Build only the issue. Anything else you notice goes in the pull request
  body as a follow-up: nothing outside the issue changes.
- The acceptance tests are locked. The one change allowed: remove the
  expected-failure marker (`test.fail`, `xfail` or `todo`) from the tests
  that name your task, once they pass for real. Never touch another
  task's marker. If one can't pass as the spec words it, leave it as it
  is and say which and why in the body.
- Add your own tests for what you build, edge cases included. A bug fix
  gets a test that fails without it.
- Adding or changing an endpoint of the Assistant API (`docs/SPEC.md`)?
  Change `docs/API.md` (or the README's API section) in the same pull
  request: the assistant learns the API from it.
- A page you add or change looks like its approved mockup in
  `docs/mockups/<short name>/approved/`. Add it to the repo's screenshot
  list, where the repo has one, and remake its screenshots the repo's way
  (`CLAUDE.md` says how; in a project made from the template,
  `scripts/check.sh --update-screenshots`, which needs Docker). Look at
  each new picture yourself before you commit it, and show the phone and
  desktop ones in the body as images, saying what changed on screen.
- Changing CI (a workflow, `scripts/check.sh`, `.claude/settings.json`, a
  test runner's config, anything under `actions/`), deleting or dropping
  a test, adding a skip marker or changing a screenshot: say what and why
  in the body, what changed and why it's needed, and tell Justin the same
  in one line in the chat. Nothing holds such a change but your own care.
- Never skip, delete or loosen a test to get green, and never lower a
  coverage floor. Never change CI to get past a check: if something was
  loosened to get green, undo it.
- Keep README's Run, Test and Deploy sections true, and add a file to
  `docs/progress/` (or `docs/PROGRESS.md`, where the repo still keeps one).
- Commit and push each step that passes, so stopping at any moment is
  safe.
- Run `scripts/check.sh` (or the repo's own checks, where it has no such
  script), all of it, until it passes.

### The checklist

Go through each of these on your own change before you open the pull
request. The pull request's body says each one is done, a line each.

- Every failure path ends red and named: no error reported as success, no
  `exit 0` having done nothing, no hang.
- In every guard, unknown means unsafe, and odd forms of input are tried: a
  `#` or `..` in a path, a symlink, a `__proto__` or `constructor` key.
- Each new rule is broken once by hand, and a test is seen to fail.
- Each criterion the issue covers is checked line by line against the
  spec, and none is narrowed.
- The docs and the body claim only what the code does.
- For a fix: the same flaw is looked for elsewhere, and the edge cases of
  any state the fix adds are listed and tested.

### Lessons from reviews

- Test local time under a non-UTC zone, with a fixed offset: CI runs in UTC.
- A test must be able to fail: assert the exact end state, hold the lock
  it checks, keep its limit under the harness's, make batch sizes settable.
- A stand-in copies the real service, checked against its pinned source
  (sort order, errors), and one error test lets it refuse the real call.
- Read a pinned version from its pin file, never type it twice; pin what
  you call directly; give packages that must move together one group.
- A rule held only in words gets a test: a prompt against the real
  permissions, "only this part calls that" by a scan of the code.
- A parser or checker you build accepts the locked tests' own inputs, so
  a format a later task needs isn't refused now.
- Guard input as its user reads it: paths and routes normalised, both
  sides resolved, the host really dialled, no `@`, every spelling.
- Missing is unknown, never empty or a default; an empty list matches none.
- Read what makes an action safe just before it, on every path: the key
  first and again before the write, the kept copy before a removal.
- Every failure is caught and named: each error a call can raise, errors
  a server framework answers itself, a hang (time out the whole group).
- Shell: run no outside command before cleaning PATH; put an expansion in
  a variable before using it in a `case` pattern.
- Secrets: refuse odd characters at load; mask raw text before any cut
  (and trim after one); strip passwords and private values from errors.
- "Done" is proven: a mark made after the call worked, the exact state
  the action leaves, your own whole-job record. Waiting work says not yet.
- A repeat or an undo never tramples later changes: record side effects,
  check nothing touched it since, keep a way to find a remade record.
- Ending or retiring a thing ends what belongs to it, keeps what's still
  read, and leaves repair of old items running, seeing all it covers.
- Where two things can share a key, keep both; one event, one key. Pass
  a whole set to a helper that replaces it; show live state, not a report.
- Map every case a producer can emit (status, failure kind, mode, reason,
  lock holder) and test each; an unknown one gets the safe answer.
- One check per value, kept beside the store that reads it.
- A gate fails on the tool's real exit code, and on exact figures, unrounded.
- A changed trigger or runner updates every doc that names it. Read every
  page of a list. Clean up by source, and keep any open PR's base branch.
- Matching text: no, not and never carry meaning; skip only a new item an
  old one contains; "says none" fails on any line shaped like an entry.

## The pull request

Open it ready, not a draft, from your branch to `main`, once the whole
check passes on the pushed branch, it is up to date with `main`
(`docs/WORKING.md`) and the checklist is done. Open it yourself: nobody
else will. Opened, it is reviewed and can merge, so never open it early.
Its title becomes the commit on `main`. Its body follows
`.github/pull_request_template.md` where the repo has one, and holds:

- a line at the top: what's done and what's next, kept true as you go;
- `Closes #N`, with the issue's number;
- what changed, in plain words, and the follow-ups you spotted;
- the checklist, each line said done;
- the last lines of your `scripts/check.sh` run;
- your session's link on a line of its own, where you have one;
- `## After merge` as the last section (`docs/WORKING.md`).

1. Codex reviews the pull request by itself when it opens, and each push
   after. `check` runs once, in full, then waits for Codex's answer on the
   newest commit: ten minutes at most, one if no review has started, none
   if its review failed.
2. Fix or answer each finding and resolve its conversation, as
   `docs/working/review-findings.md` says, then push. Two rounds at most.
3. Green, every conversation resolved: it merges itself where the repo's
   `merge` property is `auto`. Otherwise it waits for Justin: tell him
   it's ready.

Never ask Codex in a comment, and never write its name with an at sign in
a comment or the body: its automatic review answers each push, and asking
starts a second review of the same commit. By tier: a `small`, `normal`
or `risky` task opens ready the same way; on a `risky` one, stay until
Codex reviewed its last commit and every finding is resolved, and if
`check/codex` says Codex didn't answer, tell Justin in the chat.

A draft is only for a pull request that must wait on Justin's yes in the
chat (the method's wording, a spec change). `check` is red on a draft:
that is meant. Mark it ready on his yes, and Codex reviews it then:
`gh api -X POST repos/{owner}/{repo}/pulls/N/ccr/ready_for_review`.

## Before you end

- After opening it, stay until the checks have answered and it has
  merged or waits for Justin. A red check goes to
  `docs/working/red-check.md`; Codex's findings go to
  `docs/working/review-findings.md`. Come back here when they're settled.
  If nothing has answered within an hour, tell Justin.
- Ending with the job unfinished: push what you have, open no pull request
  while the check fails (if one is open, update its top line), leave
  `in-progress` on the issue and say in a comment where the job stands
  and what the next step is.
- Last, tell Justin in the chat, in plain words: what was built, whether
  it merged or what it waits for, and any `- [ ] Needs Justin:` line.
