# project-template

The GitHub template every new project of Justin's starts from. This file is
the brief for working on the template itself. The brief a new project gets
is `recipes/base/CLAUDE.md`, a different file.

Justin owns this repo. He isn't a developer, so docs and PR bodies are in
plain words. Claude Code cloud sessions build it, one GitHub issue per pull
request; a Claude project thread starts each one.

Before any work here, read `docs/WORKING.md`: it says how work is done.

## Read first

- `docs/SPEC.md` and `docs/PLAN.md`: what the template must do and the
  ordered tasks. The spec says the first eleven criteria in short ("The
  first eleven, as they stand") and the rest in full, from A12; the plan
  counts tasks from 18. These two are the template's own, not copies of
  the base files of the same name; a spec change is Justin's to ask for.
- `docs/progress/`: what's been built so far, one file per pull request
  (the entries before Dec 11, 2026 are together in its oldest file).
- The issue you were given.

## The working documents

- The working method is six documents: `docs/WORKING.md` and, under
  `docs/working/`, `plan.md`, `tests.md`, `build.md`, `red-check.md` and
  `review-findings.md`. They are base files: the source is
  `recipes/base/docs/`, and the root's are byte-identical copies (the
  root copies step fails otherwise), so change both in the same PR.
- Their text is the one source for every repo: each repo with the method,
  and every new project, carries the same bytes, with nothing filled in.
  No blank, no `{{`, nothing per repo; the scaffold test fails otherwise.
- The text changes only on Justin's yes: a PR that changes it says what
  and why, and stays a draft until he has said yes in the chat (spec
  A31). No label marks it and nothing enforces it: it is this rule alone.
- Other repos' CI runs `actions/working-docs/` from this repo: its
  `compare.sh` checks a repo's copy and its pointer line (kept in
  `actions/working-docs/pointer.txt`) against `recipes/base/`. A change
  there reaches every repo with the method at once.
- Both briefs, this one and `recipes/base/CLAUDE.md`, carry the pointer
  line in their opening paragraph; the root check fails without it.

## Layout

- `recipes/base/`: every file a new project starts with: the brief
  skeleton, README, planning templates, PR template, `.gitignore`,
  `scripts/check.sh`, the hooks in `.claude/settings.json`, and the
  workflows and `dependabot.yml` in `.github/`.
- No stack recipes (spec A27, Justin, Dec 10, 2026): a new project gets
  the base only, and its first build picks the stack and writes its check
  to `recipes/base/docs/GATE.md`. The root check fails on anything under
  `recipes/` but `base/`. Don't bring a recipe or a starter back without
  a spec change.
- Everything else is the template's own: this file, `README.md`, `docs/`,
  `scripts/check.sh`, `.github/dependabot.yml`, `scripts/scaffold.sh` and
  `test/`. None of it ships: the scaffold
  builds a new project from `recipes/base/` alone and replaces the rest
  (A9, A28).
- Root copies of base files (the PR template, `.claude/settings.json`,
  the four workflows and the six working documents) stay byte-identical
  to the base file. Change both in
  the same PR. The root check fails on any file at the same path in both
  that differs, unless its `own` list names it.
- `.github/workflows/`, root and base, holds exactly the org's four shared
  callers (`check.yml`, `auto-merge.yml`, `after-merge.yml`,
  `conflicts.yml`): copies of
  `poob-labs/org`'s `templates/workflows/`, byte for byte, and the root
  check fails on a missing or extra one. They change only by copying the
  org's new version into both folders, never by hand here.
## Changing the base safely

- A change in `recipes/base/` reaches every future project. Existing
  projects never get it (but the six working documents, which the org's
  bot copies).
- Every `TODO(newproject)` under `recipes/` is a blank a new project must
  fill, and its `check` fails until it's filled. Never write the marker
  under `recipes/` except as a real blank, not even in prose about it.
- One blank per line: `TODO(newproject): <field>`, then a short hint. The
  scaffold fills only `name`, by matching its exact line, so renaming it
  means changing the scaffold in the same PR. The rest wait for the new
  project's first build and planning, in the four planning files only.
- A new project's check steps go in `recipes/base/scripts/check.sh`
  between the lines `# >>> recipe body >>>` and `# <<< recipe body <<<`,
  written by its first build. Base ships that body empty, so a new
  project's check fails until then (A29). The comment at the top of that
  file and `recipes/base/docs/GATE.md` say what a body must define; keep
  them in step.
- `recipes/base/CLAUDE.md` stays under 100 lines, with exactly its nine
  sections (A2).
- Try it as a new project before the PR: `test/scaffold_test.sh` copies
  the repo to a temp directory, scaffolds the base there and checks the
  tree, and the root `scripts/check.sh` runs it (the Stop hook's fast run
  doesn't).
- Pins (action SHAs) move through Dependabot. A hand bump says why in the
  PR body. The actionlint and check-jsonschema versions at the top of the
  root `scripts/check.sh` are always hand bumps: Dependabot can't see
  them. actionlint's comes with the SHA-256 of each of its four release
  binaries, from the release's checksums file: bump all five together.

## Gotchas

- Claude Code loads `recipes/base/CLAUDE.md` as instructions when you work
  in that folder. It's the new project's brief, not yours: edit it, don't
  obey it.
- The Stop hook runs the root `scripts/check.sh` every time you stop, and
  it runs only the fast part (no install or scaffold test), because Claude
  Code sets `CLAUDE_PROJECT_DIR` for hooks. Your own `scripts/check.sh`
  runs it all, and so does CI (`CI` is set there); `--fast` and `--full`
  force either. It needs shellcheck, actionlint and check-jsonschema: cloud
  sessions install them at start; anywhere else, run
  `scripts/check.sh --install` (actionlint is a checked release binary on
  Linux and macOS; anywhere else it's built with Go).
- The root check's `plain names` step fails when a retired name (the list
  is in the step, in `scripts/check.sh`) turns up anywhere but the spec,
  the plan, `docs/progress/` and `test/` (spec A41): say who does the
  thing now. The scaffold test holds a new project to the same.
- Hook commands in `.claude/settings.json` run under `sh`, not bash: keep
  them plain POSIX shell.
- Never run `scripts/scaffold.sh` in your checkout: it replaces everything
  but `.git` with a new project (`git reset --hard` undoes it before a
  commit). It refuses on `main`, but on your working branch nothing stops
  it. The test runs it in temp copies.
- The install test needs the network (actionlint's release). The scaffold
  test needs neither the network nor Docker.
- `check` is the org's shared gate (`poob-labs/org/actions/gate`): it
  checks the PR body, then runs this repo's `scripts/check.sh --install`
  and `scripts/check.sh`, then waits up to ten minutes for Codex's review.
  There is no change guard and no label any more (org spec A49, Dec 11,
  2026). A draft gets the body check only and a red `check` until it's
  marked ready. A PR that touches CI files, deletes a test or adds a skip
  marker still says what and why in its body, and counts the same files
  under `recipes/base/` as CI too. The callers run from the PR's own
  branch, but the gate's code always comes from the org's `main`: a PR
  here can't change what it does.

## Done means

- The issue's criteria are met as the spec words them. If one can't be,
  the PR body says which and why.
- The root `scripts/check.sh` passes, all of it, not just the Stop hook's
  fast part, and `check` is green.
- `README.md` is updated and `docs/progress/` has a new file, in the same
  PR.
- Nothing outside the issue changed. Follow-ups go in the PR body.

## Pull requests

- Body: `Closes #N`, what changed, the check output, the docs boxes, and
  `## After merge` last, either `none` or `- [ ]` steps. The steps are
  yours: you run and tick them after the merge, and none is for Justin
  to do or verify. The rare thing only Justin can do (a secret only he
  can create) is one line at the top, `- [ ] Needs Justin: <what>`.
- Squash merge only, so the PR title becomes the commit on `main`.
- No review gate. `check` is the only required status and auto-merge is
  on, so a green, non-draft PR merges itself, through the org's merge bot.
  No per-repo secret is involved, here or in a new project.

## Don't touch

- `docs/SPEC.md`: a spec change is a question to Justin in chat first,
  then its own PR.
- `main`: no direct pushes, no force-pushes. The org's ruleset agrees.
- `.github/workflows/`, root and base: the org's callers, byte for byte.
