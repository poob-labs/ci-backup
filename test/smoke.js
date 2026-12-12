// The smoke run (scripts/check.sh): boots the real watcher, `node
// src/cli.js`, as the workflow does, against the GitHub stand-in, and
// checks what a run must always do (spec A9): exactly one line, exit 0 on a
// good look and 1 on a refused one, and the token never in what it prints.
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

for (const [name, status, code] of [
  ["a good look", 200, 0],
  ["a refused sign-in", 401, 1],
]) {
  const gh = await startStandIn({
    "GET /installation/repositories": { status, body: status === 200 ? { total_count: 0, repositories: [] } : { message: "Bad credentials" } },
  });
  const result = await watch(gh.url);
  await gh.close();
  const lines = result.out.split("\n").filter(Boolean);
  expect(result.code === code, `${name}: exits ${code} (got ${result.code})`);
  expect(lines.length === 1, `${name}: prints exactly one line (got ${lines.length})`);
  expect(!result.out.includes(TOKEN), `${name}: never prints the token`);
  expect(gh.calls.length > 0 && gh.calls.every((call) => call.authorization === `Bearer ${TOKEN}`), `${name}: signs in with the bot's token`);
}

process.exit(failed);
