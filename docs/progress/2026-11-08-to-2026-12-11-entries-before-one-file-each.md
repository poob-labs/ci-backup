# Progress

A dated, grow-only log. Every session that changes this repo appends one
entry at the bottom, in the same pull request as the change. Never edit or
delete an earlier entry; if one turned out wrong, say so in a new one.

Entry shape:

```markdown
### YYYY-MM-DD: #N short title

What changed and why, in a few lines. What's left, or what the next
session should know ("Nothing left." is fine).
```

## Log

### 2026-11-08: #1 skeleton files (plan task 2)

Added the skeleton every project starts with: `CLAUDE.md` with the nine
sections, the `docs/SPEC.md`, `docs/PLAN.md` and `docs/PROGRESS.md`
templates, the pull request template and a basic `.gitignore` (A2, A3, A7).
Placeholders use one marker, and it appears only where something must be
filled, so task 3's scan can treat every hit as a blank. Left for later:
`scripts/check.sh` and the scan (task 3); the scaffold (task 7) should
delete the comment at the top of `CLAUDE.md` and empty this log for a new
project.

### 2026-11-08: #11 new-project files moved under recipes/base/

The task 2 files moved into `recipes/base/`, which is what a new project
starts from, and the root became the template's own: this log, the
README, a real `CLAUDE.md` with the rules for changing a recipe safely,
`docs/plan/`. Added `recipes/base/README.md`, the README a new project
starts with. The spec change is JustinTiano/jarvis #30, and `docs/plan/`
already carries it. Two notes in the entry above no longer apply: the
comment at the top of the skeleton `CLAUDE.md` is gone (the root brief
does its job), and the scaffold won't need to empty this log, because it
builds a new project from `recipes/` alone. Task 3 waited on this and is
next.

### 2026-11-08: #2 the gate and the hooks (plan task 3)

In `recipes/base/`: `scripts/check.sh` (the placeholder scan, a runner for
the recipe's lint, test and smoke steps, a summary, and `--install`) and
`.claude/settings.json` (Stop runs the check and blocks on failure,
SessionStart installs dependencies in cloud sessions, attribution off,
`.env*` reads denied). At the root: the template's own `scripts/check.sh`
(shellcheck, the base brief's shape, root copies) and an exact copy of the
base settings, so the root Stop hook runs the root check (A4, A5, A10
start). What later tasks need to know:

- The recipe body goes inside `check.sh` between `# >>> recipe body >>>`
  and `# <<< recipe body <<<`, so ci-change's guard on `scripts/check.sh`
  covers it. A body sets `recipe=<stack>` and defines `recipe_lint`,
  `recipe_test`, `recipe_smoke` and optionally `recipe_install`, which
  must skip fast when nothing changed because it runs at every session
  start. The scaffold (task 7) replaces the lines between the markers,
  keeps the markers, and must leave the file executable.
- The scan has a planning phase: blanks are allowed in `CLAUDE.md`,
  `README.md`, `docs/SPEC.md` and `docs/PLAN.md` until `docs/PROGRESS.md`
  has its first dated entry, and after that any blank fails. Without it
  a freshly scaffolded project can't be green (A1), because the scaffold
  can't fill those files. The spec side is JustinTiano/jarvis#31.
- CI (task 4) can run `scripts/check.sh --install` and then
  `scripts/check.sh`, the same two commands the hooks use.

### 2026-11-08: #3 the workflows (plan task 4)

In `recipes/base/.github/`: `check.yml`, `auto-merge.yml`,
`jarvis-todo.yml` (an exact copy of the Jarvis repo's), `pr-body.yml`,
`ci-change.yml` and `dependabot.yml` (A6). At the root: the template's own
`check.yml` and `dependabot.yml`, both on the `own` list in
`scripts/check.sh`, and exact copies of the other four workflows. Every
action is pinned to a commit SHA (actions/checkout v7.0.1). What later
tasks need to know:

- `pr-body` and `ci-change` are reusable workflows that `check.yml` calls,
  and the final `check` job waits on them. Justin chose this over separate
  workflows, because with `check` as the only required status a separate
  failing workflow wouldn't stop a merge. So `check.yml` also runs on
  `edited`, `labeled` and `unlabeled`, and every job skips on a closed PR.
- A recipe that adds a job to `check.yml` lists it in `check`'s `needs`,
  with a timeout, a per-PR concurrency group and the same closed-PR `if:`.
- `ci-change` guards `recipes/*/` copies of the CI files, not only
  `recipes/base/`, so a stack recipe's workflows are covered too (the
  service recipe's `release.yml`, task 9). If the scaffold (task 7) keeps a
  recipe's check body outside `recipes/<stack>/scripts/check.sh`, add that
  path to `is_guarded` in `ci-change.yml`, in both copies.
- The root `dependabot.yml` covers `/` and
  `/recipes/base/.github/workflows` with `group-by: dependency-name`, so one
  PR bumps both copies. Add a recipe's own pins (Playwright) there too.
- Until branch protection requires `check`, `gh pr merge --auto` merges at
  once instead of waiting, because gh treats a PR with nothing required as
  ready. Protection is this PR's after-merge step.
- Task 8's workflow lint can use actionlint, which passes on all ten files
  today and runs shellcheck on the inline scripts.

### 2026-11-08: #4 recipes node and static (plan task 5)

`recipes/node/` and `recipes/static/`, each a complete overlay (A8, two of
four): the check body, lint config, test runner, first test, smoke test,
`.gitignore` lines, README Run/Test text and Dependabot's npm entry. The
root `.github/dependabot.yml` now bumps the recipes' npm packages too, one
PR per package across both recipes, so Playwright stays matched. Tried as
new projects with a throwaway scaffold that applies the rules below: both
pass in the planning phase (node 2s, static 1s once installed), and every
check was broken on purpose to see it fail. What later tasks need to know:

- The overlay shape, for the scaffold (task 7). A recipe is laid out like
  the new project; every file is copied to the same path, except:
  - `scripts/check.sh` is the body fragment, kept there so ci-change's
    `recipes/*/scripts/check.sh` guard covers it. It goes between the
    marker lines, markers kept. Its first line is `# shellcheck
    shell=bash`, which shellcheck accepts mid-file, so the spliced
    `check.sh` stays shellcheck-clean (checked).
  - `.gitignore` and `.github/dependabot.yml` are appended to the base
    file. The Dependabot fragment is indented to sit under `updates:`, so a
    plain append makes a valid file (checked with a YAML parser). Put
    generally: a recipe file at the same path as a base file merges into it,
    between the markers when the base file has them, at the end otherwise.
  - `fill/<field>.md` isn't copied. Its lines replace each line that is
    exactly the blank `<field>` with or without a leading `- `: `run` and
    `test` in `README.md`, `commands` in `CLAUDE.md`. Each fill brings its
    own bullets. With `deploy` filled, a scaffolded brief is 91 lines (node)
    or 92 (static).
- `package.json` and `package-lock.json` say `"name": "new-project"` (twice
  in the lockfile). npm writes the folder's name into a lockfile when the
  name is missing, which would churn on the first install, so the name is
  there; nothing checks it, and the scaffold may swap in `--name`.
- Both bodies define `recipe_install`: `npm ci` (or `npm install` with no
  lockfile), skipped when a checksum of `package.json` and the lockfile
  hasn't changed, then `playwright install --only-shell chromium`, with
  `--with-deps` when `CI` is set on Linux (Playwright's advice for CI;
  GitHub sets `CI`). The node recipe installs Chromium only while
  Playwright is a dependency: a project with no page can drop it, and its
  smoke step never loads it.
- Node's smoke test runs `node .` (package.json's `main`) with `PORT` and
  `HOST=127.0.0.1`, then: exits 0 by itself passes (a script), any other
  exit fails, listening means GET / must answer under 500 and an HTML
  answer is opened in Chromium, neither within 10s fails. The starter
  server reads `HOST` and `PORT` and handles SIGTERM, which matters as PID 1
  in a container: the service recipe (task 9) should set `HOST=0.0.0.0`.
- `node --test` gets an explicit file list (every `*.test.js`, `.mjs`,
  `.cjs` outside `node_modules` and the dot folders): with no arguments it
  would also run `test/smoke.js`, and directories and globs depend on the
  Node version. No test files fails the test step.
- Neither recipe adds `actions/setup-node`; they use the runner's Node.
  ESLint 10 needs 20.19 or newer. If task 8 finds `ubuntu-latest`'s Node
  too old, `check.yml` needs setup-node (a ci-change PR).
- Static: a page that loads a script from an allowed host fetches it during
  the smoke test, so that needs the network. The starter loads nothing
  from outside.
- This PR adds `recipes/*/scripts/check.sh`, which ci-change guards, so it
  needed the `ci-change` label.
- Task 6 (python) follows the same shape: its body in
  `recipes/python/scripts/check.sh`, its `fill/` files, a `pip` fragment
  for Dependabot, and a `pip` entry in the root `dependabot.yml`.

### 2026-11-08: #5 recipe python (plan task 6)

`recipes/python/`, a complete overlay in task 5's shape (A8, three of
four): the check body, `requirements-dev.txt` (ruff and pytest, pinned
with `==`), `pyproject.toml` (metadata, entry point, ruff and pytest
settings), a stdlib starter server with two tests, the boot check, the
`.gitignore` lines, README Run/Test and brief Commands text, and
Dependabot's `pip` entry. The root `.github/dependabot.yml` bumps the
recipe's two packages too, one PR each, so a ruff release that changes the
formatting can't hold up a pytest bump. Tried as a new project with a
throwaway scaffold: passes in the planning phase in 1s, about 6s from
nothing including the install, on Python 3.13 and on 3.12.3 (what Ubuntu
24.04 runners have), with and without git. 18 broken-on-purpose cases each
went red (or stayed green where they should). What later tasks need to
know:

- Everything runs from `.venv/bin/python` (`-m ruff`, `-m pytest`,
  `tests/smoke.py`), so the check needs no global packages, only
  `python3` with its `venv` module. `recipe_install` works like `npm ci`:
  when `requirements-dev.txt` or `requirements.txt` changes (a `cksum`
  stamp in `.venv/.check-install`), it rebuilds `.venv` with
  `python3 -m venv --clear`, so a removed package really goes. Unlike
  node, lint, test and smoke fail with "run scripts/check.sh --install"
  when the stamp doesn't match, so the check never runs on a stale venv.
- No `actions/setup-python`: the runner's `python3` (3.12 or newer) is
  enough, and GitHub's Ubuntu images include `venv`. If task 8 finds
  otherwise, `check.yml` needs setup-python (a ci-change PR).
- The entry point is the first line of `[project.scripts]` in
  `pyproject.toml` (`new-project = "app.__main__:main"`). The smoke test
  imports and calls it in a child process the way an installed command
  would, with `PORT` and `HOST=127.0.0.1`: exits 0 by itself passes (a
  script), any other exit fails, listening means GET / must answer under
  500, neither within 10s fails. No Playwright here; a Python app with
  pages to check in a browser would add it itself.
- The project isn't installed into the venv (no `[build-system]`; pytest
  gets `pythonpath = ["."]`). Runtime packages go in `requirements.txt`,
  not `[project] dependencies`, so there's one list.
- Ruff 0.17 also formats Python examples inside Markdown files. The recipe
  turns that off (`[tool.ruff.format] exclude = ["*.md"]`), so a code
  sample in a doc can't fail the gate.
- `pyproject.toml` says `name = "new-project"` and the command is
  `new-project`; the scaffold (task 7) may swap in `--name`. The package
  folder stays `app`.
- For the service recipe (task 9): the starter reads `HOST` (default every
  interface) and `PORT` (default 8000) and makes SIGTERM act like Ctrl-C,
  checked as PID 1 in a PID namespace (without the handler it ignores
  SIGTERM). A Dockerfile can install `requirements.txt` and run
  `python -m app`.
- With the python fills and a one-line deploy, a scaffolded brief is 93
  lines.
- This PR adds `recipes/python/scripts/check.sh`, which ci-change guards,
  so it needs the `ci-change` label.

### 2026-11-08: #6 the scaffold script (plan task 7)

`scripts/scaffold.sh` (A9) and its test, `test/scaffold_test.sh`, which the
root `scripts/check.sh` now runs. The scaffold builds the new project in a
temp directory from `recipes/base/` plus the recipe, by the rules in task
5's entry, fills the blanks it knows, checks the result, and only then
replaces everything but `.git` with it and stages it all. What later tasks
need to know:

- It works on the git checkout around the current directory, not the one
  it sits in, because it deletes itself: a saved copy can run again on a
  scaffolded tree. The idempotence marker is a `.scaffolded` note at the
  new project's root (name, stack, service, date). With it there, the same
  name, stack and `--service` say "already scaffolded" and exit 0; anything
  else is refused, so a second run can't quietly fail to make what was
  asked. Exit codes: 0 done, 1 refused, 2 bad arguments.
- It refuses ignored files as well as changes and untracked files, since
  it deletes everything but `.git` and an ignored `.env` would go with it.
  A fresh clone has none.
- Package names are `--name` lowercased (npm refuses capitals). In
  `pyproject.toml` the command is renamed too, quoted when the name holds a
  dot, because a bare dotted TOML key makes a table.
- `--deploy` may not hold a blank or a line starting with `#` (it would add
  a section to the brief), and the scaffold stops if the brief would reach
  100 lines (A2). A one-line deploy leaves 91 to 93.
- A recipe file at the same path as an earlier one is refused, except the
  merged three (`scripts/check.sh`, `.gitignore`, `.github/dependabot.yml`).
  A fill/ blank that matches no line, or a blank of its own left in any
  form, stops it too. `fill/name.md` and `fill/deploy.md` are refused: those
  come from the flags.
- For task 9: overlays apply in order, stack then service. A second
  overlay's check body goes after the first's (a later `recipe=` and later
  functions win), its `fill/<field>.md` is added after the first's text for
  the same blank, and its `.gitignore` and Dependabot lines go after the
  first's. A service file at a path the stack or base already has, such as
  `check.yml`, needs a new merge rule in the scaffold. The refusal test that
  expects "recipe service isn't here yet" changes then.
- The test copies the working tree (uncommitted edits included) into a temp
  git repo per recipe, checks 137 things, and was tried against eleven
  deliberately broken scaffolds; each one failed it. 24s here from cold
  caches, 15s warm, 3s with `SCAFFOLD_TEST_OFFLINE=1`. It needs node,
  python3, git, tar and shellcheck.
- For task 8: A10's scaffold-and-check of every recipe is in the root check
  now, so the Stop hook runs it at every stop (about 15s). What's left is
  the workflow lint, and seeing how long the `gate` job takes on GitHub,
  where `CI` makes the node and static installs add Chromium's system
  libraries.
- This PR changes the root `scripts/check.sh`, which ci-change guards, so
  it needs the `ci-change` label.

### 2026-11-08: #7 the template's own CI (plan task 8)

The root `scripts/check.sh` now also runs actionlint on every workflow (the
root's and those under `recipes/`, with shellcheck on their `run:`
scripts), checks both `.claude/settings.json` files (valid JSON, A5's hooks
and settings, every hook command plain `sh`), and checks every
`dependabot.yml` against Dependabot's schema, including base's with each
recipe's lines added. With task 7's scaffold test and the brief check, that
is all of A10, and A1 closes on the runner evidence below. What later tasks
need to know:

- Two parts. The fast part (everything but the scaffold test) takes about
  1s and needs no network once `--install` has run; the full check took
  29s here. With no flag the check runs the fast part when
  `CLAUDE_PROJECT_DIR` is set, which Claude Code does for hook commands
  and not for a session's own Bash commands (checked in this session). So
  the Stop hook runs the fast part and the root `.claude/settings.json`
  stays an exact copy of base's. `--full` and `--fast` force either; CI
  uses `--full`. If Claude Code ever sets `CLAUDE_PROJECT_DIR` for session
  commands too, a plain run in a session goes fast (its summary says so)
  and CI still runs everything.
- Tools: actionlint 1.7.12 and check-jsonschema 0.39.0, pinned at the top
  of `scripts/check.sh` and installed by `--install` into
  `~/.cache/project-template/`. actionlint comes from `go install`, which
  Go's checksum database verifies, because cloud sessions can't download
  GitHub release files (the proxy refuses them; Go's module proxy is
  allowed). GitHub's runner keeps Go in its tool cache but not on PATH, so
  the root `check.yml` adds `actions/setup-go` v7.0.0 (pinned SHA, `stable`,
  no cache); the build takes about 20s from cold. check-jsonschema carries
  Dependabot's schema inside the package, so its check needs no network
  (tried with the proxy cut). Dependabot can't bump either pin.
- Broken on purpose 13 ways, each failing its own step: a workflow with an
  unknown key, an unquoted variable in a `run:` script, a `needs` on a
  missing job; settings as invalid JSON, a Stop hook without `exit 2`,
  attribution on, the `.env` deny gone, a `[[ ]]` in a hook command, no
  SessionStart hook; a recipe's Dependabot lines unindented, a wrong
  ecosystem, a misspelt interval, no `version`.
- Every run now starts with a `tools:` line (shellcheck, actionlint,
  check-jsonschema, node, python versions), so CI logs say what the runner
  had.
- The runner, answering tasks 5 and 6: the last `check` on `main` (run
  42535268165, task 7's merge) scaffolded all three recipes on GitHub and
  each tree's `check.sh --install && check.sh` passed (node 25s, python 7s,
  static 6s; 137 passed). Image ubuntu-24.04 20261101.360.1: Node 22.23.4,
  Python 3.12.3, shellcheck 0.9.0, git 2.56.0. Node is past ESLint 10's
  20.19 and Python past the recipe's 3.12, so base's `check.yml` needs no
  setup-node or setup-python.
- Heads-up: GitHub moves `ubuntu-latest` to Ubuntu 26.04 this month
  (actions/runner-images#14748), with Node 24.22.2, Python 3.14.4 and
  shellcheck 0.11.0. Checked here: every script is clean under shellcheck
  0.11.0, and Playwright 1.65 knows ubuntu26.04 for `--with-deps`. Not
  checked: the recipes' checks on Python 3.14 or on the 26.04 image itself.
  The first run on it shows in the `tools:` line; if a recipe goes red
  then, that's the first place to look.
- This PR changes the root `scripts/check.sh` and `.github/workflows/check.yml`,
  which ci-change guards, so it needs the `ci-change` label.

### 2026-11-09: #8 recipe service (plan task 9)

The service recipe (A8, four of four), an add-on to node or python
(`--service`): `recipes/service/` (`release.yml`, `deploy/compose.yml`,
the image step of the check, Dependabot's `docker` lines, the README and
brief text) and `recipes/service-node/` or `recipes/service-python/` (the
`Dockerfile` and `.dockerignore`), applied in that order after the stack.
The scaffold takes `--service` now, and the scaffold test scaffolds and
checks node+service and python+service too (233 checks; full root check
30s here with warm caches). What later sessions should know:

- Where the template's CI builds the image: in the root check's full mode,
  through the scaffold test. A service tree's own `scripts/check.sh` has an
  image step that builds the image and boots it with `deploy/compose.yml`,
  then checks it's healthy, runs as a user other than root, and keeps the
  read-only root, `cap_drop: [ALL]`, no-new-privileges and the autoupdate
  label. Nothing is pushed. The fast part didn't change (1s). So new
  projects get the same gate on every PR, Dependabot's base-image bumps
  included; before, a broken Dockerfile would have merged green and only
  failed in `release.yml` after the merge.
- The step needs Docker with compose. Under `CI` a missing one fails it;
  anywhere else it exits 77 and the summary says `skipped image`. Base's
  `check.sh` gained that: an optional `recipe_image` step, and `step ...
  may-skip`, which only the image step passes, so no other step can
  skip itself.
- The health test lives in the `Dockerfile` (`HEALTHCHECK`), so it ships
  with each release and needs no PoobNet change; the compose `healthcheck:`
  holds the timings. Checked: a compose healthcheck without `test` takes
  the image's test and its `--start-interval`. That 2s start interval is in
  the Dockerfile because compose refuses `start_interval` before Docker 25.
  Without a `HEALTHCHECK`, `up --wait` fails with "no healthcheck
  configured", so the step catches that too.
- The fence is two comment lines in `deploy/compose.yml`, `# >>> name >>>`
  and `# <<< name <<<`, around the one service; the image step fails when
  they're missing or don't match the service. That's my reading of "the
  fence" in the plan; PoobNet's PR (task 15's side) pastes what's between.
- `release.yml` runs on `workflow_run` of `check`, only for a successful
  push to `main` from this repo, checks out that commit, builds without the
  token, then pushes `:sha-<7>` and, only if that commit is still main's
  tip, `:main`. Plain `docker` commands, no docker/* actions, so the only
  pinned action is checkout. The name is `ghcr.io/` plus the repo in lower
  case; the scaffold writes the same name into `deploy/compose.yml`. Tried
  with stand-in `docker` and `gh`; the real push waits for task 17.
- Base images: `node:26-slim` (26 became LTS on Oct 28) and
  `python:3.14-slim` (3.15 is out, but wheels lag), each pinned to its
  multi-arch digest. Dependabot (root and new project) moves digests and
  ignores a Node major or a Python minor. The images build on GitHub's x86
  runners only: if the box is ARM, `release.yml` needs a multi-platform
  build.
- Text: the README's Deploy section gets the service text from
  `fill/deploy.md`, after `--deploy`'s line. The brief doesn't (it has no
  room: python+service is 97 lines with a one-line deploy, so `--deploy`
  can be at most three lines there); it gets a Commands line pointing to the
  README instead. `new-project` in any fill becomes the package name.
- Broken on purpose 12 ways, each failing the image step with its own
  message: no `read_only`, no `cap_drop`, no `security_opt`, no label,
  `user: root` in compose, no `USER`, no `HEALTHCHECK`, a crashing `CMD`,
  no fence, a second service, a Dockerfile that won't build, Docker
  missing under `CI` (and skipped without `CI`). A `.env` file in the tree
  stays out of both images (checked inside them).
- Cloud sessions have the `docker` command but no daemon; this session
  started one with `dockerd &`. Docker Hub answered 429 once through the
  proxy and was fine a minute later.
- This PR changes `recipes/base/scripts/check.sh` and the root
  `scripts/check.sh`, and adds `recipes/service/scripts/check.sh` and
  `recipes/service/.github/workflows/release.yml`, all guarded by
  ci-change, so it needs the `ci-change` label.

### 2026-11-09: #26 testing package, browser and visual half (task 9a)

The node and static recipes' pages are now tested in a browser at two
screen sizes, for accessibility and against screenshots, and node and
python keep a coverage floor that only goes up; `ci-change` guards all of
it. Tried as new projects (every recipe, the root check in full: 244 checks,
93s here with Docker running), and the guard's script against 37 scenarios
in a scratch harness. What later sessions should know:

- Playwright Test replaces the plain `playwright` package:
  `@playwright/test` 1.65.0 and `@axe-core/playwright` 4.14.0, both exact.
  `playwright.config.js` has the two projects, `desktop` (1280x800) and
  `phone` (Pixel 7), and the issue's settings; `tests/pages.spec.js` gives
  each page three tests: loads clean (console errors, page errors, failed
  requests, same-origin answers of 400 or above), passes axe (WCAG 2.0 to
  2.2, A and AA), and matches its screenshot (`@visual`). Node lists its
  pages in `PAGES`; static takes `topLevelPages()` from `test/site.js`.
- The smoke step runs the first two on the Chromium the check installs.
  Node's `test/smoke.js` still boots the app first and now fails a page
  with no `playwright.config.js`; static's `test/smoke.js` is gone.
- The visual step (`recipe_visual`, new and optional in base's
  `check.sh`, may skip like the image step) runs the `@visual` tests in
  `mcr.microsoft.com/playwright:v<version>-noble`, the version read from
  `package.json`, which must pin an exact one. Both noble and resolute
  tags exist for 1.65.0; the untagged `v1.65.0` is noble, so that's
  Playwright's default and what's pinned (`playwright_ubuntu` in each body).
  It runs as `linux/amd64` everywhere, as this user, with
  `PLAYWRIGHT_CONTAINER=1`, which is what lets `@visual` tests run at all
  (the config leaves them out anywhere else, so `npx playwright test` on a
  laptop is safe). Without Docker: skipped outside CI, failed under CI.
- `scripts/check.sh --update-screenshots` (base) runs them with
  `--update-snapshots=changed`; the root `scripts/check.sh
  --update-screenshots` does that for both recipes through
  `test/scaffold_test.sh --update-screenshots` and copies the pictures
  back. The recipes' baselines were made that way. Two separate runs made
  byte-identical pictures.
- Beyond the issue's words: `maxDiffPixels: 100` next to its
  `maxDiffPixelRatio: 0.01`. Measured on the starter page, the heading
  moved 40% across differs by about 1,000 pixels, removed by 500, one
  letter gone by 60, while 1% of 1280x800 is 10,240: with the ratio alone,
  all of those passed (checked). Playwright takes the smaller limit.
  Removing the line restores the issue's tolerance.
- Also beyond: `retries: CI ? 1 : 0`, without which `failOnFlakyTests`
  can never fire; the visual test fails a page that loads a font from
  another site ("fonts self-hosted"); `SEED` in the spec gives a page's
  data calls fixed answers.
- Coverage: `coverage-floor.txt` (80 to start) read by base's
  `coverage_floor`; node runs `node --test --experimental-test-coverage
  --test-coverage-lines`, excluding the test files (Node 22 counts them
  otherwise); python runs pytest-cov 7.1.0 on `app/`. `coverage_report`
  asks for the floor to be raised once coverage is a whole point above
  it. Python's starter was at 52% (the entry point only runs in the smoke
  test's child process), so it gained a test that runs `main()` and stops
  it with SIGTERM: 97% now.
- `ci-change.yml` (both copies): `visual-change` for anything under
  `__screenshots__/` (which no longer counts as a test file, and gets no
  Dependabot pass); `playwright.config.*` guarded; the coverage floor
  compared before and after, and any line setting a coverage threshold
  outside guarded files flagged either way; a test count over the changed
  test files, read from their text; markers `.only(`, `.fixme`,
  `xfail`, plus `test.fail(` and `test.todo(`/`it.todo(`, the same things
  spelled Playwright's and node:test's way. Its diff parser now reads file
  names from the headers only, so a removed line starting with `-- ` can't
  pass for one.
- The scaffold test proves, for node and static, that a console error and
  an image without alt text each fail the smoke step alone, and a moved
  heading fails the visual step alone (that case needs Docker; CI always
  has it). It edits the starter's `<h1>It works</h1>` line.
- Briefs: node 94 lines, static 95, node+service 96 with a one-line
  deploy (one line more each); python unchanged.
- This PR changes guarded files and adds screenshots, so it needs both
  the `ci-change` and the `visual-change` labels.

### 2026-11-09: #27 testing package: property tests, mutation testing, the service contract (task 9b)

The rest of the testing package. Node and python projects get property
tests and `scripts/check.sh --mutation`, and a service's smoke step checks
its answers against `tests/contract.json`. Tried as new projects: the root
check in full passes (257 checks, 135s here with Docker running), and each
new check was broken on purpose. What later sessions should know:

- Property tests: fast-check 4.10.2 (node) and Hypothesis 6.170.15
  (python), dev-only, exact pins. Each starter's request handling is now a
  pure `route(method, target)` with one property test, and both starters
  answer `GET /health` with `{"status": "ok"}` (the contract needs a JSON
  answer, and the service recipe can't change the stack's app). Writing
  them found two real bugs: node's starter parsed the target with
  `new URL()`, which throws on `//`, so one request crashed the server;
  python's `urlsplit()` raised on `//[`. Both now cut the target at the
  first `?` or `#`. Generators matter: built character by character,
  Hypothesis never produced `//[` (0 of 3 runs), so both tests build
  targets from URL pieces with `/` and `/health` mixed in and try 1,000.
  Put back, the old parsers fail it every time (node 10 of 10, python 20
  of 20 runs). The property tests run in the normal test step, about 1s.
- The brief's convention line takes it to 96 lines for node, python and
  static and 98 for either service, with a one-line deploy, so a service's
  `--deploy` can now be two lines at most. Node's Commands gained a
  `--mutation` line; python's folded it into five lines; the contract is in
  the README fill only (the brief has no room).
- `--mutation` (base `check.sh`) runs the optional `recipe_mutation`, never
  a gate step. Both write `reports/mutation.md` in one shape: the score,
  then each surviving or uncovered mutant as a diff with `file:line`. Exit
  0 whatever the score; failure only when it can't run. Static says it has
  none and exits 0.
- Node: `@stryker-mutator/core` and `@stryker-mutator/tap-runner` 10.1.1
  (they need Node 22 or newer; the runner has 22.23.4). The tap runner runs
  each `*.test.js` under `node --test-reporter=tap`, so `perTest` coverage
  is per file. `--incremental` keeps results in
  `reports/stryker-incremental.json`; a second run reused all 34 and took
  under 2s. `src/server.js` isn't mutated (glue the smoke test boots). The
  root Dependabot gets a `stryker` group: the runner pins core exactly as a
  peer, so the root's per-package PRs would each fail alone.
- Python: mutmut 3.8.1 (`[tool.mutmut]`, `app/` but not `__main__.py`).
  Each run deletes `mutants/` first: mutmut caches by function hash and
  ignores test changes, so strengthened tests still showed the old
  survivors (checked). Its spinner goes to `reports/mutmut.log`. The report
  script reads `mutmut results` and `mutmut show`, whose line numbers count
  from the function, so it finds each function's line with `ast`. mutmut
  is far more aggressive than Stryker (127 mutants on the first starter, 36
  survived): header-name case changes are marked `# pragma: no mutate`
  (HTTP ignores case), `create_server` lost its unused defaults, and the
  tests now compare exact content types. That last one was a real weak
  test: `get_content_type()` falls back to `text/plain`, so a missing type
  passed. Both starters now score 100%, and the scaffold test keeps it so.
- The weekly run that files "strengthen tests" issues is Jarvis's routine,
  per project; the README says what it should do. Nothing here schedules
  it.
- Contract: the service recipe adds `tests/contract.json` (`"GET /path"`
  keys, each with `status` and a `schema`, draft 2020-12; `$` keys are
  comments). The check is in the stacks' smoke scripts, when the file
  exists, because the service recipe can't add packages to
  `package.json` or `requirements-dev.txt` and the smoke step already boots
  the app. So ajv (node) and jsonschema (python) are in every node and
  python project's dev tools. GET only; `format` isn't checked (2020-12's
  default); ajv's strict mode refuses unknown keywords, jsonschema doesn't.
  An empty contract fails. Deleting it trips `ci-change`, since it's under
  `tests/`.
- `.dockerignore`: node's now leaves out `tests/` and
  `playwright.config.js`, which 9a's files had put into the image, plus
  Stryker's files; python's `.hypothesis`, `.coverage`, `mutants` and
  `reports`.
- The scaffold test runs `--mutation` in the node and python trees (score
  present, no survivor, nothing for git, node's second run fully reused)
  and, for both services, checks the contract ran and a broken one fails
  the smoke script. That and the bigger installs take the full root check
  from 93s to 135s, over the two-minute target its note mentions (node's
  tree 26s to 44s, python's 6s to 20s). The fast part is unchanged (1s to
  2s). Running the scaffold test's recipes side by side would be the fix.
- This PR changes `recipes/base/scripts/check.sh` and the node and python
  check bodies, which ci-change guards, so it needs the `ci-change` label.

### 2026-11-09: #31 sync with jarvis#63 and jarvis#71: no verify steps for Justin, the Jarvis API

Jarvis's PRs #63 (nothing in a PR is for Justin to do or verify) and #71
(every app gets an API for Jarvis, planned in v1) brought the template in
step with `docs/template/` there.

- `docs/plan/SPEC.md` and `PLAN.md` are Jarvis's copies as of today, byte
  for byte: Justin reads no PR, A3's spec gains the Jarvis API, and the
  `spec-change` hold is retired.
- The hold #31 asked for never landed: `auto-merge.yml` already turns on
  auto-merge for every PR that isn't a draft, whatever its labels. Its
  header now says so, so nobody adds the hold back. `ci-change.yml` and
  `pr-body.yml` never mentioned `spec-change`. `pr-body.yml`'s logic is
  unchanged; its header says the rare `- [ ] Needs Justin: <what>` first
  step passes like any other, and a run of its script on sample bodies
  confirmed it (that line first, alone, or wrapped onto an indented line;
  the same words without the box fail).
- The after-merge section, everywhere it's described (the PR template,
  both briefs, the base README): the steps are Jarvis's alone, he runs and
  checks them, none is for Justin to do or verify, and the rare thing only
  Justin can do goes first as `- [ ] Needs Justin: <what>`.
- `recipes/base/docs/SPEC.md` has a `## Jarvis API` section between the
  acceptance criteria and the deploy path, with six blanks, one per line:
  base path, auth, summary read, detail reads, writes, and where it's
  documented. Its opening no longer says Justin reads the planning PR or
  that a spec change is labelled `spec-change`.
- `recipes/base/CLAUDE.md` gains the Conventions line (the Jarvis API is
  documented in `docs/API.md` or the README; a PR that changes an endpoint
  updates it in the same PR) and the after-merge wording, and stays at 92
  lines. That mattered: a service project with a two-line deploy was
  already at 99, the most A2 allows, and the scaffold test uses one. So
  the brief gave back the three lines it gained: "still" in Where we are,
  the Pull requests line that repeated Commands' "run it before every pull
  request", and a tighter Deploy paragraph. Its spec-change line now says
  a spec change is a question to Justin in chat first, then its own PR.
- Two stale lines said Justin adds the `ci-change` label (both briefs);
  it's been Jarvis's since #20, so they say Jarvis now. The root README's
  "When a PR needs Justin" became "When a PR waits", for the same reason.
- Not here: a `docs/API.md` starter file and an API section in the base
  README. The spec section's blank asks the planning session where the doc
  lives, which covers both.
- This PR changes two workflows' comments (root and base), so it needs the
  `ci-change` label.

### 2026-11-13: #38 owner names, the shared CI callers, a new project's first commit as a pull request (org D5)

The repos moved to the `poob-labs` organisation on Nov 9, and the org's
plan (D5) puts this repo on the org's shared CI.

- Owner names: every `JustinTiano` that says where something lives is
  `poob-labs` now (the root brief's Jarvis repo, `docs/plan/README.md`), and
  the service recipe's image is `ghcr.io/poob-labs/<name>` (its compose
  block, its Deploy text, the scaffold's comment and test). Dated entries
  above stay as written.
- Workflows: root and `recipes/base/` each hold exactly the org's three
  callers, `check.yml`, `auto-merge.yml` and `jarvis-todo.yml`, copied
  from `poob-labs/org`'s `templates/workflows/` at `7b8df8a`; each copy's
  `git hash-object` matches the issue's blob id. `pr-body.yml` and
  `ci-change.yml` are gone from both: the gate does both jobs. The root
  `check.yml` is a copy now, so it's off the `own` list, and a new
  `callers` step fails if either folder holds anything else. Nothing tells
  a new project to set `AUTOMERGE_TOKEN` or any secret: the merge bot's
  key is the org's.
- The shared `check.yml` runs `bash scripts/check.sh --install` and
  `bash scripts/check.sh`, with no Go and no `--full`. So `--install` now
  downloads actionlint's own release binary (Linux and macOS, Intel and
  ARM) and checks its SHA-256 against pins taken from the release's
  checksums file before using it; other machines still build it with Go.
  With no flag, a run where `CI` is set always does everything, even if
  `CLAUDE_PROJECT_DIR` were set. Nothing the old `--full` ran was dropped.
  `test/install_test.sh` (in the full check) proves it: no Go called, a
  bad checksum refused with nothing left behind, the Go fallback.
- First commit as a pull request: the org's ruleset refuses any push to
  `main`, and GitHub's template copy failed silently on Nov 13. The
  scaffold now refuses to run on `main` (a scaffolded tree still says
  "already scaffolded" there), and its messages and the README's new
  "Starting a new project" describe the new way: a repo made with GitHub's
  own README commit, the template's files and the scaffold on a `scaffold`
  branch, and a pull request into `main` with the `ci-change` and
  `visual-change` labels. The base brief's `main` line says the org's
  ruleset agrees, not branch protection. The scaffold test plays that
  against a local repo whose `main` refuses pushes, and checks every new
  tree's workflows are the three callers, neither old one, and no secret
  but the org's.
- Not proven here, only in a real new repo: that the ruleset lets
  GitHub's own first commit through, and that the gate and the merge bot
  work there. The box's `scripts/newproject.sh` (poob-labs/doe) changes
  separately to follow the README.
- This PR changes workflows and `scripts/check.sh`, so it needs the
  `ci-change` label.

### 2026-11-15: #42 the weekly mutation run as a workflow, filing one strengthen-tests issue

Justin's call (Nov 15): the weekly mutation run is a scheduled GitHub
Actions workflow in each node and python repo, on the org's runner pool,
not a Jarvis routine per project. It's a plain script, so a model adds
nothing, and the pool costs nothing.

- `.github/workflows/mutation.yml` in `recipes/node/` and
  `recipes/python/`, one file in two places (the root check fails if they
  differ, or if any other recipe has one). A service project gets it from
  its stack; static gets none. Weekly (`schedule`) and by hand
  (`workflow_dispatch`), the job only on `main`; `runs-on` is the pool's
  `CI_RUNS_ON` like `check`; `contents: read` and `issues: write` on the
  workflow's own token, no secret; concurrency group `mutation`, the
  running one never cancelled (GitHub keeps one waiting run, and a newer
  one replaces it); 60 minutes at most. It checks out `main` as it is
  when the run starts and runs `scripts/check.sh --install &&
  scripts/check.sh --mutation`, then a step reads `reports/mutation.md`:
  survivors file one "Strengthen tests: N surviving mutants" issue (label
  `strengthen-tests`, made if missing), or update the open one (the
  oldest, if several); none survived, or nothing to mutate, files
  nothing; a failed run is red and files nothing, and so is a report it
  can't read (its shape changed), rather than guess and hide survivors.
  The title follows the issue word for word, so one survivor reads "1
  surviving mutants".
- An issue body holds at most 65,536 characters, and mutmut is aggressive
  (127 mutants on the first starter), so an existing app's first report
  can be longer. The step cuts it between whole mutants at 60,000 bytes
  and says how many it left out; the title still counts them all. Without
  that, `gh` would refuse the body and the run would go red like a broken
  check. The body ends with a link to the run, and goes in the run's
  summary too.
- The slot: `scripts/mutation-slot.sh NAME` (the template's own) hashes the
  repo's name in lower case with POSIX `cksum` into a day, an hour from 06
  to 09 UTC and a minute from 01 to 59, never :00 (GitHub delays
  scheduled runs most at the top of the hour). 700 sample names spread
  evenly over the 28 day-and-hour cells. The scaffold sets a new project's
  slot with `scripts/mutation-slot.sh NAME FILE`; the recipe's line,
  `"0 6 * * 0"`, is a placeholder no name gets. The same command gives an
  existing repo its line: copy the recipe's file in, then run it. That
  repo's report must have the lines the step reads, as the template's
  report scripts write them, and once its PR merges one run by hand
  (`gh workflow run mutation.yml`) checks it passes. No two rollout repos
  share a slot, and the closest two are 20 minutes apart (UTC): finances
  Thu 07:09, hd-planner Mon 07:45, phone-bridge Sat 08:13, code-hub Fri
  06:48, shopping Tue 06:57, desk Sat 07:53, wow-companion Sun 06:58, doe
  Mon 06:04, Jousty Tue 07:21, jarvis Fri 06:10, PoobNet Sun 07:54.
- `test/mutation_workflow_test.sh`, in the fast part (a few seconds): the
  workflow's shape against `test/mutation-workflow.schema.json`, with each
  rule broken in turn and refused (13 ways, among them a daily cron, a
  second schedule, another group name, a second job and the job's own
  permissions); the filing step run under bash with a stand-in `gh`, on
  reports made by node's own `test/mutation-report.js` and python's own
  `tests/mutation_report.py` (run next to a stand-in mutmut), red on each
  `gh` failure; both report scripts still write the lines the step reads;
  and the slot helper. Breaking the step five ways (the open issue's
  lookup, the cut, the label, the update, the shape check) fails it each
  time.
- The scaffold test now wants `mutation.yml` in node and python trees and
  not static's, checks only its cron line changed, to the helper's slot,
  and runs actionlint on every tree's workflows as the project has them
  (the root check passes `ACTIONLINT`). The first-PR case wants it too.
- The root Dependabot bumps actions in the two `mutation.yml` folders with
  the rest, so its checkout pin moves with base's.
- The texts that said "Jarvis runs it weekly" (the recipes' Test fills,
  Commands lines, the report scripts, `stryker.config.js`, base
  `check.sh`'s header) now say the workflow does. The README's "Mutation
  testing" has the table, running it by hand, the slot and how an existing
  repo gets it.
- This PR adds workflows and changes `scripts/check.sh` (root and base),
  so it needs the `ci-change` label.

### 2026-11-16: Manual-only mutation checks for new projects

The Node and Python mutation workflows now have only `workflow_dispatch`.
The scaffold copies them unchanged and no longer assigns a weekly slot;
removed the unused schedule writer. Updated onboarding text, the workflow
schema and scaffold tests to reject scheduled runs while keeping manual
checks, survivor reporting, all application tests and coverage intact.
Justin's November 16 decision supersedes the weekly-run wording in the
historical plan snapshots under `docs/plan/`.

### 2026-11-17: #47 v2: Codex's review guidelines, the after-merge wording, and how a hosted app says it deploys

One step of Justin's v2 move (his decisions of Nov 17): Codex reviews pull
requests first, nobody runs steps on a machine after a merge, and hosted
apps run on a rented server that pulls each app's `main`. Projects made
before this aren't touched. Issue #47 supersedes the service part of A8
in `docs/plan/SPEC.md` (lines 172 to 179: a compose snippet with the
`poobnet.autoupdate=true` label, and a Deploy section saying PoobNet adds
it once); `docs/plan/` is Jarvis's copy, so it isn't changed here.

- `recipes/base/AGENTS.md`, at the root of every new project: a
  `## Review guidelines` section asking of Codex what Claude's reviewer is
  asked. Read `docs/SPEC.md` and the issue the PR closes; flag a criterion
  built narrower than the spec words it, one with no test that would fail
  without the change, any change to the locked acceptance tests but a
  build removing its own task's marker, changes the issue didn't ask for,
  and a secret in the diff; skip style, naming and formatting. 24 lines.
- The after-merge section, in the PR template (base and its root copy),
  the brief and the base README's "Pull requests": `none`, or lines that
  start `- [ ] Needs Justin:`. Nobody runs other steps after a merge: a
  first-time setup step is a script under `deploy/setup/` that the server
  runs once by itself. The heading `## Jarvis: after merge` and the labels
  keep their names, since every repo's CI reads them. The spec template's
  deploy-path blank asked "what Jarvis does once after a merge"; it now
  asks what first-time setup runs once, so a planning session isn't
  steered back to after-merge steps.
- The brief now says the Engineering Director dispatches the sessions and
  adds `ci-change`, and that servers pull merged code and apply it
  themselves. Same line count as before (92), because a python service's
  brief has one line to spare.
- The service recipe's `deploy/`, what the rented server pulls and
  applies: `compose.yaml` (was PoobNet's fenced `compose.yml` block; now
  the whole service, with a Compose project `name:` so no two apps share
  one, and without the fence and the `poobnet.autoupdate` label),
  `health.sh` (exits 0 when every service is running and healthy, waits
  while one is starting, skips the one-off containers `docker compose run`
  leaves, plain `sh`, needs no port) and `setup/` (a
  README for now: one executable `.sh` per step, safe to run twice, run
  once by the server). The README's Deploy text says the server pulls
  `main` and applies it, steps back to the last good version when
  `health.sh` fails, and that hosting a new app is one change to the
  `hosting` repo, which waits for Justin's tap. The image still ships to
  GHCR through `release.yml`; its comments and the Dockerfiles' now point
  at `compose.yaml` and "the server", not PoobNet.
- The service check's image step: before Docker, `deploy/` must have
  `compose.yaml` and an executable `health.sh`, and any script in
  `setup/` must be executable (the folder itself isn't required); with
  Docker, after the existing checks (non-root, healthy, read-only, no
  capabilities, no-new-privileges), `health.sh` must say up, then not up
  once the container is stopped. Tried here with Docker: both service
  trees pass, and the stopped one says "exited unhealthy".
- The scaffold names the compose project with only letters, digits, `_`
  and `-` (`Svc_Py.App` gives `svc_py-app`): Compose rejects a dot given
  with `-p` and quietly drops it from `name:`. A name that holds the
  placeholder (`my-new-project`) is written once, not twice.
- The scaffold test checks all of it in every new tree: `AGENTS.md` with
  its section and each ask, under 40 lines; the three after-merge places,
  under the heading CI reads, with no "Jarvis" left but the heading and
  the Jarvis API; for a service the three `deploy/` pieces (`health.sh`
  staged 100755) and the Deploy text, with the Compose `name:` line
  written out in the test; and `health.sh` against a stand-in `docker` in
  14 cases, two of them a finished one-off container beside the app's
  (up) and alone (no container). In each service tree, `deploy/` broken
  one way at a time (`health.sh` not executable, a `setup/` script not
  executable, no `compose.yaml`) fails the image step alone. A light case
  scaffolds a service named `my-new-project` and checks its `name:`.
  Breaking each piece in a copy (the old template, brief, README or
  Deploy text, no `AGENTS.md`, its secret line gone, `health.sh` not
  executable, treating "starting" as up or a missing container as fine,
  no `setup/`) fails it.
- This PR changes `recipes/service/scripts/check.sh` and the service
  recipe's `release.yml` (comments only), so it needs the `ci-change`
  label.

### 2026-12-10: #196 base only: no stack recipes (task 24)

- Justin decided a new project gets the base only. The six stack recipes
  are gone (node, python, static, service, service-node,
  service-python), with the template pieces that only served them: the
  recipe `mutation.yml` and its test and schema, the root's
  `--update-screenshots`, and the npm, pip and Docker Dependabot entries.
- `scripts/scaffold.sh --name NAME` copies `recipes/base/` and fills the
  name; `--stack`, `--service` and `--deploy` exit 2 saying they're gone.
- A new project's check fails on purpose until its first build writes the
  recipe body; the message points at the new `docs/GATE.md`, which says
  what a good gate has and what the first pull request holds.
- `test/scaffold_test.sh` now checks the base tree, its failing check, the
  first pull request over a `main` that holds the template (as org's New
  app button copies it) and the refusals: 94 checks, about 2 seconds,
  no network or Docker. The root check gained a "base only" step.
- Spec A27 to A30; plan task 24.

### 2026-12-10: #198 plan.md: no starter code in a new project

- The plan document no longer says a new project starts with the
  scaffold's one-page starter: it says there's no code yet, and the plan's
  first task picks the stack and sets it up with its check, as
  `docs/GATE.md` says. Base and root copies changed together.

### 2026-12-11: #200 Cody's name out of the working method

- Cody was retired and its repo deleted. Every "Cody" in the working
  documents (base and root copies together), the spec, the plan, README
  and the locked tests' names and one pattern now says "the Director", the
  role it held. No rule changed.

### 2026-12-11: #202 The org's new callers: draft and Codex flow, conflict comment

- The org changed how a pull request merges (its spec A49 to A55): no
  change guard and no label; a draft waits; the gate waits for Codex; an
  unresolved review conversation holds the merge; a merge comments on the
  pull requests it put in conflict.
- The org's four callers are copied into the root and `recipes/base/`,
  byte for byte: `check.yml` (new triggers, `drafts: wait`, reads pull
  requests, 30 minutes), `auto-merge.yml` and `jarvis-todo.yml` (small
  runners first), and the new `conflicts.yml`.
- The root check and the scaffold test now want exactly those four.
- README and this repo's brief say how the gate works now.
- Not done here: the six working documents, the base brief and the tests
  that lock their wording still describe the `ci-change` label. That is
  the next pull request, which Justin reads before it merges.

### 2026-12-11: #204 Spec and plan: the merge flow in the working documents

- Words only. The spec gains "The merge flow" (A31 to A36) and the plan
  M10 (tasks 25 and 26): the working documents drop the `ci-change` and
  `visual-change` labels, describe the draft, Codex, ready steps and
  today's statuses, answer Codex's findings, carry the conflict rule, and
  progress becomes one file per pull request.
- Nothing is built yet: the six documents and their locked tests are
  unchanged until task 25.

### 2026-12-11: #206 Task 25: the documents say the new flow

- The six working documents (base and root copies) describe the flow as
  it is since the org's merge rules: no label gates anything, so a CI
  change, a dropped test or a changed screenshot says what and why in the
  body and only the thread's care holds it. `build.md` has the steps from
  draft to `main` (check, draft, ask Codex in a comment, fix and resolve
  in two rounds at most, up to date, ready, merges itself), with the
  risky tier waiting for Codex's review of the last commit or Justin's
  go. `red-check.md` lists today's statuses (`check/pr-body`,
  `check/gate`, `check/codex`, `check/working-docs`) and why a green pull
  request may not merge. `review-findings.md` is about Codex's review.
  `docs/WORKING.md` has the conflict rule and the new A16 rows.
- The locked tests for A13 to A22 and A26 changed to what A31 to A35
  say, and tests for A31 to A35 were added. The pull request's body
  names each one.
- The spec's A16 tables now show the rows A31 decided (the test compares
  them with the document cell for cell), and A32 gained one line: the
  "whether `review` is required" row of A15 is gone, since no rule reads
  it now.
- Also made true: the base brief, `docs/GATE.md`, two comments
  (`recipes/base/scripts/check.sh`, both `dependabot.yml`), the root
  brief and the README no longer name a label that gates a merge.
- Left for the wording sweep: the Director, Jarvis and `Doe-managed:`
  wording, in the documents and the briefs.
