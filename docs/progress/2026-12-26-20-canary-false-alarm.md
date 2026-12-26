# The canary's own jobs no longer switch the backup on (issue 20)

The watcher switched on by mistake twice, on Dec 21 and Dec 26, 2026. The
home runners were working both times; the only jobs over 10 minutes in the
queue were the runner canary's, each waiting for one busy box. All org CI
ran on GitHub's machines for 8 hours and then 3 and a half, about 1,390 of
the org's included minutes.

Justin chose the fix on Dec 26: the canary's own jobs never count as stuck
(A2). `isCanary` in `src/decide.js` says what the canary is, for that and
for A4, and the look skips its runs before reading their jobs. Every other
stuck job still counts, and so does having no pool runner online.

What it costs: with one box off and the other working, a canary waiting
for the box that's off no longer switches the backup on. Real jobs do, if
the box that's left can't start them in 10 minutes.

Left: `watch.yml` was turned off on Dec 26 until this merges. The thread
that opened the pull request turns it on again and reads its first look.
GitHub starts the 5-minute schedule only every few hours, so a switch, or
the way back, can take that long. Not changed here.
