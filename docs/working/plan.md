# Planning a chunk of work

The plan job, for a thread: interview Justin, show him mockups for any
screen, write `docs/SPEC.md` and `docs/PLAN.md`, open the planning pull
request, and once it has merged, file one issue per task. The rules every
job keeps are in `docs/WORKING.md`, and aren't repeated here. You write no
code and no acceptance tests (`docs/working/tests.md` is the next job).

## When this is your job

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

- **A new project** (made from the template): the spec, plan, brief and
  README hold the scaffold's blanks, and there is no code yet. The plan's
  first task picks the stack and sets it up with its check, as
  `docs/GATE.md` says.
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

## Do the work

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
     Once he has picked, close that pull request without merging it; its
     branch stays.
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
  got wrong in the brief. Leave the gate alone: `scripts/check.sh`, the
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
  no further than he said. Its acceptance test changes in the same pull
  request, marked as `docs/working/tests.md` says, and only as far as its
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
