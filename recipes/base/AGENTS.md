# AGENTS.md

Claude Code writes the code here, one GitHub issue per pull request, with
`CLAUDE.md` as its brief. Claude handles pull request reviews, by the
guidelines below.

## Review guidelines

Before the diff, read `docs/SPEC.md` and the issue the pull request closes
(its body says `Closes #N`). Then flag only these:

- A criterion implemented narrower than `docs/SPEC.md` words it: a case, a
  limit or a kind of user the spec names that the change leaves out.
- A criterion with no test that would fail without the change.
- Any change to the locked acceptance tests (the tests that name a task of
  `docs/PLAN.md`), other than a build removing its own task's
  expected-failure marker (`test.fail`, `xfail` or `todo`) from the tests
  that name that task.
- Changes the issue didn't ask for.
- A secret in the diff: a key, token or password, in code, config, tests,
  docs or logs. Naming one (its variable) is fine.

Skip style, naming and formatting: `scripts/check.sh` lints. For each
finding, say which criterion or line it is about, and why it matters.
