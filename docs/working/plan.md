# Planning a chunk of work

The plan job. Justin plans with Codex ("When Codex plans", at the end), and a
thread checks that plan, then files one issue per task. Asked to plan instead, a
thread interviews Justin, shows him mockups for any screen, writes
`docs/SPEC.md` and `docs/PLAN.md` and opens the planning pull request. The rules
every job keeps are in `docs/WORKING.md`, and aren't repeated here. You write no
code and no acceptance tests (`docs/working/tests.md` is the next job).

## When this is your job

- A draft pull request titled `Plan: ...` from a branch that starts
  `codex/plan-` is open, and you were started for it or Justin said the plan is
  up. Codex wrote it with him; you check it ("A plan Codex wrote").
- Justin wants something new planned: a new project made from the
  template, or the next chunk of work on a repo that already exists.
- Justin wants a plan that already merged changed: a task reworded, split,
  added or dropped, or a criterion changed. That's this job too, done the
  way "Changing a plan that merged" says below.

If he says to decide everything yourself, skip the interview and the
mockup pick, and say what you chose in the spec and the pull request.

## Read

`CLAUDE.md`, `docs/WORKING.md`, `README.md`, `docs/SPEC.md`,
`docs/PLAN.md`, `.github/workflows/`, `scripts/check.sh`, and the open
issues, milestones and pull requests. For a change to a merged plan, also
the plan's issues, open and closed: which tasks are built, which are being
built, and which wait.

Then see which kind of plan this is:

- **A new project** (made from the template): its first build has merged
  (the scaffold, the stack and its check, as `docs/GATE.md` says), and the
  spec, plan, brief and README still hold the planning blanks. If the
  scaffold hasn't run yet (the repo still holds `recipes/`), plan nothing:
  the first build comes first, since the scaffold replaces the spec and
  the plan. Tell Justin.
- **A repo that already exists**: plan the next chunk and keep what's
  there. New criteria and milestones go at the end, and task numbers keep
  counting from the last one. No spec or plan yet? Make them in the shapes
  at the end of "Do the work".

If a ready pull request doesn't merge itself here (the `merge` property,
in `docs/WORKING.md`), plan fewer, larger tasks, and tell him so first.

## See what's there already

First claim the job as `docs/WORKING.md` says: the issue Justin named, or
one you file titled `Plan: <the plan's name>`, with `in-progress` on it
(never `ready`, which is for a plan's tasks). Then look for earlier work:

- **No branch yet:** start one from `main`.
- **A branch, but no pull request:** an earlier thread ran out of time.
  Carry on from the branch and the issue's last comment.
- **An open pull request:** if it's red, make it green on the same branch
  (`docs/working/red-check.md`); if it's green, see that the plan is
  complete, then wait with it as "Before you end" says.
- **A merged planning pull request:** file the issues it still lacks
  ("Filing the issues"), and the job is done. Closed without merging: ask
  Justin whether the plan is still wanted.
- **A `needs-justin` issue of this job that Justin answered:** his answer
  is in its comments or in the chat. Carry on with it, and close that
  issue once it's settled.

**Codex's draft plan** is the job you carry on, not a job in your way:

- Read its changed files first. Only the plan's files ("When Codex plans") make
  it a plan: if it changes anything else, change nothing, tell Justin which
  files, and stop. The branch's name only finds it.
- Put `in-progress` on the plan's issue (file it, and add `Closes #N` to the
  body, where Codex couldn't). Comment there with your session's link, the pull
  request's number and the commit you are checking: that is your claim. Then
  read the issue's comments again: the earliest claim for the pull request wins,
  whatever commit it names, so if yours isn't it, stop and say so in one line. A
  later push changes which commit is checked, never whose plan it is.
- Only a thread the project's chat starts on Justin's word takes a plan over
  from the thread that claimed it, before the merge or after it, saying so in a
  comment. Started again after the merge, file only the issues still missing.

## Do the work

### A plan Codex wrote

Don't interview Justin or redo the screens: the plan's decisions are his. The
parts after this one are for a plan you write yourself, and are what you check
Codex's against.

- **Check** the shapes "The spec and the plan" gives; every criterion testable
  from outside and covered by a task; every way a thing can be done named in its
  criterion; every screen's task naming its approved mockup, its HTML and both
  pictures there; the Assistant API and the dependency checks where the plan
  needs them; the repo as it is (the code, the spec's criteria, tasks built or
  being built, the brief's gotchas, "Lessons from reviews"); and the diff: no
  secret.
- **Only shape** (a number, a task's paragraph form, the body's sections): fix
  it on the same branch, changing no meaning, and say each fix in one comment on
  the pull request.
- **A tier is not shape:** it sets the issue's label and how long a build stays
  with Codex's review. Write a missing `Tier:` line only where the task plainly
  fits one tier, the larger where two could fit, and name it in your comment and
  to Justin. Never lower one Codex wrote; too low, or unclear, is substance.
- **A changed criterion's test** (the body lists them under `Changed
  criteria:`): change it on the same branch before you mark the pull request
  ready, marked as `docs/working/tests.md` says and only as far as the criterion
  changed. You add no other file to Codex's plan; a new criterion's tests stay
  the tests job's.
- **Other repos' drafts,** where the plan names them: read each that your
  session can open, changing nothing there, and tell Justin which you
  couldn't. They must say the same of what crosses and of the order; a
  difference is substance. Plans may merge in any order, but no task that waits
  on another repo's task is built before that one has merged.
- **Substance** (a criterion that can't be tested as worded, a criterion that
  names one way where the repo has several, a clash with the spec or the code, a
  decision left open, a task too large for one session) is never yours to
  settle. Tell Justin in the chat, as one short numbered list in plain words
  with your pick for each; it stays a draft until he answers there or Codex
  pushes the change. Two rounds at most, then the plan goes ahead as Justin
  says.
- **A clean plan:** run the repo's check, read the newest commit again and check
  any push since your own look, then mark it ready (`docs/working/build.md`
  has the command): this draft waits on your check, not on Justin's yes. Tell
  him for his information, not his approval: the link, three lines of summary
  and what you fixed. It merges itself where the repo's `merge` is `auto`;
  elsewhere Justin merges.
- **Once merged,** file the issues ("Filing the issues") and say the next job is
  the acceptance tests. Nothing is built from the pull request's text: a build
  reads the merged plan, on `main`.

### The interview

Ask until you could write every acceptance criterion as a test. Dig into
what he hasn't thought about: who uses it, where it runs, the data, edge
cases, what it must never do, what "done" looks like.

- Three to five questions a message, numbered, each answerable in a few
  words, in plain words. Offer choices with your pick marked. A term you
  can't avoid gets five words of explanation.
- Don't ask what the repo answers or what a sensible default covers: state
  the default, and he can say otherwise.
- Cover the Assistant API (below): what the assistant should read at a
  glance, what it should feed in, where it answers, and, for money or
  other private data, what keeps it private.
- Say roughly how many rounds are left (usually two to four). Stop as soon
  as the spec can be written. While you wait, end your turn; don't nag.
- Record his answers in the spec as his decisions, with the date.

That, the mockup pick and what you truly can't decide are all you ask him.

### Mockups first, for any screen

When the plan adds or changes a page, a view or a layout, show it to him
before the spec is final: it is his one look at the work.

- Make two to four options, each a real rendered screen: self-contained
  HTML (inline CSS and script, made-up data, no fonts from a CDN), in the
  project's look, each with a one-line note. Phone first (412 wide), then
  desktop (1280 by 800). No real company's logo or branding.
- Show them where he can open them on his phone, the first way that works:
  1. The **Artifact** tool, if you have it: one private page holding every
     option. It opens in the Claude app.
  2. **Pictures on GitHub**: render each option at both sizes with
     Playwright, commit the HTML and the pictures to
     `docs/mockups/<short name>/options/` on a branch of their own (your
     branch's name with `-mockups` after it), open a draft pull request
     from it titled `Mockups for plan "<the plan's name>"`, and post the
     pictures in it as images:
     `![B, phone](https://github.com/<owner>/<repo>/raw/<commit sha>/docs/mockups/...)`.
     Once he has picked, close that pull request without merging it.
  3. A **preview pane**, if your app shows one.
- He picks one or mixes them; show a mix again. Commit the approved HTML
  and its two pictures to `docs/mockups/<short name>/approved/` on your
  planning branch.
- The pick becomes acceptance criteria: the screens, what each shows and
  in what order, at both sizes, pointing at the approved pictures. No
  screen's task starts before its mockup is picked.

### The Assistant API

Every project gets an API for Justin's assistant, planned in the first
version and built with the features (Justin, Nov 9, 2026). A spec with a
`## Jarvis API` section, the old name, keeps it until its project next plans.

- **Read**: one summary endpoint (the at-a-glance answer, small JSON) and
  detail endpoints behind it. Stable field names, ISO 8601 dates.
- **Write**: endpoints the assistant feeds (a balance Justin tells it, a
  task): validated, safe to retry (an id the caller picks, or a `PUT` to a
  known one), answering with the record as stored. Where the app versions
  its records, a stale version gets `409`, not an overwrite.
- **Where it answers**: where the assistant can reach it through its
  configured connector, nothing opened wider. Your pick goes to Justin in
  the interview, with the other ways beside it.
- **Auth**: reuse what the stack has (its auth, paths, error shape). With
  none, the spec says how the assistant authenticates with no secret in
  the repo. A token (for money or other private data) lives on the server
  as an environment variable, which Justin adds himself.
- **In the spec**: a `## Assistant API` section (base path, auth, and per
  endpoint: method, path, what it takes and returns, its errors), and
  numbered criteria for it.
- **In the repo**: `docs/API.md` (a README section, for a tiny app):
  base URL, auth, each endpoint with an example request and answer.
- **In the plan**: its tasks sit in the first version's milestones, next
  to the features whose data they serve, not in a last one of their own.
- No server of its own (a static site, a tool)? It still gets an API. A
  first-time setup is a script the server's puller runs once by itself.
- A repo that has none yet: propose it in the interview, as your pick.

### The spec and the plan

- `docs/SPEC.md`: numbered acceptance criteria (`**A1.**`, `**A2.**`),
  each testable from outside: what a user or a caller sees, not how the
  code does it. Numbers never change; a dropped one is struck out
  (`~~A4.~~`).
- **Every way a thing can be done:** a criterion about something that can be
  done in more than one way or place (a page, a chat command, the Assistant API,
  a job on a timer) names each one, and for each says what happens when it
  works, when it is refused and when only part of it works. A way that isn't
  supported is named as not supported. A small table is the usual shape.
- `docs/PLAN.md`: the architecture (the pieces, a file tree, the
  decisions), then the milestones and one numbered task list in build
  order, in exactly this shape, since the issues are filed from it:
  - milestones are `### M1: short name` headings under `## Milestones`;
  - tasks are `N. **Title.** What to build, enough for a session that has
    read only CLAUDE.md, the spec and this file. Covers A1, A3.`, wrapping
    onto lines indented three spaces. The bold title stays on the task's
    first line, and a task is one paragraph, with no blank line in it.
    Numbers keep counting across milestones and never change;
  - each task ends with three lines of its own, inside its paragraph and
    indented like the rest, in this order:
    - `Tier: small`, `Tier: normal` or `Tier: risky`. Small can't hurt
      (words, a style, a test added); risky is money, secrets, deploys,
      data, what a stranger can reach. When in doubt, the larger tier.
    - `After:` the numbers of the tasks that must merge before this one
      starts (`After: 1, 3`), or `After: none`.
    - `Files:` the files and folders it will likely change, a folder
      ending in `/` (`Files: src/orders.js, test/orders/`). Two tasks whose
      files overlap never build at once.
  - one task is one session and one pull request, a few hours of work at
    most. Every criterion is covered by a task, and a task for a screen
    names its approved mockup.
- **Dependencies**: prefer none (the standard library and what the
  template ships). Each package you add, at an exact version, must be
  clean on OSV and alive on deps.dev:
  ```bash
  curl -s https://api.osv.dev/v1/query \
    -d '{"package":{"name":"<pkg>","ecosystem":"npm"},"version":"<version>"}'  # want {}
  curl -s https://api.deps.dev/v3/systems/npm/packages/<pkg>/versions/<version>
  ```
  (`PyPI` and `pypi` for Python.) From deps.dev: not deprecated, a
  permissive licence, no advisories. Record each choice in the plan's
  architecture: its name, version, why, and that it was checked.
- **A new project**: fill every blank the scaffold left in `CLAUDE.md`,
  `README.md`, `docs/SPEC.md` and `docs/PLAN.md` (`git grep` for `TODO`
  followed by `(newproject)` finds them), and fix whatever the scaffold
  got wrong in the brief. Add the project's first `docs/progress/` file
  here: it tells the check that planning is done, so a blank you forgot
  fails this pull request, not a later build. Leave the gate alone:
  `scripts/check.sh`, the
  workflows and `.claude/settings.json` are CI files, and a pull request
  that changes them says what and why in its body.
- Run `scripts/check.sh` where the repo has one, and fix what it finds.

No spec or plan yet? `docs/SPEC.md` is `# Spec`, a line saying it holds
Justin's decisions, then `## Goal`, `## Who it's for`, `## Out of scope`,
`## Acceptance criteria`, `## Assistant API`, `## Deploy path`,
`## Risks`. `docs/PLAN.md` is `# Plan`, then `## Architecture` and
`## Milestones`.

### Changing a plan that merged

- Numbers are never reused. A new task takes the next number and goes at
  the end (of its milestone, or a new milestone at the end), with its own
  three lines. Work that must come sooner goes into an open task's text.
- A dropped task keeps its line, which says "Dropped:" and why; its issue
  is closed as not planned once the change merges.
- A reworded task whose issue is still open: edit that issue to match
  once the change merges (its title `N. Title` and the task's text), so
  the build reads the same thing in both.
- Leave tasks that are built, or being built, as they are.
- A criterion is added, dropped or changed only when Justin said so, and
  no further than he said. A changed or dropped one's acceptance test
  changes in the same pull request (an added one's tests are the tests
  job's), marked as `docs/working/tests.md` says, and only as far as its
  criterion did. Say in the body what changed and why, and tell Justin
  the same in one line.

### Lessons from reviews

- A spec that sends "what's owed" each cycle also says when something
  already sent goes again, or a loop resends it for ever.
- A feature that keeps answers made under a setting (a model, say) plans
  in the same task what happens when that setting changes.
- Where an ordered "first rule that fits" list sits beside criteria that
  name their own test, say that the named test wins for those.
- Work spread over several runs says what it covers in the end (every
  pair, not only every item), or plainly which cases it can miss.
- A feature that fills something a later step caps at N fills fewer, so
  the user still has room for their own.

## The pull request

- One pull request: `docs/SPEC.md`, `docs/PLAN.md`, the approved mockups
  and, for a new project, the filled blanks. No feature code.
- Open it ready, not a draft, with no label, and only once the plan is
  complete: it can merge itself once green. Until then, push each step and
  keep a comment on the issue saying where the plan stands.
- Its title says what it plans or changes. Its body is the plan's record,
  following `.github/pull_request_template.md` where the repo has one: the
  plan in plain words (the milestones and tasks as a short table, each
  with its tier; for a change, the tasks that changed and how), the
  defaults you chose for him, the check's last lines, `Closes #N` for the
  job's issue, your session's link where you have one, and
  `## After merge` last, as `docs/WORKING.md` says.
- No open questions in it: anything unsettled goes back to the interview
  before the pull request opens.
- Tell Justin in the chat, for his information, not his approval: the
  link, three lines of summary, and that you file the issues once merged.

### Filing the issues

Once the planning pull request has merged, file one issue per task of
`docs/PLAN.md`, in exactly this format, since builds and other tools read
it:

- **Title**: `N. Title`: the task's number and its bold title, the
  title's last period dropped.
- **Milestone**: the heading's text exactly, such as `M1: short name`,
  made when the repo lacks it.
- **Labels**: `ready`, plus `small` or `risky` by the `Tier:` line
  (`normal`, or no line, adds no label). Made when missing: `ready`
  0E8A16, `small` C2E0C6, `risky` B60205.
- **Body**, its four parts joined by blank lines:
  1. ``Task N of `docs/PLAN.md` (spec: `docs/SPEC.md`), milestone M1: name.``
  2. the task's text after its bold title, on one line, without the three
     lines below;
  3. its `Tier:`, `After:` and `Files:` lines as written, one per line;
  4. this, word for word:

     ```text
     **Definition of done:** `check` is green (run `scripts/check.sh` first, where the
     repo has one); the criteria this task covers are met as `docs/SPEC.md` words them;
     README and `docs/progress/` (or `docs/PROGRESS.md`) updated where the repo has them;
     nothing outside this task. One issue per PR: the body says `Closes` and this issue's number, and
     ends with `## After merge` (`none` or `- [ ]` steps).
     ```

- Skip any task that already has an issue (not a pull request) in its
  milestone, open or closed, whose title starts `N. `.
- After a change to a plan: file the new tasks the same way, close each
  dropped task's issue as not planned, and edit each reworded task's open
  issue to match.

The commands, run in the checkout (`gh` fills in `{owner}/{repo}`):

```bash
gh api 'repos/{owner}/{repo}/milestones?state=all&per_page=100' --jq '.[] | "\(.number) \(.title)"'
gh api repos/{owner}/{repo}/milestones -f title='M1: short name'
gh api repos/{owner}/{repo}/labels -f name=ready -f color=0E8A16
gh api 'repos/{owner}/{repo}/issues?milestone=<number>&state=all&per_page=100' \
  --jq '.[] | select(.pull_request | not) | .title'
gh api repos/{owner}/{repo}/issues -f title='N. Title' -F milestone=<number> \
  -f 'labels[]=ready' -f 'labels[]=risky' -F body=@body.md
gh api -X PATCH repos/{owner}/{repo}/issues/<n> -f state=closed -f state_reason=not_planned
```

## Before you end

- Stay with the planning pull request until its checks have answered and
  it has merged. A red check goes to `docs/working/red-check.md`;
  Codex's findings to `docs/working/review-findings.md`.
- Once merged, file the issues, list them for Justin in the chat, and
  tell him the next job is the acceptance tests (`docs/working/tests.md`).
- Stopping before it merges (it waits for his yes, or you must stop)?
  Leave `in-progress` on and say in a comment that filing comes next.
- If Justin wants a change before it merges, make it on the same branch.

## When Codex plans

For Codex, when Justin asks it for a plan: something new or a change to a plan
that merged. A new project is planned after its first build, and that build
isn't yours to plan. A thread checks what you open ("A plan Codex wrote").

- **Read** `CLAUDE.md`, "Rules for every job" in `docs/WORKING.md`, the spec,
  the plan, and the open issues and pull requests. In "Do the work", every part
  from "The interview" on holds for you as it is written. "See what's there
  already", "The pull request" with "Filing the issues", and "Before you end"
  are the thread's.
- **Interview Justin and draw at any time,** even while another job runs: the
  repo doesn't change. His answers go in the spec as his decisions, with the
  date.
- **Screens**, at both sizes, in your chat: two to four options for a new screen
  or layout; one drawing where the change only adds to a screen that exists and
  keeps its layout (he can ask for more). The approved HTML and both pictures go
  in `docs/mockups/<short name>/approved/` either way. A planned screen needs no
  `design` issue.
- **The plan's files** are the only ones you change: `docs/SPEC.md`,
  `docs/PLAN.md` and files under `docs/mockups/`; in a new project (its brief
  still holds the scaffold's blanks) also the planning blanks of `CLAUDE.md` and
  `README.md`, and nothing else in them. No code, no tests, no task issues.
- **A changed criterion that has an acceptance test:** still write no test. List
  each under `Changed criteria:` in the body, and the thread changes the test.
- **More than one repo:** plan the feature with Justin once, then open one draft
  per repo, each complete in its repo's own spec and plan. Each body links the
  others and says in words what crosses between the repos, what each keeps doing
  while the others aren't built, and the order of the builds. A task that waits
  on another repo's task says so in its text: `After:` names only its own repo's
  tasks.
- **Before anything leaves your workspace,** and only once Justin has said the
  plan is final: list the open `in-progress` issues and the open pull requests.
  If either shows another job, open nothing and tell Justin which one is in the
  way. Then branch from the newest `main` and count your criteria and task
  numbers from what is there.
- **The plan's issue:** titled `Plan: <the plan's name>`, with `in-progress` on
  it. Can't file one? Say so on the body's first line, and the thread files it.
- **The pull request:** one, a draft, from a branch whose name starts
  `codex/plan-`, titled `Plan: <the plan's name>`. Its body follows
  `.github/pull_request_template.md`: the plan in plain words (milestones and
  tasks as a short table, each with its tier), Justin's decisions with their
  dates, the defaults you chose for him, `Closes #N` for the plan's issue, and
  `## After merge` with `none`. No open question: what is unsettled goes back to
  Justin first.
- **Never** mark it ready or merge it. A change Justin asks for while it is a
  draft goes on the same branch; once the thread has marked it ready, push
  nothing more: that is a change to a plan that merged. Never write your own
  name with an at sign in a body or a comment.
