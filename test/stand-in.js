// A stand-in for GitHub's REST API, on a free local port, for the tests and
// the smoke run. Give it routes, "METHOD /path" (the query string left
// off) to an answer: { status, body } or a function (request) => answer.
// It records every call: method, path with its query, body, and the
// authorization header, so a test can see what the watcher wrote.
import http from "node:http";

export async function startStandIn(routes = {}) {
  const calls = [];
  const server = http.createServer((request, response) => {
    let raw = "";
    request.on("data", (chunk) => (raw += chunk));
    request.on("end", async () => {
      const path = request.url;
      let body;
      try {
        body = raw ? JSON.parse(raw) : null;
      } catch {
        body = raw;
      }
      const call = { method: request.method, path, body, authorization: request.headers.authorization ?? null };
      calls.push(call);
      const route = routes[`${request.method} ${path.split("?")[0]}`];
      const answer = typeof route === "function" ? await route(call) : route;
      const status = answer?.status ?? (answer ? 200 : 404);
      response.writeHead(status, { "content-type": "application/json" });
      response.end(answer?.body === undefined ? (answer ? "" : '{"message":"Not Found"}') : JSON.stringify(answer.body));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}`,
    calls,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
