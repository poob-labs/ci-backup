# 2026-12-12: #2 the plan, the stack and the check

The repo's first pull request: the template scaffolded as `ci-backup`,
the spec (A1 to A11, the watcher's side of org A65) and the plan (two
tasks), and task 1 built here: Node 22 with no runtime package, ESLint,
Node's test runner held at 100% line coverage, a stand-in GitHub, the
GitHub client, the one-line printer, and a frame that signs in and
prints one line. The four shared callers are gone (a public repo can't
use the org's private actions); `check.yml` is the repo's own.

Next: the locked acceptance tests for task 2, then task 2, the watcher.
Justin makes the backup bot and the environment `backup` once it merges.
