// The smoke run (scripts/check.sh): boots the real watcher, `node
// src/cli.js`, as the workflow does, against the GitHub stand-in, and
// checks what a run must always do (spec A9): exactly one line, exit 0 on a
// good look (the pool up: "off") and 1 on a refused one, and the token
// never in what it prints.
import { spawn } from "node:child_process";
import { startStandIn } from "./stand-in.js";

const TOKEN = "smoke-t0ken-never-printed";

function watch(api) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ["src/cli.js"], {
      env: { PATH: process.env.PATH, BOT_TOKEN: TOKEN, GITHUB_API_URL: api },
    });
    let out = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    child.stderr.on("data", (chunk) => (out += chunk));
    child.on("close", (code) => resolve({ code, out }));
  });
}

let failed = 0;
const expect = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failed = 1;
};

// A quiet org: one pool runner online, one repo with nothing waiting,
// backup off.
const quiet = {
  "GET /orgs/poob-labs/actions/variables/CI_BACKUP": { status: 404, body: { message: "Not Found" } },
  "GET /orgs/poob-labs/actions/runner-groups": { body: { runner_groups: [{ id: 2, name: "pool" }] } },
  "GET /orgs/poob-labs/actions/runner-groups/2/runners": { body: { runners: [{ status: "online", labels: [{ name: "pool" }] }] } },
  "GET /installation/repositories": { body: { repositories: [{ name: "app", owner: { login: "poob-labs" } }] } },
  "GET /repos/poob-labs/app/actions/runs": { body: { workflow_runs: [] } },
};
const refused = new Proxy({}, { get: () => ({ status: 401, body: { message: "Bad credentials" } }) });

for (const [name, routes, code, want] of [
  ["a good look", quiet, 0, /^off: the pool is up$/],
  ["a refused sign-in", refused, 1, /^error: couldn't read CI_BACKUP: GitHub answered 401$/],
]) {
  const gh = await startStandIn(routes);
  const result = await watch(gh.url);
  await gh.close();
  const lines = result.out.split("\n").filter(Boolean);
  expect(result.code === code, `${name}: exits ${code} (got ${result.code})`);
  expect(lines.length === 1, `${name}: prints exactly one line (got ${lines.length})`);
  expect(want.test(lines[0] ?? ""), `${name}: says ${want}`);
  expect(!result.out.includes(TOKEN), `${name}: never prints the token`);
  expect(gh.calls.length > 0 && gh.calls.every((call) => call.authorization === `Bearer ${TOKEN}`), `${name}: signs in with the bot's token`);
}

process.exit(failed);
