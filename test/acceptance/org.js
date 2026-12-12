// LOCKED with the acceptance tests (watcher.test.js): a build may only take
// its own task's `todo` markers off those tests, and never edits, loosens or
// deletes this file or a test.
//
// A fake poob-labs org behind the stand-in GitHub (test/stand-in.js): the
// runner groups and their runners, the repos the backup bot is installed
// on, their runs and jobs, the org's Actions variables and the canary's
// runs in poob-labs/org. It answers the REST paths the watcher may use and
// changes its state on writes, so a look sees what it did. `look(org)` runs
// one look (src/watch.js's main) against it and gives back the exit code,
// the lines printed and every call made.
import { startStandIn } from "../stand-in.js";
import { main } from "../../src/watch.js";

export const OWNER = "poob-labs";
export const CANARY = "runner-canary.yml";
export const GITHUB = '"ubuntu-24.04"';
export const TOKEN = "fake-bot-t0ken";
const MINUTE = 60 * 1000;

export const ago = (minutes) => new Date(Date.now() - minutes * MINUTE).toISOString();

// A fresh org: one pool runner online, the two values on the pool, backup
// off, no runs. Tests change what they need.
export function org() {
  return {
    groups: [
      { id: 1, name: "Default" },
      { id: 2, name: "pool" },
    ],
    // runners by group id
    runners: {
      1: [],
      2: [{ id: 11, name: "beelink-pool-std-1", status: "online", busy: false, labels: [{ name: "pool" }, { name: "box-beelink" }] }],
    },
    repos: ["org", "secret-app", "pooblabs"],
    // runs by repo: { id, name, path, head_branch, status, conclusion, run_attempt, created_at, run_started_at, jobs: [...] }
    runs: { org: [], "secret-app": [], pooblabs: [] },
    variables: {
      CI_RUNS_ON: { value: '{"group":"pool","labels":["pool"]}', visibility: "selected" },
      CI_RUNS_ON_SMALL: { value: '{"group":"pool","labels":["pool-small"]}', visibility: "selected" },
    },
    // Answers to force: "METHOD path-regex" -> status
    refuse: {},
    nextId: 1000,
  };
}

let ids = 500;
// A run in repo, with jobs. A job: { labels, status, minutes } (minutes ago created).
export function addRun(state, repo, { status = "queued", attempt = 1, jobs = [], path = ".github/workflows/check.yml", branch = "feature", startedMinutesAgo = 20, conclusion = null } = {}) {
  const id = (ids += 1);
  const run = {
    id,
    name: path.split("/").pop().replace(/\.ya?ml$/, ""),
    path,
    head_branch: branch,
    status,
    conclusion,
    run_attempt: attempt,
    created_at: ago(startedMinutesAgo),
    run_started_at: ago(startedMinutesAgo),
    jobs: jobs.map((job, i) => ({
      id: id * 100 + i,
      run_id: id,
      name: `job ${i}`,
      status: job.status ?? "queued",
      conclusion: job.conclusion ?? null,
      labels: job.labels,
      created_at: ago(job.minutes ?? 0),
      started_at: null,
      runner_name: job.runner ?? null,
    })),
  };
  state.runs[repo].push(run);
  return run;
}

export function addCanary(state, { status = "completed", conclusion = "success", startedMinutesAgo = 5, branch = "main", event = "workflow_dispatch" } = {}) {
  const run = addRun(state, "org", { status, conclusion, path: `.github/workflows/${CANARY}`, branch, startedMinutesAgo, jobs: [] });
  run.event = event;
  return run;
}

export function backupOn(state, { minutesAgo = 30, why = "no pool runner online" } = {}) {
  const recorded = { CI_RUNS_ON: state.variables.CI_RUNS_ON.value, CI_RUNS_ON_SMALL: state.variables.CI_RUNS_ON_SMALL.value };
  state.variables.CI_BACKUP = { value: JSON.stringify({ when: ago(minutesAgo), why, ...recorded }), visibility: "private" };
  state.variables.CI_RUNS_ON.value = GITHUB;
  state.variables.CI_RUNS_ON_SMALL.value = GITHUB;
  return recorded;
}

const ok = (body, status = 200) => ({ status, body });
const bare = (run) => {
  const copy = { ...run };
  delete copy.jobs;
  return copy;
};
const query = (path) => new URLSearchParams(path.split("?")[1] ?? "");

function route(state, call) {
  const path = call.path.split("?")[0];
  const key = `${call.method} ${path}`;
  for (const [pattern, status] of Object.entries(state.refuse)) {
    if (new RegExp(pattern).test(key)) return { status, body: { message: "refused by the test" } };
  }
  const org = `/orgs/${OWNER}/actions`;
  let m;
  if (key === "GET /installation/repositories") {
    return ok({ total_count: state.repos.length, repositories: state.repos.map((name) => ({ name, full_name: `${OWNER}/${name}`, owner: { login: OWNER } })) });
  }
  if (key === `GET ${org}/runner-groups`) return ok({ total_count: state.groups.length, runner_groups: state.groups });
  if ((m = key.match(new RegExp(`^GET ${org}/runner-groups/(\\d+)/runners$`)))) {
    const runners = state.runners[m[1]] ?? [];
    return ok({ total_count: runners.length, runners });
  }
  if (key === `GET ${org}/runners`) {
    const runners = Object.values(state.runners).flat();
    return ok({ total_count: runners.length, runners });
  }
  if (key === `GET ${org}/variables`) {
    const variables = Object.entries(state.variables).map(([name, v]) => ({ name, ...v }));
    return ok({ total_count: variables.length, variables });
  }
  if ((m = key.match(new RegExp(`^(GET|PATCH|DELETE) ${org}/variables/([A-Z_]+)$`)))) {
    const variable = state.variables[m[2]];
    if (!variable) return ok({ message: "Not Found" }, 404);
    if (m[1] === "GET") return ok({ name: m[2], ...variable });
    if (m[1] === "DELETE") {
      delete state.variables[m[2]];
      return ok(undefined, 204);
    }
    if (typeof call.body?.value === "string") variable.value = call.body.value;
    if (call.body?.visibility) variable.visibility = call.body.visibility;
    return ok(undefined, 204);
  }
  if (key === `POST ${org}/variables`) {
    const { name, value, visibility } = call.body ?? {};
    if (!name || typeof value !== "string") return ok({ message: "Invalid" }, 422);
    if (state.variables[name]) return ok({ message: "Already exists" }, 409);
    state.variables[name] = { value, visibility };
    return ok(undefined, 201);
  }
  if ((m = key.match(new RegExp(`^GET /repos/${OWNER}/([^/]+)/actions/workflows/([^/]+)/runs$`)))) {
    const q = query(call.path);
    let runs = (state.runs[m[1]] ?? []).filter((run) => run.path.endsWith(`/${m[2]}`));
    if (q.get("branch")) runs = runs.filter((run) => run.head_branch === q.get("branch"));
    if (q.get("status")) runs = runs.filter((run) => run.status === q.get("status") || run.conclusion === q.get("status"));
    return ok({ total_count: runs.length, workflow_runs: runs.map(bare) });
  }
  if ((m = key.match(new RegExp(`^POST /repos/${OWNER}/([^/]+)/actions/workflows/([^/]+)/dispatches$`)))) {
    if (m[1] === "org" && m[2] === CANARY) {
      addCanary(state, { status: "queued", conclusion: null, startedMinutesAgo: 0 });
      return ok(undefined, 204);
    }
    return ok({ message: "Not Found" }, 404);
  }
  if ((m = key.match(new RegExp(`^GET /repos/${OWNER}/([^/]+)/actions/runs$`)))) {
    const q = query(call.path);
    let runs = state.runs[m[1]] ?? [];
    if (q.get("status")) runs = runs.filter((run) => run.status === q.get("status") || run.conclusion === q.get("status"));
    if (q.get("branch")) runs = runs.filter((run) => run.head_branch === q.get("branch"));
    return ok({ total_count: runs.length, workflow_runs: runs.map(bare) });
  }
  if ((m = key.match(new RegExp(`^(GET|POST) /repos/${OWNER}/([^/]+)/actions/runs/(\\d+)(/[a-z-]+)?$`)))) {
    const run = (state.runs[m[2]] ?? []).find((r) => String(r.id) === m[3]);
    if (!run) return ok({ message: "Not Found" }, 404);
    const [, method, , , tail] = m;
    if (method === "GET" && !tail) {
      return ok(bare(run));
    }
    if (method === "GET" && tail === "/jobs") return ok({ total_count: run.jobs.length, jobs: run.jobs });
    if (method === "POST" && tail === "/cancel") {
      if (run.status === "completed") return ok({ message: "Cannot cancel a completed run" }, 409);
      run.status = "completed";
      run.conclusion = "cancelled";
      for (const job of run.jobs) if (job.status !== "completed") Object.assign(job, { status: "completed", conclusion: "cancelled" });
      return ok({}, 202);
    }
    if (method === "POST" && (tail === "/rerun-failed-jobs" || tail === "/rerun")) {
      if (run.status !== "completed") return ok({ message: "Run is not done" }, 403);
      run.status = "queued";
      run.conclusion = null;
      run.run_attempt += 1;
      for (const job of run.jobs) if (tail === "/rerun" || job.conclusion !== "success") Object.assign(job, { status: "queued", conclusion: null, created_at: new Date().toISOString() });
      return ok({}, 201);
    }
  }
  return null;
}

// One look against this org. Returns { code, lines, calls, writes }.
export async function look(state, env = {}) {
  const routes = new Proxy({}, { get: (_, key) => (typeof key === "string" ? (call) => route(state, call) : undefined) });
  const gh = await startStandIn(routes);
  const lines = [];
  try {
    const code = await main({ env: { BOT_TOKEN: TOKEN, GITHUB_API_URL: gh.url, ...env }, out: (text) => lines.push(String(text)) });
    const writes = gh.calls.filter((call) => call.method !== "GET");
    return { code, lines, calls: gh.calls, writes };
  } finally {
    await gh.close();
  }
}
