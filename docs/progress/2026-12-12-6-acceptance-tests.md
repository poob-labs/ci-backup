# 2026-12-12: #6 acceptance tests for the watcher

The locked acceptance tests for A1 to A11, in `test/acceptance/`: a fake
poob-labs org behind the stand-in GitHub (`org.js`: runner groups, runners,
repos, runs, jobs, the org's variables and the canary's runs, changed by
the watcher's writes), and `watcher.test.js`, one or more tests per
criterion. Every test of task 2 carries `{ todo: "task 2" }`; the A10
tests cover task 1, already built, and pass unmarked. Nothing existing
changed.

Next: task 2, the watcher (issue #5).
