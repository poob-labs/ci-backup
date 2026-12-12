import test from "node:test";
import assert from "node:assert/strict";
import { client, GitHubError, MAX_PAGES } from "./github.js";
import { startStandIn } from "../test/stand-in.js";

test("get signs in with the token and reads GitHub's JSON", async () => {
  const gh = await startStandIn({ "GET /thing": { body: { a: 1 } } });
  try {
    const github = client({ token: "t0ken", api: `${gh.url}/` });
    assert.deepEqual(await github.get("/thing"), { a: 1 });
    assert.equal(gh.calls[0].authorization, "Bearer t0ken");
  } finally {
    await gh.close();
  }
});

test("post, patch and delete send their bodies; an empty answer is null", async () => {
  const gh = await startStandIn({
    "POST /p": { status: 201, body: { made: true } },
    "PATCH /p": { status: 204 },
    "DELETE /p": { status: 204 },
  });
  try {
    const github = client({ token: "t", api: gh.url });
    assert.deepEqual(await github.post("/p", { x: 1 }), { made: true });
    assert.deepEqual(await github.post("/p"), { made: true });
    assert.equal(await github.patch("/p", { value: "v" }), null);
    assert.equal(await github.delete("/p"), null);
    assert.deepEqual(gh.calls[0].body, { x: 1 });
    assert.deepEqual(gh.calls[1].body, {});
    assert.deepEqual(gh.calls.find((c) => c.method === "PATCH").body, { value: "v" });
  } finally {
    await gh.close();
  }
});

test("list reads every page under its key, and stops on a short page", async () => {
  const page = (n) => Array.from({ length: n }, (_, i) => ({ id: i }));
  const gh = await startStandIn({
    "GET /runners": (call) => ({ body: { runners: /&page=1$/.test(call.path) ? page(100) : page(3) } }),
    "GET /bare": { body: page(2) },
  });
  try {
    const github = client({ token: "t", api: gh.url });
    assert.equal((await github.list("/runners?x=1", "runners")).length, 103);
    assert.match(gh.calls[0].path, /\?x=1&per_page=100&page=1$/);
    assert.equal((await github.list("/bare")).length, 2);
    assert.match(gh.calls.at(-1).path, /\/bare\?per_page=100&page=1$/);
  } finally {
    await gh.close();
  }
});

test("list stops after MAX_PAGES, and refuses an answer that isn't a list", async () => {
  const full = Array.from({ length: 100 }, (_, i) => ({ id: i }));
  const gh = await startStandIn({ "GET /endless": { body: full }, "GET /odd": { body: { nope: 1 } } });
  try {
    const github = client({ token: "t", api: gh.url });
    assert.equal((await github.list("/endless")).length, 100 * MAX_PAGES);
    await assert.rejects(github.list("/odd", "runners"), (error) => error instanceof GitHubError && error.status === 200);
  } finally {
    await gh.close();
  }
});

test("an error says GitHub's status and nothing else: no path, no body, no token", async () => {
  const gh = await startStandIn({ "GET /secret-repo-name": { status: 403, body: { message: "secret-repo-name is private" } }, "GET /bad": () => null });
  try {
    const github = client({ token: "t0ken", api: gh.url });
    await assert.rejects(github.get("/secret-repo-name"), (error) => {
      assert.equal(error.message, "GitHub answered 403");
      assert.equal(error.status, 403);
      return true;
    });
    await assert.rejects(github.get("/bad"), /GitHub answered 404/);
  } finally {
    await gh.close();
  }
});

test("an answer that isn't JSON, or no answer at all, is an error too", async () => {
  const notJson = async () => new Response("<html>", { status: 200 });
  await assert.rejects(client({ token: "t", fetch: notJson }).get("/x"), /GitHub answered 200/);
  const down = async () => {
    throw new Error("ECONNREFUSED 10.0.0.1");
  };
  await assert.rejects(client({ token: "t", fetch: down }).get("/x"), (error) => error.message === "couldn't reach GitHub" && error.status === null);
});

test("the default address is GitHub's own", async () => {
  let asked;
  const fetch = async (url) => {
    asked = url;
    return new Response("{}", { status: 200 });
  };
  await client({ token: "t", fetch }).get("/rate_limit");
  assert.equal(asked, "https://api.github.com/rate_limit");
});
