// Every GitHub call the watcher makes goes through here: GitHub's REST API,
// signed in with the backup bot's short-lived token. Its errors carry
// GitHub's status code and nothing else, never a path, a body or the token,
// because the watcher's runs are public (spec A9).

export class GitHubError extends Error {
  constructor(status) {
    super(status ? `GitHub answered ${status}` : "couldn't reach GitHub");
    this.status = status;
  }
}

// The most pages a list reads (100 items each), so a broken answer can't
// keep the watcher reading for ever.
export const MAX_PAGES = 10;

// A client for one token. api is GitHub's address (the stand-in's in the
// tests); fetch is the one to use (Node's own by default).
export function client({ token, api = "https://api.github.com", fetch = globalThis.fetch }) {
  const base = String(api).replace(/\/+$/, "");

  async function call(method, path, body) {
    let response;
    try {
      response = await fetch(`${base}${path}`, {
        method,
        headers: {
          accept: "application/vnd.github+json",
          authorization: `Bearer ${token}`,
          "x-github-api-version": "2022-11-28",
          "user-agent": "ci-backup",
          ...(body === undefined ? {} : { "content-type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new GitHubError(null);
    }
    if (!response.ok) throw new GitHubError(response.status);
    const text = await response.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      throw new GitHubError(response.status);
    }
  }

  // Every item of a list GitHub pages, under key when the answer is an
  // object ({ total_count, runners: [...] }), or the answer itself.
  async function list(path, key) {
    const items = [];
    const join = path.includes("?") ? "&" : "?";
    for (let page = 1; page <= MAX_PAGES; page += 1) {
      const answer = await call("GET", `${path}${join}per_page=100&page=${page}`);
      const found = key ? answer?.[key] : answer;
      if (!Array.isArray(found)) throw new GitHubError(200);
      items.push(...found);
      if (found.length < 100) break;
    }
    return items;
  }

  return {
    get: (path) => call("GET", path),
    list,
    post: (path, body = {}) => call("POST", path, body),
    patch: (path, body) => call("PATCH", path, body),
    delete: (path) => call("DELETE", path),
  };
}
