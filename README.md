# project-template

The GitHub template repository every new project of Justin's starts from.
Every new project starts the same way, with the base and nothing else:
a `CLAUDE.md` skeleton, an `AGENTS.md` with the review guidelines Claude
follows, planning templates (`SPEC.md`, `PLAN.md`, the `docs/progress/` folder), the six
working documents, `scripts/check.sh` as the one gate, committed hooks, the
org's four shared CI callers (`check`, `auto-merge`, `after-merge`,
`conflicts`),
`dependabot`, and `docs/GATE.md`, the standard every project's check is
built to. There are no per-type starter kits: each app's own project picks
what to build it with, sets that up with its check as its first pull
request, and says why in a sentence (Justin, December 10, 2026: "just do
the base to keep it simple"). The template's own CI scaffolds the base and
checks the result.

Decisions baked in: no review gate; `check` is the only required status;
auto-merge everywhere, by the org's merge bot, so no repo needs a secret of
its own; nothing lands on `main` but a merged pull request; tasks are
GitHub Issues, one issue per PR; builds happen in GitHub, not on a box; a
session self-checks with `check.sh` before every PR; every app gets an API
for Justin's assistant, planned in its first version and documented in `docs/API.md`;
Claude handles PR reviews; nobody runs steps on a machine after a merge,
because servers pull merged code and apply it by themselves (a first-time
setup step is a script under `deploy/setup/`, and a PR's after-merge
section is `none` or a `- [ ] Needs Justin:` line); and Justin reads no PR.

The spec and plan are `docs/SPEC.md` and `docs/PLAN.md`. The first spec's
eleven criteria are said there in short (its full text is in git history);
the plans made since keep counting from them: "Working method in every
repo" (December 6, 2026, criteria A12 to A26), the working method written
down as plain documents that every repo carries, so a Claude session can
plan, build and fix there from the documents alone (see "The working
documents" below); "Base only" (December 10, 2026, A27 to A30), which
took the stack recipes away; "The merge flow" and "Plain names" (December
11, 2026, A31 to A41).

## The working documents

**What they are.** Six plain documents that say how work is done in a
repo: `docs/WORKING.md`, the one every session reads first, and five under
`docs/working/`, one per job (`plan.md`, `tests.md`, `build.md`,
`red-check.md`, `review-findings.md`). Each repo's `CLAUDE.md` has one line
pointing at them: "Before any work here, read `docs/WORKING.md`: it says
how work is done." A thread is a Claude session started by Justin or by one
of his Claude projects; there is no other kind.
Each job document ends its "Do the work" part with lessons from reviews:
short rules taken from what past reviews found, so the same slip isn't
made twice.

**The text lives here, once.** The source is `recipes/base/docs/`, with
identical copies at this repo's root so sessions working on the template
follow them too. Every other repo holds the same bytes: nothing is filled
in per repo. A change to the wording is a pull request here, and it needs
Justin's tap.

**How a copy reaches a repo.**

- A new project gets them from the scaffold, like every other base file,
  with the pointer already in its `CLAUDE.md`.
- An existing repo gets them from the org's bot (a follow-up still to be
  built in `poob-labs/org`): when the source changes, or a repo is switched
  on, the bot opens a pull request from the branch `org/working-docs` that
  writes the six documents and adds the pointer.
- `actions/working-docs/` is the copy check other repos' CI runs from here.
  It compares a repo's six documents and its pointer line with the source,
  and goes red, naming each problem, when a copy is missing, behind, edited
  or has extra files. It runs nothing from the repo it checks.

**What is and isn't enforced.**

| Rule | Enforced today? |
|---|---|
| A new project starts with exact copies and the pointer | Yes: the scaffold test checks the base |
| This repo's root copies match `recipes/base/`, and both briefs have the pointer | Yes: this repo's own check |
| The documents never send a session to `.claude/`, another session or anyone retired, and hold no blanks | Yes: this repo's own check |
| Another repo's copy stays in line with the source | Not yet: the copy check exists, but the org's gate has to call it (follow-up F2 in `docs/SPEC.md`) |
| The wording changes only on Justin's yes in the chat | No: written instructions only. There is no label any more; a PR that changes it stays a draft until he says yes |
| What the documents ask a session to do (one job at a time, drafts until ready, and the rest) | No: written instructions only. `docs/WORKING.md` lists which is which |

## How it's laid out

Two halves:

- **`recipes/base/`** is what a new project gets, and nothing else under
  `recipes/` is allowed: the root check fails on anything but `base/`.
- **Everything else** belongs to the template itself: its own brief,
  README, progress log, plan copies, scaffold and check. None of it ends
  up in a new project.

## What a new project gets

What it starts with, in `recipes/base/`:

| File | What it's for |
|---|---|
| `CLAUDE.md` | The brief every session reads first, under 100 lines, in nine sections: what it is, Commands, Done means, Where we are, Conventions, Gotchas, Deploy, Pull requests, Don't touch. Blanks are marked `TODO(newproject)`: the scaffold fills the name; the first build fills the commands, conventions, gotchas and deploy path for its stack, and planning fills the rest. Its planning line points at `docs/GATE.md`. |
| `README.md` | The new project's README: what it is, Run, Test, Deploy, Pull requests. The scaffold fills the name; the first build fills Run, Test and Deploy. Its "Pull requests" says Claude handles reviews and what the after-merge section holds now (below). |
| `AGENTS.md` | What Claude reads: it reviews every pull request first, by the `## Review guidelines` here, the same asks as Claude's reviewer. It reads `docs/SPEC.md` and the issue the PR closes, and flags a criterion built narrower than the spec words it, a criterion with no test that would fail without the change, any change to the locked acceptance tests other than a build removing its own task's expected-failure marker, changes the issue didn't ask for, and a secret in the diff. It skips style, naming and formatting. Short on purpose (under 40 lines, the scaffold test holds it there), since it's read on every review. |
| `docs/SPEC.md` | Blank spec: goal, who it's for, out of scope, numbered acceptance criteria, the Assistant API, deploy path, risks. The planning session fills it. The Assistant API section has a blank each for the base path, the auth (tailnet only, no secret in the repo), the summary read, the detail reads, the writes the assistant feeds, and where it's documented (`docs/API.md` or the README). A spec change after the plan merges is a question to Justin in chat, then its own PR. |
| `docs/PLAN.md` | Blank plan: architecture, then milestones with one numbered task list, each task naming the criteria it covers. The planning thread turns each task into an issue, so its shape is spelled out at the top. |
| `docs/WORKING.md`, `docs/working/` | The working method: how a session plans, writes tests, builds, fixes a red check and answers a review, six documents with the same bytes in every repo (see "The working documents" above). The brief's opening paragraph points at `docs/WORKING.md`. |
| `docs/GATE.md` | What a good gate has, so every project's check is built to one standard whatever its stack: how to pick the stack (the plainest that fits, said to Justin in a sentence, never asked of him), what the check's part defines, the standard (under two minutes, the same everywhere, pinned, tests with a coverage floor that only goes up, property tests for pure logic, a smoke run that boots the real thing, screenshots for pages), and what the first pull request holds. |
| `docs/progress/` | Progress, one file per pull request, so two open PRs never change the same lines. It starts with a README saying the shape; `docs/PROGRESS.md` is one line pointing at it. |
| `.github/pull_request_template.md` | Every PR body: `Closes #N`, the `check.sh` output, the docs boxes, and `## After merge` last. That section is `none`, or lines that start `- [ ] Needs Justin:` for the rare thing only Justin can do (a secret only he can create). Nobody runs steps on a machine after a merge any more: servers pull merged code and apply it by themselves, and a first-time setup step is a script under `deploy/setup/` that the server runs once by itself, never an after-merge step. Every repo's CI reads that heading. The brief and the README's "Pull requests" say the same. |
| `.gitignore` | The basics: `.env` files, local Claude settings, OS and editor clutter, logs. The first build adds its stack's entries. |
| `scripts/check.sh` | The one gate. It looks for blanks left unfilled, then runs the project's lint, tests and a smoke run that boots the thing, and ends with a short summary (the last lines go in the PR body). While the project is still being planned (no dated entry in `docs/PROGRESS.md` yet), blanks are allowed in `CLAUDE.md`, `README.md`, `docs/SPEC.md` and `docs/PLAN.md`; after that, any blank fails. `scripts/check.sh --install` installs the project's dependencies. The project's own part sits between two marker lines. It ships empty, so a new project's lint, test and smoke steps fail on purpose until its first build writes that part, saying so and pointing at `docs/GATE.md`. Optional steps a project can add: a visual step for pages, an image step for a service, and `--mutation`, never part of the gate. |
| `.claude/settings.json` | Committed Claude Code settings. When a session tries to stop, `check.sh` runs, and if it fails the session has to keep working. When a cloud session starts, dependencies get installed. No Claude credit lines on commits or PRs. Claude's file tools refuse to read `.env` files: a speed bump, not a lock, since a shell command could still read one. |
| `.github/workflows/check.yml` | The one required status, `check`: one job that runs the org's shared gate (`poob-labs/org/actions/gate`). It checks the PR body (it must end with an `## After merge` section holding `none` or `- [ ]` steps), then, once the PR isn't a draft, runs `bash scripts/check.sh --install` and `bash scripts/check.sh` and waits up to ten minutes for Codex's review. Each part also posts its own status on the PR's commit (`check/pr-body`, `check/gate`, `check/codex`), so a thread can tell which part is red. Runs on every PR and every push to `main`, on the runner the org's `CI_RUNS_ON` setting names, with a 15-minute limit. |
| `.github/workflows/auto-merge.yml` | Turns on auto-merge (squash) when a PR opens, reopens or a draft is marked ready, so a green PR merges itself. The org's merge bot does it, with a key kept in the org's secrets, so a repo sets up no secret of its own; and since the bot merges, the merge starts the workflows on `main` (a service's release). It acts only when the repo's `merge` property is `auto`. |
| `.github/workflows/after-merge.yml` | After a merge, labels the PR `after-merge` if its after-merge section has real steps (the org's shared action, which also makes the label). |
| `.github/workflows/conflicts.yml` | After each merge to `main`, leaves one comment on every open PR the merge put in conflict, so the thread watching it hears and merges `main` in (the org's shared action). |
| `.github/dependabot.yml` | Every Monday at 6am (New York time), at most one PR per kind of package, bundling all its updates: one that moves the pinned actions to their newest release, and one for each kind the first build adds for its stack (npm, pip, a Docker base image). No two touch the same file, so they never conflict. Each kind keeps at most one PR open, so a red one gets next week's updates instead of company. Each merges itself once green: no label is needed (the org dropped its change guard on December 11, 2026). |

The four workflows are the org's shared callers: copies of `poob-labs/org`'s `templates/workflows/`, byte for byte, which run the org's own actions from its `main`. Since December 11, 2026 there is no change guard and no label: a draft PR gets only the body check and a red `check` until it's marked ready; then the gate runs the check once, waits up to ten minutes for Codex's review, and a green PR with every review conversation resolved merges itself. The exact rules live with the gate in `poob-labs/org`. Outside actions (`actions/checkout`, `actions/create-github-app-token`) are pinned to full commit SHAs, and each workflow asks only for the permissions it needs.

### The scaffold

`scripts/scaffold.sh` turns a copy of the template into a new project. It runs once, in a clone of the new repo, on a branch, and the result reaches `main` in the project's first pull request:

```
scripts/scaffold.sh --name NAME
```

`--name` is the project's name, as its repo is called. It heads `CLAUDE.md` and `README.md`. The old `--stack`, `--service` and `--deploy` flags are gone: given one, it says so and stops.

What it does: copies `recipes/base/` into a temp folder, fills the name, checks that every other blank sits only in `CLAUDE.md`, `README.md`, `docs/SPEC.md` and `docs/PLAN.md` (where the new project's check allows them until planning is done), then replaces everything but `.git` with that, so nothing of the template's own survives: not this README, not `recipes/`, not the scaffold itself. It adds a short `.scaffolded` note (name, date) and stages everything, `scripts/check.sh` marked executable.

It refuses, and changes nothing, when it's run on `main`, when the folder has anything git would lose (uncommitted changes, files git doesn't track, ignored files such as `.env`), or when it isn't a git checkout at all. Run it a second time and it sees `.scaffolded`, says the project is already scaffolded and stops without error, on `main` too once the pull request has merged; asked for a different name, it refuses.

Never run it in your own checkout of the template: it would replace it (`git reset --hard` undoes that before a commit). The test below runs it in temporary copies.

### Starting a new project

1. **Justin presses New app** in the org: [Actions, new-app, Run workflow](https://github.com/poob-labs/org/actions/workflows/new-app.yml). It makes a private repo in `poob-labs`, copies this template's `main` into it, and turns on its rails (the `check` gate, auto-merge). He then makes the app's Claude project on that repo.
2. **The app's first build**, a thread in that project, on a branch: `scripts/scaffold.sh --name NAME`; then it picks the stack for the app (and tells Justin why in a sentence), sets up the smallest thing that runs with a test, writes the check's part to `docs/GATE.md`, fills the stack's blanks, and runs `scripts/check.sh --install && scripts/check.sh` until it passes.
3. **One pull request** carries all of that into `main`. It changes `scripts/check.sh` and deletes the template's own tests, so its body says what the gate now runs and why. Once green and marked ready, it merges itself.

What the tests prove, and what they can't. `test/scaffold_test.sh` plays the git side against a stand-in repo on disk whose `main` holds the template (as New app copies it) and refuses every push, as the org's ruleset does: the scaffold runs on the branch and refuses `main`; the branch pushes while a push to `main` is refused; the branch holds exactly the base; and squashed onto `main` it's exactly the new project. Only a real new repo can prove the rest: the shared gate and merge bot in a brand-new repo, and the guard wanting exactly `ci-change`.

The template's own, at the root:

| File | What it's for |
|---|---|
| `CLAUDE.md` | The brief for sessions working on the template, including how to change the base without breaking new projects. |
| `docs/SPEC.md`, `docs/PLAN.md` | The template's own spec and plan: the first eleven criteria in short, then everything planned since in full (criteria from A12, tasks from 18). Not copies of the base files of the same name. |
| `.claude/agents/reviewer.md` | A read-only reviewer a session can run on a pull request here: it reads the diff against the spec and the issue, and changes nothing. |
| `docs/progress/` | The template's own build log, one file per pull request; the entries before December 11, 2026 are together in its oldest file. |
| `.github/pull_request_template.md` | An exact copy of the base one, for the template's own PRs. |
| `.claude/settings.json` | An exact copy of the base one. Here, the Stop hook runs the fast part of the template's own check, and the start hook installs the check's tools. |
| `.github/workflows/` | The same four shared callers as the base, byte for byte; the root check fails if either folder holds anything else. Here the gate runs the template's own `scripts/check.sh`, which with no flag in CI runs all of it, and `--install` gets actionlint without Go. Sessions treat the copies under `recipes/base/` as CI files too, since a change there reaches every future project. |
| `.github/dependabot.yml` | The template's own, every Monday at 6am (New York time) like a new project's. The template pins only actions now: each is bumped in the root workflows and in `recipes/base/` in one PR, so the copies never drift apart (two actions are pinned, so at most two PRs). |
| `scripts/check.sh` | The template's own check, below: shellcheck on every script, `recipes/base/CLAUDE.md` under 100 lines with exactly its nine sections, the shared callers in both workflow folders, every root copy identical to its base file, a lint of every workflow, both `settings.json` files, both `dependabot.yml` files (and the weekly bundles' shape, its test below), nothing under `recipes/` but `base/`, the copy check's test, the install test, the scaffold test and the plans' acceptance tests. |
| `scripts/scaffold.sh` | The scaffold, above. It never reaches a new project: it replaces itself. |
| `test/dependabot_test.sh`, `test/dependabot.schema.json`, `test/dependabot-root.schema.json` | The weekly bundles' test, in the fast part: a new project's `dependabot.yml` (base's, alone and with an entry added as a first build adds its stack's) lists each kind of package once and matches the first schema (weekly, Monday 6am New York time, one folder, one group that takes every package and every kind of update, at most one open PR, no multi-ecosystem group); the template's own matches the second (the same day and time, one PR per action across both folders, at most two open); and each schema refuses each of those rules broken. |
| `test/install_test.sh` | The test of `scripts/check.sh --install`'s actionlint: in an empty cache folder, with Go out of reach, it gets the release binary, checks its SHA-256 and runs it; with the pinned checksums changed it refuses the download and leaves nothing behind; on a platform with no pinned binary it builds with Go, and with no Go it says Go is needed. |
| `test/acceptance/` | The acceptance tests of the plans made since the first (`docs/SPEC.md`), written before the build, one or more per criterion, named for it (`A25: ...`), in Node's own test runner. Each is marked as an expected failure naming the task that will make it pass (`{ todo: "task 21" }`), and a build takes off only its own task's markers. They're locked: nothing else in them changes. |
| `test/scaffold_test.sh` | The scaffold's test, about two seconds, no network or Docker. It copies the template into a temp folder, scaffolds it on a branch, and checks the result: exactly base's files and `.scaffolded`, nothing of the template's; `.github/workflows/` holding exactly the three shared callers, which actionlint passes, with no `AUTOMERGE_TOKEN` and no secret read but the org's merge bot key; every file base's byte for byte but the name heading; every other blank only in the four planning files; `docs/GATE.md` there and the brief pointing at it; `AGENTS.md` with its review guidelines; the after-merge wording in the PR template, brief and README; the six working documents and the copy check passing; staged, `check.sh` executable, a second run harmless; and the new project's own check failing as it should, with lint, test and smoke each saying the body is missing and pointing at `docs/GATE.md`. Once, it checks the working documents as a set, plays the first pull request against a stand-in repo whose `main` refuses pushes, and checks every refusal and bad argument, the old flags included. |
| `.gitignore` | The template's own; same basics. |

## Checking the template

`scripts/check.sh` at the root is the template's own check (spec A10). It
has three parts:

- **The fast part**, a few seconds, no network needed: shellcheck on every
  script; `recipes/base/CLAUDE.md` under 100 lines with exactly its nine
  sections; the pointer line in both briefs; the root's and base's
  `.github/workflows/` each holding exactly the four shared callers;
  every root copy identical to its base file; actionlint on every
  workflow, which also runs shellcheck on the scripts inside them; both
  `.claude/settings.json` files (valid, with the Stop and start hooks, no
  Claude credit lines, `.env` reads denied, and every hook command plain
  `sh`, which is what runs it); both `dependabot.yml` files against
  Dependabot's own rules and their weekly bundles' shape
  (`test/dependabot_test.sh`); nothing under `recipes/` but `base/`; and
  the copy check's own test (`test/working_docs_test.sh`).
- **The install test**, a few seconds: `scripts/check.sh --install` gets
  actionlint without Go, as the release's binary checked against its
  pinned SHA-256, and refuses one whose checksum is wrong
  (`test/install_test.sh`). It needs the network.
- **The scaffold test and the acceptance tests**, about half a minute:
  `test/scaffold_test.sh` (above), and `test/acceptance/`, run with Node's
  own test runner. An acceptance test still marked with its task's
  expected failure can fail without turning the check red; any other
  failure does, and only those show their detail.

| Who | Runs | Which part |
|---|---|---|
| CI: the shared gate in `check`, on every PR and every push to `main` | `bash scripts/check.sh --install`, then `bash scripts/check.sh` | All of it |
| A session, before every PR | `scripts/check.sh` | All of it |
| The Stop hook, whenever a session stops | `scripts/check.sh` | The fast part |
| Anyone wanting a quick look | `scripts/check.sh --fast` | The fast part |

The Stop hook, a session and CI all type the same command, so how does the
check tell them apart? Claude Code sets `CLAUDE_PROJECT_DIR` for hook
commands but not for a session's own commands, and with no flag the check
runs only the fast part when it's set, unless `CI` is set too (GitHub sets
it for every job), so CI always gets all of it. That keeps the root
`.claude/settings.json` an exact copy of the base one, and the root
`check.yml` an exact copy of the org's, which passes no flag.

`scripts/check.sh --install` installs the tools: shellcheck, actionlint
1.7.12 and check-jsonschema 0.39.0 (from PyPI, which carries Dependabot's
rules inside it, so checking needs no network). actionlint is the release's
own binary for Linux and macOS (Intel or ARM), downloaded from its GitHub
release and checked against the SHA-256 pinned in `scripts/check.sh` before
it's used, so no Go is needed: the shared `check.yml` sets none up. On any
other machine it's built with Go, which checks the download against Go's
public list of module fingerprints. The last two go in
`~/.cache/project-template/` and install once. Cloud sessions run
`--install` when they start, and CI before the check. Dependabot can't see those two
version pins, so moving one is a hand edit at the top of
`scripts/check.sh` (for actionlint, with the four checksums from the
release's checksums file), with the reason in the PR body.

## When a PR waits

`check` is the only status a PR needs, and auto-merge is on, so most PRs
merge themselves. None needs Justin to read or verify it, and no label
holds one. A PR waits in four cases:

- **It is a draft.** `check` is red on a draft and runs in full once the
  PR is marked ready.
- **The after-merge section is missing or malformed** (`check/pr-body`).
  Whoever opened the PR fixes the body, and `check` runs again.
- **A review conversation isn't resolved.** Codex's findings are answered
  and resolved first (`docs/working/review-findings.md`).
- **It conflicts with `main`.** A comment on the PR says so after the
  merge that caused it.

A PR that changes CI or weakens the tests (deletes or drops one, lowers
the coverage floor, adds a skip marker) says what and why in its body.
The rules are the shared gate's, in `poob-labs/org`.
