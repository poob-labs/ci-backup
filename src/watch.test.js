import test from "node:test";
import assert from "node:assert/strict";
import { main } from "./watch.js";
import { startStandIn } from "../test/stand-in.js";

const run = async (env) => {
  const lines = [];
  const code = await main({ env, out: (text) => lines.push(text) });
  return { code, lines };
};

test("with no token it says so in one line and fails", async () => {
  const { code, lines } = await run({});
  assert.equal(code, 1);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^error: no BOT_TOKEN/);
});

test("signed in, it prints one line and passes", async () => {
  const gh = await startStandIn({ "GET /installation/repositories": { body: { total_count: 0, repositories: [] } } });
  try {
    const { code, lines } = await run({ BOT_TOKEN: "t0ken", GITHUB_API_URL: gh.url });
    assert.equal(code, 0);
    assert.deepEqual(lines, ["off: the watcher can reach GitHub; the look itself is built in task 2"]);
    assert.equal(gh.calls[0].authorization, "Bearer t0ken");
  } finally {
    await gh.close();
  }
});

test("a refused sign-in is one line with GitHub's status, never the token", async () => {
  const gh = await startStandIn({ "GET /installation/repositories": { status: 401, body: { message: "Bad credentials" } } });
  try {
    const { code, lines } = await run({ BOT_TOKEN: "t0ken", GITHUB_API_URL: gh.url });
    assert.equal(code, 1);
    assert.deepEqual(lines, ["error: couldn't sign in: GitHub answered 401"]);
  } finally {
    await gh.close();
  }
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
  assert.deepEqual(lines, ["error: couldn't sign in: couldn't reach GitHub"]);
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
