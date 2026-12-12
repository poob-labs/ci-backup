# 2026-12-12: #5 the watcher

The watcher is built (task 2, A1 to A9 and A11). `watch.yml` runs it every
5 minutes and by hand, from `main` only, on GitHub's machines, one run at a
time, signed in as the backup bot from the environment `backup`.
`src/decide.js` holds what it decides (a pool runner, a stuck job, a run
that may start again, reading `CI_BACKUP`, the canary's word since the
switch), as pure functions with property tests; `src/watch.js` reads,
decides, acts and prints the one line. The task's acceptance tests lost
their `todo` markers and pass; the smoke run boots a full look.

Left: Justin's one-time setup (README, Deploy): the bot, the environment
`backup` with `main` as its only branch, its key and client id. Until then
every run fails at sign-in and nothing moves. Unverified until the first
real outage: that a re-run reads the moved runner values.
