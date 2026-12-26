// The watcher: one look, one line, then it exits (spec A2 to A9). src/cli.js
// runs it; watch.yml runs that every 5 minutes with the backup bot's token
// in BOT_TOKEN. GITHUB_API_URL is GitHub's address, which Actions sets (the
// stand-in's in the tests).
//
// It reads (the pool's runners, the stuck runs across the bot's repos,
// CI_BACKUP), decides with the pure functions in decide.js, acts, and
// prints the line. Every run's log is public: nothing but that line is
// printed, and an error names the step and GitHub's status only.
import { client, GitHubError } from "./github.js";
import { line } from "./line.js";
import {
  BACKUP,
  CANARY,
  GITHUB_MACHINES,
  HELD,
  POOL_GROUP,
  canarySince,
  downReason,
  isCanary,
  onlinePoolRunner,
  readBackup,
  restartWords,
  restartable,
  stuckJob,
} from "./decide.js";

export const OWNER = "poob-labs";
const VARIABLES = `/orgs/${OWNER}/actions/variables`;
// How long a cancelled run may take to finish cancelling (A4).
export const CANCEL_WAIT_MS = 2 * 60 * 1000;
const POLL_MS = 5000;

// A step that failed: its name in words and GitHub's status.
class StepError extends Error {
  constructor(step, error) {
    super(`couldn't ${step}: ${error instanceof GitHubError ? error.message : "something went wrong"}`);
  }
}

async function step(name, work) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof StepError) throw error;
    throw new StepError(name, error);
  }
}

export async function main({ env = process.env, out = console.log, fetch = globalThis.fetch, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), now = () => Date.now() } = {}) {
  if (!env.BOT_TOKEN) {
    out(line("error", "no BOT_TOKEN: the workflow signs in as the backup bot and passes its token"));
    return 1;
  }
  const github = client({ token: env.BOT_TOKEN, api: env.GITHUB_API_URL || undefined, fetch });
  try {
    const [mode, why] = await lookOnce({ github, sleep, now });
    out(line(mode, why));
    return mode === "error" ? 1 : 0;
  } catch (error) {
    out(line("error", error instanceof StepError ? error.message : "something went wrong"));
    return 1;
  }
}

async function lookOnce({ github, sleep, now }) {
  const backupValue = await step("read CI_BACKUP", () => readVariable(github, BACKUP));
  const online = await step("read the runners", () => poolRunnersOnline(github));
  const stuck = await step("read the runs", () => stuckRuns(github, now()));

  if (backupValue !== null) {
    const backup = readBackup(backupValue);
    if (!backup) return ["error", `${BACKUP} isn't what the watcher writes, so it can't move CI back: fix it by hand (org runbook, GitHub backup)`];
    await step("set the runner values", () => pointAtGitHub(github));
    const restarted = await restart(github, stuck, { sleep, now });
    const counts = restartWords(restarted);
    const tail = counts ? `; ${counts}` : "";
    if (online === 0) return ["on", `no pool runner online${tail}`];
    const runs = await step("read the canary's runs", () => github.list(`/repos/${OWNER}/org/actions/workflows/${CANARY}/runs?branch=main`, "workflow_runs"));
    const verdict = canarySince(runs, backup.when);
    if (verdict === "passed") {
      await step("put the runner values back", async () => {
        for (const name of HELD) await github.patch(`${VARIABLES}/${name}`, { value: backup[name] });
      });
      await step(`delete ${BACKUP}`, () => github.delete(`${VARIABLES}/${BACKUP}`));
      return ["switched back", `the canary passed, so CI is back on the pool${tail}`];
    }
    if (verdict === "running") return ["on", `a pool runner is back; waiting for the canary${tail}`];
    if (verdict === "failed") return ["on", `the canary failed since the switch: fix the pool, then run the canary by hand${tail}`];
    await step("start the canary", () => github.post(`/repos/${OWNER}/org/actions/workflows/${CANARY}/dispatches`, { ref: "main" }));
    return ["on", `a pool runner is back; started the canary${tail}`];
  }

  const why = downReason({ online, stuck: stuck.length });
  if (!why) return ["off", "the pool is up"];
  const values = await step("read the runner values", async () => {
    const read = {};
    for (const name of HELD) {
      const value = await readVariable(github, name);
      if (value === null) throw new GitHubError(404);
      read[name] = value;
    }
    return read;
  });
  const record = { when: new Date(now()).toISOString(), why, CI_RUNS_ON: values.CI_RUNS_ON, CI_RUNS_ON_SMALL: values.CI_RUNS_ON_SMALL };
  await step(`create ${BACKUP}`, () => github.post(VARIABLES, { name: BACKUP, value: JSON.stringify(record), visibility: "private" }));
  await step("set the runner values", () => pointAtGitHub(github, values));
  const counts = restartWords(await restart(github, stuck, { sleep, now }));
  return ["switched on", `${why}${counts ? `; ${counts}` : ""}`];
}

// An org variable's value, or null when it isn't there.
async function readVariable(github, name) {
  try {
    const variable = await github.get(`${VARIABLES}/${name}`);
    return typeof variable?.value === "string" ? variable.value : null;
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return null;
    throw error;
  }
}

// Each of the two values to GitHub's machines, the value only (A3, A5).
// Given the values just read, it sets them all; else it reads each and
// sets the ones that aren't there yet.
async function pointAtGitHub(github, known) {
  for (const name of HELD) {
    const value = known ? known[name] : await readVariable(github, name);
    if (known || value !== GITHUB_MACHINES) await github.patch(`${VARIABLES}/${name}`, { value: GITHUB_MACHINES });
  }
}

// How many pool runners are online: the group `pool`'s runners labelled
// `pool` (A2).
async function poolRunnersOnline(github) {
  const groups = await github.list(`/orgs/${OWNER}/actions/runner-groups`, "runner_groups");
  const group = groups.find((g) => g?.name === POOL_GROUP);
  if (!group) return 0;
  const runners = await github.list(`/orgs/${OWNER}/actions/runner-groups/${group.id}/runners`, "runners");
  return runners.filter(onlinePoolRunner).length;
}

// Every stuck run in the repos the bot is installed on: { repo, run }. The
// canary's never count (A2): its jobs wait for one box each, so they queue
// behind that box's real work while the pool is fine.
async function stuckRuns(github, at) {
  const repos = (await github.list("/installation/repositories", "repositories")).filter((repo) => String(repo?.owner?.login).toLowerCase() === OWNER);
  const found = [];
  for (const repo of repos) {
    const seen = new Set();
    for (const status of ["queued", "in_progress"]) {
      const runs = await github.list(`/repos/${OWNER}/${repo.name}/actions/runs?status=${status}`, "workflow_runs");
      for (const run of runs) {
        if (seen.has(run.id)) continue;
        seen.add(run.id);
        if (isCanary(run, repo.name)) continue;
        const jobs = await github.list(`/repos/${OWNER}/${repo.name}/actions/runs/${run.id}/jobs?filter=latest`, "jobs");
        if (jobs.some((job) => stuckJob(job, at))) found.push({ repo: repo.name, run });
      }
    }
  }
  return found;
}

// Cancel each stuck run that may start again, wait for them to finish
// cancelling, then re-run their failed and cancelled jobs (A4). They're
// cancelled together and share one wait of CANCEL_WAIT_MS, so a large
// outage can't spend the job's time limit on runs that won't cancel.
async function restart(github, stuck, { sleep, now }) {
  const counts = { started: 0, failed: 0 };
  let waiting = [];
  for (const { repo, run } of stuck) {
    if (!restartable(run, repo)) continue;
    const path = `/repos/${OWNER}/${repo}/actions/runs/${run.id}`;
    try {
      await github.post(`${path}/cancel`);
      waiting.push(path);
    } catch {
      counts.failed += 1;
    }
  }
  const until = now() + CANCEL_WAIT_MS;
  const cancelled = [];
  while (waiting.length) {
    const still = [];
    for (const path of waiting) {
      try {
        const current = await github.get(path);
        (current?.status === "completed" ? cancelled : still).push(path);
      } catch {
        counts.failed += 1;
      }
    }
    waiting = still;
    if (!waiting.length) break;
    if (now() >= until) {
      counts.failed += waiting.length;
      break;
    }
    await sleep(POLL_MS);
  }
  for (const path of cancelled) {
    try {
      await github.post(`${path}/rerun-failed-jobs`);
      counts.started += 1;
    } catch {
      counts.failed += 1;
    }
  }
  return counts;
}
