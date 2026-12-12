// LOCKED acceptance tests for docs/SPEC.md A1 to A11. A build may only take
// the `todo` marker off its own task's tests (`{ todo: "task N" }`), and
// never edits, loosens or deletes a test here or in org.js. Each test runs
// one look (src/watch.js's main) against the fake org in org.js, or reads
// the repo's files, and checks what a caller sees: the line, the exit code,
// and the calls made to GitHub.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { org, addRun, addCanary, backupOn, look, GITHUB, TOKEN, OWNER, CANARY } from "./org.js";

const T2 = { todo: "task 2" };
const MODES = ["off", "on", "switched on", "switched back", "error"];
const VAR = `/orgs/${OWNER}/actions/variables`;

// What every look must hold (A8, A9): one line in the right shape, the
// exit code its mode gives, no forbidden text, and no write but the
// allowed ones.
function holds(result, state) {
  assert.equal(result.lines.length, 1, `exactly one line, got ${JSON.stringify(result.lines)}`);
  const [line] = result.lines;
  assert.ok(!/[\r\n]/.test(line), "one line");
  assert.ok(line.length <= 200, "at most 200 characters");
  const mode = MODES.find((m) => line.startsWith(`${m}: `));
  assert.ok(mode, `starts with a mode: ${line}`);
  assert.equal(result.code, mode === "error" ? 1 : 0, `exit code for ${mode}`);
  const forbidden = [TOKEN, "beelink", "box-", "secret-app", "pooblabs", "selected", '"group"', "refused by the test"];
  for (const word of forbidden) assert.ok(!line.includes(word), `the line never holds ${word}: ${line}`);
  for (const value of Object.values(state?.variables ?? {})) {
    if (value.value !== GITHUB) assert.ok(!line.includes(value.value), "the line never holds a variable's value");
  }
  const allowed = [
    new RegExp(`^POST ${VAR}$`),
    new RegExp(`^(PATCH|DELETE) ${VAR}/(CI_BACKUP|CI_RUNS_ON|CI_RUNS_ON_SMALL)$`),
    new RegExp(`^POST /repos/${OWNER}/[^/]+/actions/runs/\\d+/(cancel|rerun-failed-jobs|rerun)$`),
    new RegExp(`^POST /repos/${OWNER}/org/actions/workflows/${CANARY.replace(".", "\\.")}/dispatches$`),
  ];
  for (const write of result.writes) {
    const key = `${write.method} ${write.path.split("?")[0]}`;
    assert.ok(allowed.some((re) => re.test(key)), `a write it may not make: ${key}`);
    if (key === `POST ${VAR}`) assert.equal(write.body?.name, "CI_BACKUP", "it creates no variable but CI_BACKUP");
  }
  for (const call of result.calls) assert.equal(call.authorization, `Bearer ${TOKEN}`, "every call signs in as the bot");
  return mode;
}

const keyOf = (call) => `${call.method} ${call.path.split("?")[0]}`;
const writesTo = (result, re) => result.writes.filter((call) => re.test(keyOf(call)));
// The look read the pool (the group's runners) and each installed repo's
// runs: an "off" must come from a real look, not from saying nothing.
function looked(result, repos = ["org", "secret-app", "pooblabs"]) {
  const reads = result.calls.filter((call) => call.method === "GET").map(keyOf);
  assert.ok(reads.some((key) => /\/actions\/runner-groups\/2\/runners$|\/actions\/runners$/.test(key)), "it read the pool's runners");
  for (const repo of repos) assert.ok(reads.some((key) => key.startsWith(`GET /repos/${OWNER}/${repo}/actions/runs`)), `it read ${repo}'s runs`);
}
const offline = (state) => {
  for (const runner of state.runners[2]) runner.status = "offline";
};

// ---- A1: the workflow ----

const workflow = () => readFileSync(".github/workflows/watch.yml", "utf8");

test("A1: watch.yml runs every 5 minutes and by hand", T2, () => {
  const text = workflow();
  assert.match(text, /schedule:\s*\n\s*-\s*cron:\s*["']?\*\/5 \* \* \* \*["']?/);
  assert.match(text, /workflow_dispatch/);
});

test("A1: only from main, on ubuntu-24.04, one run at a time, none cancelled", T2, () => {
  const text = workflow();
  assert.match(text, /github\.ref\s*==\s*'refs\/heads\/main'/);
  assert.match(text, /runs-on:\s*ubuntu-24\.04\s*$/m);
  assert.ok(!/runs-on:.*(pool|vars\.)/.test(text), "never the pool or a variable's runner");
  assert.match(text, /concurrency:/);
  assert.match(text, /cancel-in-progress:\s*false/);
});

test("A1: signs in as the backup bot from the environment backup, for poob-labs", T2, () => {
  const text = workflow();
  assert.match(text, /environment:\s*backup\s*$/m);
  assert.match(text, /uses:\s*actions\/create-github-app-token@[0-9a-f]{40}/);
  assert.match(text, /client-id:\s*\$\{\{\s*vars\.BACKUP_BOT_CLIENT_ID\s*\}\}/);
  assert.match(text, /private-key:\s*\$\{\{\s*secrets\.BACKUP_BOT_PRIVATE_KEY\s*\}\}/);
  assert.match(text, /owner:\s*poob-labs/);
  assert.match(text, /BOT_TOKEN:\s*\$\{\{\s*steps\.[a-z-]+\.outputs\.token\s*\}\}/);
  assert.match(text, /node src\/cli\.js/);
});

test("A1: no other workflow names the environment, the key or a wider token", T2, () => {
  assert.ok(existsSync(".github/workflows/watch.yml"), "watch.yml is there");
  for (const file of readdirSync(".github/workflows")) {
    const text = readFileSync(`.github/workflows/${file}`, "utf8");
    if (file === "watch.yml") {
      assert.ok(!/permissions:[\s\S]*?:\s*write/.test(text), "watch.yml's own token writes nothing");
      continue;
    }
    assert.ok(!/BACKUP_BOT|environment:|secrets\./.test(text), `${file} names no secret or environment`);
    assert.ok(!/:\s*write/.test(text), `${file} asks for no write access`);
  }
});

// ---- A2: down ----

test("A2: pool up and backup off: off, and nothing written", T2, async () => {
  const state = org();
  addRun(state, "secret-app", { jobs: [{ labels: ["pool"], minutes: 5 }] });
  const result = await look(state);
  assert.equal(holds(result, state), "off");
  looked(result);
  assert.equal(result.writes.length, 0);
});

test("A2: no pool runner online is down", T2, async () => {
  const state = org();
  offline(state);
  assert.equal(holds(await look(state), state), "switched on");
});

test("A2: a runner labelled pool outside the group pool doesn't count", T2, async () => {
  const state = org();
  offline(state);
  state.runners[1].push({ id: 21, name: "beelink-other", status: "online", busy: false, labels: [{ name: "pool" }] });
  assert.equal(holds(await look(state), state), "switched on");
});

test("A2: a runner in the group pool without the label pool doesn't count", T2, async () => {
  const state = org();
  offline(state);
  state.runners[2].push({ id: 22, name: "beelink-pool-small-1", status: "online", busy: false, labels: [{ name: "pool-small" }] });
  assert.equal(holds(await look(state), state), "switched on");
});

for (const label of ["pool", "pool-small"]) {
  test(`A2: a job waiting over 10 minutes for ${label} is down, even with a runner online`, T2, async () => {
    const state = org();
    addRun(state, "secret-app", { jobs: [{ labels: [label], minutes: 11 }] });
    assert.equal(holds(await look(state), state), "switched on");
  });
}

test("A2: a stuck job in a run that has already started counts", T2, async () => {
  const state = org();
  addRun(state, "secret-app", { status: "in_progress", jobs: [{ labels: ["pool"], status: "completed", conclusion: "success", minutes: 30 }, { labels: ["pool"], minutes: 12 }] });
  assert.equal(holds(await look(state), state), "switched on");
});

test("A2: a job waiting over 10 minutes for other labels, or under 10 for the pool, is not down", T2, async () => {
  const state = org();
  addRun(state, "secret-app", { jobs: [{ labels: ["ubuntu-24.04"], minutes: 40 }] });
  addRun(state, "pooblabs", { jobs: [{ labels: ["pool"], minutes: 9 }] });
  const result = await look(state);
  assert.equal(holds(result, state), "off");
  looked(result);
  assert.equal(result.writes.length, 0);
});

test("A2: a repo the bot isn't installed on doesn't count", T2, async () => {
  const state = org();
  state.runs.elsewhere = [];
  addRun(state, "elsewhere", { jobs: [{ labels: ["pool"], minutes: 30 }] });
  const result = await look(state);
  assert.equal(holds(result, state), "off");
  looked(result);
  assert.ok(!result.calls.some((call) => call.path.includes("/elsewhere/")), "it never looks outside the bot's repos");
});

// ---- A3: switching on ----

test("A3: CI_BACKUP first, private, with exactly when, why and the two values; then both values to GitHub's machines", T2, async () => {
  const state = org();
  const before = { CI_RUNS_ON: state.variables.CI_RUNS_ON.value, CI_RUNS_ON_SMALL: state.variables.CI_RUNS_ON_SMALL.value };
  offline(state);
  const start = Date.now();
  const result = await look(state);
  assert.equal(holds(result, state), "switched on");
  const create = writesTo(result, new RegExp(`^POST ${VAR}$`));
  assert.equal(create.length, 1);
  assert.equal(create[0].body.visibility, "private");
  const recorded = JSON.parse(create[0].body.value);
  assert.deepEqual(Object.keys(recorded).sort(), ["CI_RUNS_ON", "CI_RUNS_ON_SMALL", "when", "why"]);
  assert.equal(recorded.CI_RUNS_ON, before.CI_RUNS_ON);
  assert.equal(recorded.CI_RUNS_ON_SMALL, before.CI_RUNS_ON_SMALL);
  assert.match(recorded.when, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);
  assert.ok(Date.parse(recorded.when) >= start - 1000 && Date.parse(recorded.when) <= Date.now() + 1000);
  assert.ok(recorded.why.length > 0 && !/[\r\n]/.test(recorded.why));
  const patches = writesTo(result, new RegExp(`^PATCH ${VAR}/CI_RUNS_ON(_SMALL)?$`));
  assert.equal(patches.length, 2);
  for (const patch of patches) {
    assert.deepEqual(Object.keys(patch.body), ["value"], "only the value changes");
    assert.equal(patch.body.value, GITHUB);
  }
  assert.ok(result.writes.indexOf(create[0]) < result.writes.indexOf(patches[0]), "CI_BACKUP goes first");
  assert.equal(state.variables.CI_RUNS_ON.visibility, "selected");
});

test("A3: a value already on GitHub's machines is still recorded and set", T2, async () => {
  const state = org();
  state.variables.CI_RUNS_ON_SMALL.value = GITHUB;
  offline(state);
  const result = await look(state);
  assert.equal(holds(result, state), "switched on");
  assert.equal(JSON.parse(state.variables.CI_BACKUP.value).CI_RUNS_ON_SMALL, GITHUB);
  assert.equal(state.variables.CI_RUNS_ON.value, GITHUB);
});

test("A3: if CI_BACKUP can't be created, neither value changes", T2, async () => {
  const state = org();
  offline(state);
  state.refuse[`^POST ${VAR}$`] = 500;
  const result = await look(state);
  assert.equal(holds(result, state), "error");
  assert.equal(writesTo(result, /^PATCH /).length, 0);
  assert.match(result.lines[0], /500/);
});

test("A3: if a value can't be set, CI_BACKUP stays and the next look finishes the job", T2, async () => {
  const state = org();
  offline(state);
  state.refuse[`^PATCH ${VAR}/CI_RUNS_ON_SMALL$`] = 502;
  const first = await look(state);
  assert.equal(holds(first, state), "error");
  assert.ok(state.variables.CI_BACKUP, "CI_BACKUP kept");
  assert.equal(writesTo(first, /^DELETE /).length, 0);
  delete state.refuse[`^PATCH ${VAR}/CI_RUNS_ON_SMALL$`];
  const second = await look(state);
  assert.equal(holds(second, state), "on");
  assert.equal(state.variables.CI_RUNS_ON_SMALL.value, GITHUB);
});

// ---- A4: starting stuck runs again ----

test("A4: switching on cancels each stuck run, then re-runs its failed and cancelled jobs", T2, async () => {
  const state = org();
  const a = addRun(state, "secret-app", { jobs: [{ labels: ["pool"], minutes: 15 }] });
  const b = addRun(state, "pooblabs", { status: "in_progress", jobs: [{ labels: ["pool-small"], minutes: 20 }] });
  const result = await look(state);
  assert.equal(holds(result, state), "switched on");
  for (const [repo, run] of [["secret-app", a], ["pooblabs", b]]) {
    const cancel = result.writes.findIndex((call) => keyOf(call) === `POST /repos/${OWNER}/${repo}/actions/runs/${run.id}/cancel`);
    const rerun = result.writes.findIndex((call) => keyOf(call) === `POST /repos/${OWNER}/${repo}/actions/runs/${run.id}/rerun-failed-jobs`);
    assert.ok(cancel >= 0 && rerun > cancel, `run in ${repo} cancelled, then re-run`);
    assert.equal(run.run_attempt, 2);
  }
  const lastPatch = result.writes.findLastIndex((call) => /^PATCH /.test(keyOf(call)));
  const firstCancel = result.writes.findIndex((call) => /\/cancel$/.test(keyOf(call)));
  assert.ok(lastPatch < firstCancel, "the values move before any run starts again");
});

test("A4: a run already re-run, and the canary, are left alone", T2, async () => {
  const state = org();
  offline(state);
  const again = addRun(state, "secret-app", { attempt: 2, jobs: [{ labels: ["pool"], minutes: 15 }] });
  const canary = addRun(state, "org", { path: `.github/workflows/${CANARY}`, branch: "main", jobs: [{ labels: ["pool", "box-gpu"], minutes: 30 }] });
  const result = await look(state);
  assert.equal(holds(result, state), "switched on");
  for (const run of [again, canary]) assert.equal(result.writes.filter((call) => call.path.includes(`/runs/${run.id}/`)).length, 0);
});

test("A4: a run that won't cancel is counted and left; the others still go", T2, async () => {
  const state = org();
  const stuck = addRun(state, "secret-app", { jobs: [{ labels: ["pool"], minutes: 15 }] });
  const fine = addRun(state, "pooblabs", { jobs: [{ labels: ["pool"], minutes: 15 }] });
  state.refuse[`^POST /repos/${OWNER}/secret-app/actions/runs/${stuck.id}/cancel$`] = 409;
  const result = await look(state);
  assert.equal(holds(result, state), "switched on");
  assert.equal(fine.run_attempt, 2, "the other run started again");
  assert.equal(stuck.run_attempt, 1);
  assert.match(result.lines[0], /1/, "the line counts what it couldn't start again");
});

test("A4: a run that cancels but won't re-run is counted and left; the others still go", T2, async () => {
  const state = org();
  const stuck = addRun(state, "secret-app", { jobs: [{ labels: ["pool"], minutes: 15 }] });
  const fine = addRun(state, "pooblabs", { jobs: [{ labels: ["pool"], minutes: 15 }] });
  state.refuse[`^POST /repos/${OWNER}/secret-app/actions/runs/${stuck.id}/rerun`] = 500;
  const result = await look(state);
  assert.equal(holds(result, state), "switched on");
  assert.ok(result.writes.some((call) => keyOf(call) === `POST /repos/${OWNER}/secret-app/actions/runs/${stuck.id}/cancel`), "it was cancelled");
  assert.equal(stuck.run_attempt, 1);
  assert.equal(fine.run_attempt, 2, "the other run started again");
  assert.match(result.lines[0], /1/, "the line counts what it couldn't start again");
});

test("A4: while on, a newly stuck run is started again too", T2, async () => {
  const state = org();
  backupOn(state);
  offline(state);
  const run = addRun(state, "secret-app", { jobs: [{ labels: ["pool"], minutes: 12 }] });
  const result = await look(state);
  assert.equal(holds(result, state), "on");
  assert.equal(run.run_attempt, 2);
});

// ---- A5: while on ----

test("A5: a half-done switch is finished: a value not on GitHub's machines is set", T2, async () => {
  const state = org();
  backupOn(state);
  offline(state);
  state.variables.CI_RUNS_ON.value = '{"group":"pool","labels":["pool"]}';
  const result = await look(state);
  assert.equal(holds(result, state), "on");
  assert.equal(state.variables.CI_RUNS_ON.value, GITHUB);
});

test("A5: with no pool runner online it stays on, starts no canary and changes no variable", T2, async () => {
  const state = org();
  backupOn(state);
  offline(state);
  const result = await look(state);
  assert.equal(holds(result, state), "on");
  assert.equal(writesTo(result, /\/variables/).length, 0);
  assert.equal(writesTo(result, /\/dispatches$/).length, 0);
});

test("A5: a pool runner back and no canary since the switch: it starts the canary on main", T2, async () => {
  const state = org();
  backupOn(state, { minutesAgo: 30 });
  addCanary(state, { startedMinutesAgo: 60 }); // passed, but before the switch
  const result = await look(state);
  assert.equal(holds(result, state), "on");
  const dispatch = writesTo(result, /\/dispatches$/);
  assert.equal(dispatch.length, 1);
  assert.equal(dispatch[0].body?.ref, "main");
  assert.ok(state.variables.CI_BACKUP, "still on");
});

test("A5: a canary queued or running since the switch: it waits", T2, async () => {
  for (const status of ["queued", "in_progress"]) {
    const state = org();
    backupOn(state, { minutesAgo: 30 });
    addCanary(state, { status, conclusion: null, startedMinutesAgo: 10 });
    const result = await look(state);
    assert.equal(holds(result, state), "on");
    assert.equal(writesTo(result, /\/dispatches$|\/variables/).length, 0);
  }
});

test("A5: a canary that failed since the switch: it stays on and says the canary failed", T2, async () => {
  const state = org();
  backupOn(state, { minutesAgo: 30 });
  addCanary(state, { conclusion: "failure", startedMinutesAgo: 10 });
  const result = await look(state);
  assert.equal(holds(result, state), "on");
  assert.match(result.lines[0], /canary/i);
  assert.match(result.lines[0], /fail/i);
  assert.equal(writesTo(result, /\/dispatches$|\/variables/).length, 0);
});

test("A5: a canary that passed on another branch doesn't count", T2, async () => {
  const state = org();
  backupOn(state, { minutesAgo: 30 });
  addCanary(state, { startedMinutesAgo: 10, branch: "try-something" });
  const result = await look(state);
  assert.equal(holds(result, state), "on");
  assert.ok(state.variables.CI_BACKUP);
});

// ---- A6: switching back ----

test("A6: a canary passed since the switch: both values back as recorded, then CI_BACKUP deleted", T2, async () => {
  const state = org();
  const recorded = backupOn(state, { minutesAgo: 30 });
  addCanary(state, { conclusion: "failure", startedMinutesAgo: 20 });
  addCanary(state, { conclusion: "success", startedMinutesAgo: 10 });
  const result = await look(state);
  assert.equal(holds(result, state), "switched back");
  assert.equal(state.variables.CI_RUNS_ON.value, recorded.CI_RUNS_ON);
  assert.equal(state.variables.CI_RUNS_ON_SMALL.value, recorded.CI_RUNS_ON_SMALL);
  assert.equal(state.variables.CI_BACKUP, undefined);
  const patches = writesTo(result, /^PATCH /);
  const del = result.writes.findIndex((call) => keyOf(call) === `DELETE ${VAR}/CI_BACKUP`);
  for (const patch of patches) assert.deepEqual(Object.keys(patch.body), ["value"]);
  assert.ok(del > result.writes.indexOf(patches.at(-1)), "CI_BACKUP goes last");
});

test("A6: if a value can't be set back, CI_BACKUP stays", T2, async () => {
  const state = org();
  backupOn(state, { minutesAgo: 30 });
  addCanary(state, { startedMinutesAgo: 10 });
  state.refuse[`^PATCH ${VAR}/CI_RUNS_ON$`] = 500;
  const result = await look(state);
  assert.equal(holds(result, state), "error");
  assert.ok(state.variables.CI_BACKUP);
  assert.equal(writesTo(result, /^DELETE /).length, 0);
});

// ---- A7: a CI_BACKUP it can't read ----

for (const [name, value] of [
  ["not JSON", "on since this morning"],
  ["without when", JSON.stringify({ why: "x", CI_RUNS_ON: "a", CI_RUNS_ON_SMALL: "b" })],
  ["with a value that isn't a string", JSON.stringify({ when: new Date().toISOString(), why: "x", CI_RUNS_ON: 1, CI_RUNS_ON_SMALL: "b" })],
]) {
  test(`A7: a CI_BACKUP ${name} leaves backup on, writes nothing and fails`, T2, async () => {
    const state = org();
    state.variables.CI_BACKUP = { value, visibility: "private" };
    addCanary(state, { startedMinutesAgo: 1 });
    addRun(state, "secret-app", { jobs: [{ labels: ["pool"], minutes: 15 }] });
    const result = await look(state);
    assert.equal(holds(result, state), "error");
    assert.match(result.lines[0], /CI_BACKUP/);
    assert.equal(writesTo(result, /\/variables|\/dispatches$/).length, 0);
    assert.equal(state.variables.CI_BACKUP.value, value);
  });
}

// ---- A9: one line ----

test("A9: a GitHub failure is an error line with the step and the status only", T2, async () => {
  const state = org();
  state.refuse[`^GET /orgs/${OWNER}/actions/runner-groups`] = 503;
  state.refuse[`^GET /orgs/${OWNER}/actions/runners`] = 503;
  const result = await look(state);
  assert.equal(holds(result, state), "error");
  assert.match(result.lines[0], /503/);
});

test("A9: switching on says why and how many runs it started again", T2, async () => {
  const state = org();
  addRun(state, "secret-app", { jobs: [{ labels: ["pool"], minutes: 15 }] });
  addRun(state, "pooblabs", { jobs: [{ labels: ["pool"], minutes: 15 }] });
  const result = await look(state);
  assert.equal(holds(result, state), "switched on");
  assert.match(result.lines[0], /\b2\b/);
});

// ---- A10: its own check (task 1, built) ----

test("A10: check.yml runs the install and the check as job check, read-only, no secret", () => {
  const text = readFileSync(".github/workflows/check.yml", "utf8");
  assert.match(text, /pull_request:/);
  assert.match(text, /push:\s*\n\s*branches:\s*\[main\]/);
  assert.match(text, /^jobs:\s*\n\s{2}check:/m);
  assert.match(text, /runs-on:\s*ubuntu-24\.04\s*$/m);
  assert.match(text, /permissions:\s*\n\s*contents:\s*read\s*\n(?!\s+\S+:\s*(read|write))/);
  assert.ok(!/secrets\.|environment:/.test(text));
  assert.match(text, /bash scripts\/check\.sh --install/);
  assert.match(text, /bash scripts\/check\.sh\s*$/m);
});

test("A10: the check runs lint, the tests against the coverage floor, and a smoke run", () => {
  const text = readFileSync("scripts/check.sh", "utf8");
  for (const step of ["recipe_lint", "recipe_test", "recipe_smoke"]) assert.match(text, new RegExp(`^${step}\\(\\)`, "m"));
  assert.match(text, /--test-coverage-lines="\$floor"/);
  assert.ok(existsSync("coverage-floor.txt") && existsSync("test/smoke.js") && existsSync("test/stand-in.js"));
});

// ---- A11: the README ----

test("A11: the README says what it does, how to read it, the one-time setup and where forcing is", T2, () => {
  const text = readFileSync("README.md", "utf8");
  for (const words of ["CI_BACKUP", "status", "PoobLabs", "Actions tab", "BACKUP_BOT_PRIVATE_KEY", "BACKUP_BOT_CLIENT_ID", "environment `backup`", "RUNBOOK"]) {
    assert.ok(text.includes(words), `README names ${words}`);
  }
  assert.ok(!/not built yet|isn't here/.test(text), "README no longer says the watcher isn't built");
});
