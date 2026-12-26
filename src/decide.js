// What the watcher decides, apart from what it reads and does (spec A2 to
// A7). Pure: everything comes in as GitHub gave it, and `now` is a number
// of milliseconds.

export const GITHUB_MACHINES = '"ubuntu-24.04"';
export const HELD = Object.freeze(["CI_RUNS_ON", "CI_RUNS_ON_SMALL"]);
export const BACKUP = "CI_BACKUP";
export const POOL_GROUP = "pool";
export const POOL_LABELS = Object.freeze(["pool", "pool-small"]);
export const CANARY = "runner-canary.yml";
export const STUCK_AFTER_MS = 10 * 60 * 1000;

const labelsOf = (thing) => (Array.isArray(thing?.labels) ? thing.labels.map((label) => (typeof label === "string" ? label : label?.name)) : []);

// A pool runner that's online: label `pool`, GitHub's status `online`.
// (Its group is the caller's to check: GitHub lists runners by group.)
export const onlinePoolRunner = (runner) => runner?.status === "online" && labelsOf(runner).includes("pool");

// A stuck job: queued, for `pool` or `pool-small`, created over 10 minutes
// before now (A2).
export function stuckJob(job, now) {
  if (job?.status !== "queued") return false;
  if (!labelsOf(job).some((label) => POOL_LABELS.includes(label))) return false;
  const created = Date.parse(job.created_at);
  return Number.isFinite(created) && now - created > STUCK_AFTER_MS;
}

// The repo whose runner-canary.yml is the canary (spec: poob-labs/org).
export const CANARY_REPO = "org";

// Whether a run in repo is the canary: that workflow in poob-labs/org
// alone. GitHub may give the path with a ref after it
// (`.github/workflows/runner-canary.yml@main`): that part is left off.
export const isCanary = (run, repo) => repo === CANARY_REPO && String(run?.path ?? "").replace(/@.*$/, "").endsWith(`/${CANARY}`);

// Whether a stuck run in repo may be started again (A4): not already a
// re-run, and not the canary, which must run on the pool.
export const restartable = (run, repo) => Number(run?.run_attempt ?? 1) < 2 && !isCanary(run, repo);

// CI_BACKUP's value as the watcher wrote it, or null when it can't be
// read: not JSON, or no `when` (a time) or either value as a string (A7).
export function readBackup(value) {
  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  if (typeof parsed.when !== "string" || !Number.isFinite(Date.parse(parsed.when))) return null;
  if (HELD.some((name) => typeof parsed[name] !== "string")) return null;
  return { when: parsed.when, why: typeof parsed.why === "string" ? parsed.why : "", CI_RUNS_ON: parsed.CI_RUNS_ON, CI_RUNS_ON_SMALL: parsed.CI_RUNS_ON_SMALL };
}

// The canary's word since the switch (A5): its runs on main that started
// at or after `when`. "passed" if any passed, else "running" if any is
// queued or running, else "failed" if any finished, else "none".
export function canarySince(runs, when) {
  const since = Date.parse(when);
  const mine = (Array.isArray(runs) ? runs : []).filter((run) => {
    const started = Date.parse(run?.run_started_at ?? run?.created_at);
    return run?.head_branch === "main" && Number.isFinite(started) && started >= since;
  });
  if (mine.some((run) => run.status === "completed" && run.conclusion === "success")) return "passed";
  if (mine.some((run) => run.status !== "completed")) return "running";
  if (mine.length) return "failed";
  return "none";
}

// Why the pool is down, or null when it's up (A2).
export function downReason({ online, stuck }) {
  if (online === 0) return "no pool runner online";
  if (stuck > 0) return "a job waited over 10 minutes for the pool";
  return null;
}

// How many runs started again, and how many couldn't, in words (A9).
export function restartWords({ started, failed }) {
  const runs = (n) => `${n} run${n === 1 ? "" : "s"}`;
  if (!started && !failed) return "";
  const parts = [`started ${runs(started)} again`];
  if (failed) parts.push(`${failed} couldn't be`);
  return parts.join(", ");
}
