# What a good gate has

A new project starts with the base only: no code, and a `scripts/check.sh`
whose recipe body is empty, so its lint, test and smoke steps fail on
purpose. The project's first build picks what to build it with and writes
that body. This page is the standard the body is built to, so every
project's check holds the same line whatever its stack.

## Picking the stack

- Pick what fits the app: what it does, where it runs, who uses it. Prefer
  the plainest thing that does the job, with the fewest moving parts.
- Say what you picked and why in one sentence to Justin. Don't ask him to
  choose: he isn't a developer.
- Start with the smallest thing that runs (one page, one endpoint), with a
  test for it. The plan's tasks grow it.

## What the body defines

`scripts/check.sh` runs these from the repo root, each in its own subshell
with `set -e`. Its header comment says the same.

| Step | Required | What it does |
|---|---|---|
| `recipe_lint` | yes | The linter and the formatter in check mode. Warnings fail. |
| `recipe_test` | yes | Every test, with line coverage held to `coverage-floor.txt`. |
| `recipe_smoke` | yes | Boots the real thing and checks it answers: the server starts and a page or endpoint replies, or the command runs. |
| `recipe_install` | no | Installs dependencies, from a lockfile. Skips quickly when nothing changed: it runs at every session start. |
| `recipe_visual` | for pages | Compares each page with its screenshot, in a pinned container; given `update`, remakes them. |
| `recipe_image` | for a service | Builds the container image and boots it. |
| `recipe_mutation` | no | Mutation testing, run by hand only, never in the gate. |

`recipe_visual` and `recipe_image` may exit 77 when they can't run here
(no Docker, say); the summary says skipped. In CI they must run.

## The standard

- **Fast.** The whole check in under two minutes. The summary warns when
  it's slower; fix the slowest step rather than drop one.
- **The same everywhere.** CI, the Stop hook and a session run the same
  script with no flags. Nothing passes on one machine and fails on another.
- **Pinned.** Every tool and package at an exact version, from a lockfile.
  Add the stack's kind of package to `.github/dependabot.yml` in the same
  shape as the entry already there (weekly, one group, one open pull
  request), so the pins keep moving.
- **Tests that bite.** New behaviour has a test; a bug fix has one that
  failed before it. Pure logic (money math, parsers) also gets a property
  test. `coverage-floor.txt` holds the lowest line coverage, in percent;
  it only goes up, and the check says when to raise it.
- **A smoke run that boots the real thing**, not a mock: the server on a
  free port, the page in a real browser for a project with pages (no
  console errors, no accessibility violations), the answers checked
  against what clients rely on for a service.
- **Pages get screenshots**, taken in a pinned container so every machine
  draws the same pixels; a pull request that changes a picture says so.
- **Says why it failed** in plain words, one line per problem, and leaves
  nothing behind for git (temp files, caches and reports are ignored).

## The first pull request

The scaffold, the stack and its check go in together, as the project's
first pull request: the scaffold alone can't merge, because its check
fails until the body is written.

- Fill the blanks the stack answers: the brief's Commands, Conventions,
  Gotchas and Deploy; the README's Run, Test and Deploy. Leave the rest for
  planning.
- Add the stack's lines to `.gitignore` and `.github/dependabot.yml`.
- Run `scripts/check.sh --install && scripts/check.sh` until it passes.
- It changes `scripts/check.sh`: say in its body what the gate now runs
  and why, in plain words.
