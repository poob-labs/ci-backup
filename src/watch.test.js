import test from "node:test";
import assert from "node:assert/strict";
import { main, CANCEL_WAIT_MS } from "./watch.js";
import { startStandIn } from "../test/stand-in.js";

// A small org for the cases the acceptance tests' fake org doesn't reach:
// one pool runner (online or not), no repos unless given, the two values.
function routes({ online = true, groups = [{ id: 2, name: "pool" }], repos = [], runs = {}, jobs = {}, runStatus = "in_progress", variables = {} } = {}) {
  const vars = { CI_RUNS_ON: '"x"', CI_RUNS_ON_SMALL: '"y"', ...variables };
  return new Proxy(
    {},
    {
      get: () => (call) => {
        const path = call.path.split("?")[0];
        const k = `${call.method} ${path}`;
        let m;
        if (k === "GET /orgs/poob-labs/actions/runner-groups") return { body: { runner_groups: groups } };
        if (k === "GET /orgs/poob-labs/actions/runner-groups/2/runners") return { body: { runners: [{ status: online ? "online" : "offline", labels: [{ name: "pool" }] }] } };
        if (k === "GET /installation/repositories") return { body: { repositories: repos } };
        if ((m = k.match(/^GET \/orgs\/poob-labs\/actions\/variables\/(\w+)$/))) return vars[m[1]] === undefined ? { status: 404, body: {} } : { body: { name: m[1], value: vars[m[1]] } };
        if ((m = k.match(/^GET \/repos\/poob-labs\/(\w+)\/actions\/runs$/))) return { body: { workflow_runs: call.path.includes("status=queued") ? (runs[m[1]] ?? []) : [] } };
        if ((m = k.match(/^GET \/repos\/poob-labs\/\w+\/actions\/runs\/(\d+)\/jobs$/))) return { body: { jobs: jobs[m[1]] ?? [] } };
        if (/^GET \/repos\/poob-labs\/\w+\/actions\/runs\/\d+$/.test(k)) return { body: { status: runStatus } };
        if (call.method !== "GET") return { status: call.method === "POST" && path.endsWith("/variables") ? 201 : 204 };
        return null;
      },
    },
  );
}

async function run(setup, extra = {}) {
  const gh = await startStandIn(routes(setup));
  const lines = [];
  try {
    const code = await main({ env: { BOT_TOKEN: "t0ken", GITHUB_API_URL: gh.url }, out: (text) => lines.push(text), ...extra });
    return { code, lines, calls: gh.calls };
  } finally {
    await gh.close();
  }
}

const stuck = () => ({
  repos: [{ name: "app", owner: { login: "poob-labs" } }, { name: "theirs", owner: { login: "someone-else" } }],
  runs: { app: [{ id: 7, run_attempt: 1, path: ".github/workflows/check.yml" }] },
  jobs: { 7: [{ status: "queued", labels: ["pool"], created_at: new Date(Date.now() - 20 * 60 * 1000).toISOString() }] },
});

test("with no token it says so in one line and fails", async () => {
  const lines = [];
  const code = await main({ env: {}, out: (text) => lines.push(text) });
  assert.equal(code, 1);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^error: no BOT_TOKEN/);
});

test("pool up and backup off: one off line, nothing written", async () => {
  const { code, lines, calls } = await run({});
  assert.equal(code, 0);
  assert.deepEqual(lines, ["off: the pool is up"]);
  assert.ok(calls.every((call) => call.method === "GET" && call.authorization === "Bearer t0ken"));
});

// The canary as it was on Dec 21 and 26, 2026: jobs for one busy box, over
// 10 minutes in the queue, while the rest of the pool worked.
const canaryWaiting = (repo = "org", more = {}) => ({
  repos: [{ name: repo, owner: { login: "poob-labs" } }],
  runs: { [repo]: [{ id: 9, run_attempt: 1, path: ".github/workflows/runner-canary.yml@main" }] },
  jobs: { 9: [{ status: "queued", labels: ["pool", "box-gpu"], created_at: new Date(Date.now() - 24 * 60 * 1000).toISOString() }] },
  ...more,
});

test("the canary's own jobs waiting over 10 minutes don't switch backup on", async () => {
  const { code, lines, calls } = await run(canaryWaiting());
  assert.equal(code, 0);
  assert.deepEqual(lines, ["off: the pool is up"]);
  assert.ok(calls.every((call) => call.method === "GET"));
});

test("a real job stuck beside the waiting canary still switches it on", async () => {
  const both = canaryWaiting();
  const real = stuck();
  const { lines, calls } = await run({ repos: [...both.repos, ...real.repos], runs: { ...both.runs, ...real.runs }, jobs: { ...both.jobs, ...real.jobs }, runStatus: "completed" });
  assert.deepEqual(lines, ["switched on: a job waited over 10 minutes for the pool; started 1 run again"]);
  assert.ok(!calls.some((call) => call.method !== "GET" && call.path.includes("/runs/9/")), "the canary is left alone");
});

test("another org workflow's stuck job, or another repo's runner-canary.yml, still counts", async () => {
  const check = canaryWaiting("org", { runs: { org: [{ id: 9, run_attempt: 1, path: ".github/workflows/check.yml" }] } });
  for (const setup of [check, canaryWaiting("app")]) {
    const { lines } = await run({ ...setup, runStatus: "completed" });
    assert.match(lines[0], /^switched on: a job waited over 10 minutes for the pool/);
  }
});

test("with no pool runner online, a waiting canary changes nothing: it switches on", async () => {
  const { lines } = await run(canaryWaiting("org", { online: false }));
  assert.deepEqual(lines, ["switched on: no pool runner online"]);
});

test("no group called pool is no pool runner online", async () => {
  const { lines } = await run({ groups: [{ id: 1, name: "Default" }] });
  assert.match(lines[0], /^switched on: no pool runner online$/);
});

test("a refused sign-in is one line with the step and GitHub's status, never the token", async () => {
  const gh = await startStandIn(new Proxy({}, { get: () => ({ status: 401, body: { message: "Bad credentials" } }) }));
  const lines = [];
  const code = await main({ env: { BOT_TOKEN: "t0ken", GITHUB_API_URL: gh.url }, out: (text) => lines.push(text) });
  await gh.close();
  assert.equal(code, 1);
  assert.deepEqual(lines, ["error: couldn't read CI_BACKUP: GitHub answered 401"]);
});

test("anything else going wrong is still one line", async () => {
  const lines = [];
  const code = await main({
    env: { BOT_TOKEN: "t" },
    out: (text) => lines.push(text),
    fetch: () => {
      throw new TypeError("boom");
    },
  });
  assert.equal(code, 1);
  assert.deepEqual(lines, ["error: couldn't read CI_BACKUP: couldn't reach GitHub"]);
});

test("a fault that isn't GitHub's is one line too", async () => {
  const { code, lines } = await run({ online: false }, { now: () => Number.NaN });
  assert.equal(code, 1);
  assert.deepEqual(lines, ["error: something went wrong"]);
});

test("a runner value that isn't there stops the switch before anything is written", async () => {
  const { code, lines, calls } = await run({ online: false, variables: { CI_RUNS_ON_SMALL: undefined } });
  assert.equal(code, 1);
  assert.deepEqual(lines, ["error: couldn't read the runner values: GitHub answered 404"]);
  assert.ok(calls.every((call) => call.method === "GET"));
});

test("a run still cancelling after 2 minutes is counted and left, waiting in between", async () => {
  let clock = Date.now();
  const naps = [];
  const { code, lines, calls } = await run(stuck(), {
    now: () => clock,
    sleep: async (ms) => {
      naps.push(ms);
      clock += ms;
    },
  });
  assert.equal(code, 0);
  assert.match(lines[0], /^switched on: a job waited over 10 minutes for the pool; started 0 runs again, 1 couldn't be$/);
  assert.ok(naps.length > 0 && naps.reduce((a, b) => a + b, 0) >= CANCEL_WAIT_MS);
  assert.ok(!calls.some((call) => call.path.endsWith("/rerun-failed-jobs")));
  assert.ok(!calls.some((call) => call.path.includes("/theirs/")), "another owner's repo is never read");
});

test("the entry runs one look with the process's own settings and sets the exit status", async (t) => {
  const saved = process.env.BOT_TOKEN;
  delete process.env.BOT_TOKEN;
  const said = t.mock.method(console, "log", () => {});
  try {
    await import("./cli.js");
    assert.equal(process.exitCode, 1);
    assert.match(said.mock.calls[0].arguments[0], /^error: no BOT_TOKEN/);
  } finally {
    process.exitCode = 0;
    if (saved !== undefined) process.env.BOT_TOKEN = saved;
  }
});

test("eight runs that won't cancel and one that will: one shared wait, and the ninth starts again", async () => {
  let clock = Date.now();
  let slept = 0;
  const old = new Date(Date.now() - 20 * 60 * 1000).toISOString();
  const runs = Array.from({ length: 9 }, (_, i) => ({ id: 100 + i, run_attempt: 1, path: ".github/workflows/check.yml" }));
  const jobs = Object.fromEntries(runs.map((r) => [r.id, [{ status: "queued", labels: ["pool"], created_at: old }]]));
  const base = routes({ repos: [{ name: "app", owner: { login: "poob-labs" } }], runs: { app: runs }, jobs });
  const gh = await startStandIn(
    new Proxy(
      {},
      {
        get: (_, key) => (call) => {
          if (call.method === "GET" && /\/actions\/runs\/108$/.test(call.path)) return { body: { status: "completed" } };
          if (call.method === "GET" && /\/actions\/runs\/107$/.test(call.path)) return { status: 502, body: {} };
          return base[key](call);
        },
      },
    ),
  );
  const lines = [];
  const code = await main({
    env: { BOT_TOKEN: "t", GITHUB_API_URL: gh.url },
    out: (text) => lines.push(text),
    now: () => clock,
    sleep: async (ms) => {
      slept += ms;
      clock += ms;
    },
  });
  const calls = gh.calls;
  await gh.close();
  assert.equal(code, 0);
  assert.equal(lines[0], "switched on: a job waited over 10 minutes for the pool; started 1 run again, 8 couldn't be");
  assert.ok(slept >= CANCEL_WAIT_MS && slept < CANCEL_WAIT_MS + 10 * 1000, `one shared wait (slept ${slept} ms)`);
  assert.deepEqual(calls.filter((c) => c.path.endsWith("/rerun-failed-jobs")).map((c) => c.path), ["/repos/poob-labs/app/actions/runs/108/rerun-failed-jobs"]);
});
