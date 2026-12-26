import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { canarySince, downReason, isCanary, onlinePoolRunner, readBackup, restartWords, restartable, stuckJob, STUCK_AFTER_MS } from "./decide.js";

const NOW = Date.parse("2026-12-12T15:00:00Z");
const at = (ms) => new Date(NOW - ms).toISOString();

test("a pool runner is online and labelled pool, by name or by object", () => {
  assert.ok(onlinePoolRunner({ status: "online", labels: [{ name: "pool" }] }));
  assert.ok(onlinePoolRunner({ status: "online", labels: ["pool"] }));
  assert.ok(!onlinePoolRunner({ status: "offline", labels: ["pool"] }));
  assert.ok(!onlinePoolRunner({ status: "online", labels: ["pool-small"] }));
  assert.ok(!onlinePoolRunner({ status: "online" }));
  assert.ok(!onlinePoolRunner(null));
});

test("a stuck job is queued for the pool for over 10 minutes", () => {
  assert.ok(stuckJob({ status: "queued", labels: ["pool-small"], created_at: at(STUCK_AFTER_MS + 1) }, NOW));
  assert.ok(!stuckJob({ status: "queued", labels: ["pool"], created_at: at(STUCK_AFTER_MS) }, NOW));
  assert.ok(!stuckJob({ status: "in_progress", labels: ["pool"], created_at: at(STUCK_AFTER_MS * 3) }, NOW));
  assert.ok(!stuckJob({ status: "queued", labels: ["ubuntu-24.04"], created_at: at(STUCK_AFTER_MS * 3) }, NOW));
  assert.ok(!stuckJob({ status: "queued", labels: ["pool"], created_at: "whenever" }, NOW));
  assert.ok(!stuckJob(undefined, NOW));
});

test("property: a job is stuck only past 10 minutes, whatever its age", () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 10 * STUCK_AFTER_MS }), (age) => {
      assert.equal(stuckJob({ status: "queued", labels: ["pool"], created_at: at(age) }, NOW), age > STUCK_AFTER_MS);
    }),
  );
});

test("a run starts again once, and never the canary", () => {
  assert.ok(restartable({ run_attempt: 1, path: ".github/workflows/check.yml" }, "app"));
  assert.ok(restartable({}, "app"));
  assert.ok(!restartable({ run_attempt: 2, path: ".github/workflows/check.yml" }, "app"));
  assert.ok(!restartable({ run_attempt: 1, path: ".github/workflows/runner-canary.yml" }, "org"));
});

test("the canary's path with a ref after it is still the canary", () => {
  assert.ok(!restartable({ run_attempt: 1, path: ".github/workflows/runner-canary.yml@main" }, "org"));
  assert.ok(!restartable({ run_attempt: 1, path: ".github/workflows/runner-canary.yml@refs/heads/main" }, "org"));
  assert.ok(restartable({ run_attempt: 1, path: ".github/workflows/check.yml@main" }, "org"));
});

test("the canary is runner-canary.yml in org, whatever ref follows, and nothing else", () => {
  for (const ref of ["", "@main", "@refs/heads/try/x@y"]) assert.ok(isCanary({ path: `.github/workflows/runner-canary.yml${ref}` }, "org"));
  assert.ok(!isCanary({ path: ".github/workflows/runner-canary.yml" }, "app"));
  for (const path of [".github/workflows/check.yml", ".github/workflows/not-runner-canary.yml", ".github/workflows/check.yml@runner-canary.yml", "", undefined]) assert.ok(!isCanary({ path }, "org"));
  assert.ok(!isCanary(undefined, "org"));
});

test("a workflow named runner-canary.yml in another repo isn't the canary", () => {
  assert.ok(restartable({ run_attempt: 1, path: ".github/workflows/runner-canary.yml" }, "app"));
});

test("CI_BACKUP reads only as the watcher writes it", () => {
  const good = { when: "2026-12-12T10:00:00Z", why: "w", CI_RUNS_ON: "a", CI_RUNS_ON_SMALL: "b" };
  assert.deepEqual(readBackup(JSON.stringify(good)), good);
  assert.equal(readBackup(JSON.stringify({ ...good, why: 3 })).why, "");
  for (const bad of ["nope", "null", "[]", "3", JSON.stringify({ ...good, when: "later" }), JSON.stringify({ ...good, when: 1 }), JSON.stringify({ ...good, CI_RUNS_ON_SMALL: null })]) {
    assert.equal(readBackup(bad), null, bad);
  }
});

test("property: whatever text CI_BACKUP holds, reading it never throws", () => {
  fc.assert(fc.property(fc.string(), (text) => {
    const read = readBackup(text);
    assert.ok(read === null || typeof read.when === "string");
  }));
});

test("the canary's word counts only main's runs started since the switch", () => {
  const when = at(30 * 60 * 1000);
  const run = (minutes, status, conclusion, branch = "main") => ({ head_branch: branch, status, conclusion, run_started_at: at(minutes * 60 * 1000) });
  assert.equal(canarySince([], when), "none");
  assert.equal(canarySince(null, when), "none");
  assert.equal(canarySince([run(40, "completed", "success")], when), "none");
  assert.equal(canarySince([run(10, "completed", "success", "x")], when), "none");
  assert.equal(canarySince([run(10, "completed", "failure")], when), "failed");
  assert.equal(canarySince([run(10, "completed", "failure"), run(5, "queued", null)], when), "running");
  assert.equal(canarySince([run(10, "completed", "failure"), run(5, "completed", "success")], when), "passed");
  assert.equal(canarySince([{ head_branch: "main", status: "queued", created_at: at(60 * 1000) }], when), "running");
  assert.equal(canarySince([{ head_branch: "main", status: "queued" }], when), "none");
});

test("down says why, up is null", () => {
  assert.equal(downReason({ online: 0, stuck: 0 }), "no pool runner online");
  assert.equal(downReason({ online: 2, stuck: 1 }), "a job waited over 10 minutes for the pool");
  assert.equal(downReason({ online: 1, stuck: 0 }), null);
});

test("restart counts in words", () => {
  assert.equal(restartWords({ started: 0, failed: 0 }), "");
  assert.equal(restartWords({ started: 1, failed: 0 }), "started 1 run again");
  assert.equal(restartWords({ started: 2, failed: 1 }), "started 2 runs again, 1 couldn't be");
});
