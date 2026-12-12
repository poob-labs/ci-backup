// The watcher: one look, one line, then it exits (spec A9). The
// workflow (.github/workflows/watch.yml, task 2) runs it every 5 minutes
// with the backup bot's token in BOT_TOKEN; GITHUB_API_URL is GitHub's
// address, which Actions sets (the stand-in's in the tests).
//
// src/cli.js runs it. The frame (task 1): it proves it can reach GitHub with the token it was
// given. The look itself (the pool, switching on and back) is task 2.
import { client, GitHubError } from "./github.js";
import { line } from "./line.js";

export async function main({ env = process.env, out = console.log, fetch = globalThis.fetch } = {}) {
  if (!env.BOT_TOKEN) {
    out(line("error", "no BOT_TOKEN: the workflow signs in as the backup bot and passes its token"));
    return 1;
  }
  const github = client({ token: env.BOT_TOKEN, api: env.GITHUB_API_URL || undefined, fetch });
  try {
    await github.get("/installation/repositories?per_page=1");
  } catch (error) {
    out(line("error", `couldn't sign in: ${error instanceof GitHubError ? error.message : "something went wrong"}`));
    return 1;
  }
  out(line("off", "the watcher can reach GitHub; the look itself is built in task 2"));
  return 0;
}
