# Spec

Written by the planning session from Justin's idea and his answers to its
questions. He reads no pull request: being asked was his check. Once the
planning PR merges, a spec change is a question to Justin in chat first,
then its own PR.

## Goal

TODO(newproject): goal. What this is for and what changes for Justin once it works, in a paragraph.

## Who it's for

TODO(newproject): users. Each kind of user (Justin, his assistant, a Discord server, the public) and what they need from it.

## Out of scope

TODO(newproject): out of scope. What this deliberately won't do, so no session builds it.

## Acceptance criteria

Numbered and testable. `docs/PLAN.md` tasks point at them by number, and a
task is done when its criteria are met as written. Numbers never change:
add new ones at the end, strike out a dropped one (`~~A4.~~`) instead of
renumbering.

TODO(newproject): acceptance criteria. A list: **A1.** ..., **A2.** ...

## Assistant API

Every app has an API for Justin's assistant from its first version: a
summary read it can show at a glance, detail reads behind it, and writes
for what it feeds in. It answers on the tailnet only, and its auth keeps no secret in the
repo. A PR that changes an endpoint updates its doc in the same PR.

- TODO(newproject): API base path. Where the endpoints live, e.g. `/api/v1` on the app's own host and port.
- TODO(newproject): API auth. How a call proves it's the assistant, with no secret in the repo (a token kept on the box, say).
- TODO(newproject): API summary read. The one call that says how things stand, and what it returns.
- TODO(newproject): API detail reads. The calls for one item or a list of them, and what each returns.
- TODO(newproject): API writes. What the assistant feeds in and where it lands, or "None yet."
- TODO(newproject): API docs. Where it's documented: `docs/API.md`, or the README for a small one.

## Deploy path

TODO(newproject): deploy path. Where it runs, how a merge gets there, what first-time setup runs once (scripts under `deploy/setup/`), how to tell it's healthy.

## Risks

TODO(newproject): risks. What could go wrong and what guards against it, or "None worth writing down."
