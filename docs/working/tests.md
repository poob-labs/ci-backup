# A plan's acceptance tests, first

The tests job, for a thread: write a plan's acceptance tests, each marked
as an expected failure naming the task that will make it pass, open them
as one pull request, and see it merge. No task of the plan is built before
then: the tests come first, so nobody writes them to fit their own code.
The rules every job keeps (plain words, no secrets, one job at a time,
asking Justin, staying safe to resume) are in `docs/WORKING.md`, and
aren't repeated here.

## When this is your job

A plan has merged, its issues are filed, and its acceptance tests aren't
written yet: no test in the repo names its tasks. Justin asks for the
tests, or says to carry on with the plan and this is the next step. A
change to a merged plan changes the tests of the criteria it changes
(`docs/working/plan.md`); the tests of a criterion it adds are this job.

## Read

`CLAUDE.md`, `docs/WORKING.md`, `README.md`, `docs/SPEC.md`,
`docs/PLAN.md`, `scripts/check.sh` and how the repo's tests are laid out,
the plan's issues (one per task, labelled `ready`, in the plan's
milestones), and `docs/mockups/<short name>/approved/` where the plan has
a screen.

Your criteria are the ones the plan's tasks cover (each task's `Covers`
line in `docs/PLAN.md`). In a repo with earlier plans, the earlier
criteria have their tests already: leave them as they are.

## See what's there already

First claim the job as `docs/WORKING.md` says: the issue Justin named, or
one you file titled `Acceptance tests for plan "<the plan's name>"`, with
`in-progress` on it. Never label it `ready`: that label is for a plan's
tasks. Then look for earlier work on it:

- **No branch yet:** start one from `main` and write the tests.
- **A branch, but no pull request:** an earlier thread ran out of time.
  Read the branch and the issue's last comment, and carry on; rewrite
  nothing that's already there and right.
- **An open pull request:** if it's red, make it green on the same branch
  (`docs/working/red-check.md`); if it's green, check that every criterion
  has its tests, then wait with it as "Before you end" says.
- **A merged tests pull request:** the job is done; the plan's tasks may
  start. A closed one that didn't merge: ask Justin why before starting
  over.
- **A `needs-justin` issue of this job that Justin answered:** his answer
  is in its comments or in the chat. Carry on with it, and close that
  issue once it's settled.

## Do the work

- Each criterion the plan's tasks cover becomes at least one test named
  for it, `A3: what it checks`, in the repo's own runner, in its
  acceptance folder (`tests/acceptance/` or `test/acceptance/`, whichever
  the repo uses, or the repo's test folder): Playwright for pages and HTTP
  APIs (its `request` fixture), pytest for Python, `node:test` otherwise.
- A criterion that names more than one way or place a thing can be done (a
  page, a chat command, the Assistant API, a job on a timer) gets a test for
  each way and each outcome it names (it works, it is refused, only part of
  it works), not one test for the criterion.
- The Assistant API's criteria get tests like the rest: each read gives its
  documented shape, each write is stored and reads back, and a bad write
  is refused without changing anything.
- Test behaviour from outside, as a user or a caller sees it, so a build
  can't pass them trivially and you don't dictate the design.
- A screen's tests come from its approved mockup: its regions, text and
  controls in their order, at both sizes, phone (412 wide) and desktop
  (1280 by 800), with role and label locators, not CSS classes, and no
  sideways scroll on a phone.
- No screenshot baselines: a page that doesn't exist yet has nothing to
  draw. The build that makes the page makes its screenshots.
- Mark each test as an expected failure naming its task, in exactly this
  form for its runner:
  - Playwright: `test.fail(true, "task N")`
  - pytest: `@pytest.mark.xfail(strict=True, reason="task N")`
  - `node:test`: `{ todo: "task N" }` (it has no strict form, so each
    build is held to taking off only its own markers)
- Say at the top of each test file that its tests are locked: a build may
  only remove the marker from its own task's tests, and never edits,
  loosens or deletes one.
- A criterion you can't test as the spec words it: name it in the pull
  request's body and say why. Never test a narrower version quietly.
- Tests only: no feature code, and nothing that already exists changes.
- Run `scripts/check.sh` (or the repo's own checks, where it has no such
  script), all of it: the tests pass with their markers in. Commit and
  push each step that passes.

### Lessons from reviews

- Mark each test with the last task it needs, and re-mark it when tasks
  move, so the build that finishes it is the one that takes the marker off.
- Test a task's own output (its own line, its own field), not a word an
  earlier part may print too, or an earlier build passes it early.
- A test that needs a part not built yet fakes the missing module, never
  names a real part a later task builds.
- An age or time in a test's comment is checked against the harness's
  own "now" as you write it.
- A spec that bans a phrase gets a test failing on that phrase anywhere
  in the output, not only in its first form.
- A mockup's rows "written from" real data get a test now that every row
  has its data, not one that waits for the screen's task.
- A test that only looks for words can't catch a false sentence: name in
  the body any criterion that only reading the text can hold.
- A part of a page the browser draws from a server's answer gets a test
  that reads its text: screenshots and server tests don't cover it.
- Test a date window ("weekly, on a chosen day") on a day that isn't the
  calendar week's last, so counting the calendar week fails.

## The pull request

- One pull request, tests only, opened ready (not a draft), with no
  label, once every criterion has its tests. Until then, push each step to
  the branch and keep the issue's comment saying where the tests stand.
- Its title says what it adds. Its body, the record of what it adds,
  follows `.github/pull_request_template.md` where the repo has one, and
  says: "Adds acceptance tests for A1 to An, each marked as an expected
  failure naming its task; nothing existing changes." Then any criterion
  that couldn't be tested as worded and why, the check's last lines,
  `Closes #N` for the job's issue, your session's link where you have
  one, and `## After merge` last, as `docs/WORKING.md` says.
- The tests carry skip markers (`test.fail(`, `xfail` and the like), so
  the body says what and why ("the new acceptance tests carry
  expected-failure markers until their tasks are built"). No label is
  needed. Codex reviews a pull request opened ready by itself: answer
  its findings as `docs/working/review-findings.md` says.

## Before you end

- Stay with the pull request until its checks have answered and it has
  merged. A red check goes to `docs/working/red-check.md`; Codex's
  findings to `docs/working/review-findings.md`.
- No task of the plan is built before it has merged. Once it has, tell
  Justin in the chat that the plan's tasks can be built now, starting with
  the lowest-numbered issue labelled `ready` that may start.
- If you must stop before it merges (waiting on a merge that needs his
  yes), leave `in-progress` on the job's issue and say in a
  comment where the tests stand and what the next step is.
