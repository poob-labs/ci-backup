// Acceptance tests for plan "Working method in every repo": the six
// documents as a set, and what they never do (spec A22, task 22).
//
// LOCKED. These tests were written before the build, from docs/SPEC.md. A
// build may only remove the expected-failure marker ({ todo: "task N" })
// from its own task's tests; it never edits, loosens or deletes a test.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { BLANK, DOCS, PLACEHOLDER, JOB_DOCS, base, chunks, doc, repo } from "./helpers.mjs";


const all = () => DOCS.map((rel) => ({ rel, text: doc(rel) }));

test("A22: docs/working/ holds exactly the five job documents, under recipes/base/ and at the root", () => {
  for (const root of [base, repo]) {
    assert.ok(fs.lstatSync(path.join(root, "docs/WORKING.md")).isFile(), `${root}/docs/WORKING.md`);
    const dir = path.join(root, "docs/working");
    assert.ok(fs.lstatSync(dir).isDirectory(), `${dir} is a plain folder`);
    assert.deepEqual(fs.readdirSync(dir).sort(), [...JOB_DOCS].sort(), `${dir} holds the five and nothing else`);
    for (const f of JOB_DOCS) assert.ok(fs.lstatSync(path.join(dir, f)).isFile(), `${dir}/${f} is a plain file`);
  }
});

test("A22: each root copy is byte-identical to its file under recipes/base/", () => {
  for (const rel of DOCS) {
    const a = fs.readFileSync(path.join(base, rel));
    const b = fs.readFileSync(path.join(repo, rel));
    assert.ok(a.equals(b), `${rel} differs from recipes/base/${rel}`);
  }
});

// A31: there is no change guard; the folder is named only as CI files a
// pull request says what and why about.
test("A22: .claude/ is named only as CI files a pull request says what and why about", () => {
  const bad = [];
  for (const { rel, text } of all()) {
    for (const c of chunks(text)) {
      if (c.includes(".claude") && !/\bCI\b/.test(c)) bad.push(`${rel}: ${c}`);
    }
  }
  assert.deepEqual(bad, [], "lines that name .claude/ other than as CI files");
});

test("A22: no line tells a thread to message, start or wait on another session, or to ask the Director", () => {
  const banned = [
    /jarvis-request/,
    /\b(SendMessage|send_message|send_later|create_session|subscribe_pr_activity|ScheduleWakeup|CronCreate)\b/,
    /\bask(s|ing)?\s+(the\s+)?(Engineering\s+)?Director\b/i,
    /\brequest\s+to\s+the\s+(Engineering\s+)?Director\b/i,
  ];
  const bad = [];
  for (const { rel, text } of all()) {
    text.split("\n").forEach((line, i) => {
      if (banned.some((re) => re.test(line))) bad.push(`${rel}:${i + 1}: ${line}`);
    });
  }
  assert.deepEqual(bad, []);
});

test("A22: no scaffold blank, no {{ placeholder, nothing the scaffold fills", () => {
  const bad = [];
  for (const { rel, text } of all()) {
    if (text.includes(BLANK)) bad.push(`${rel}: a scaffold blank`);
    if (PLACEHOLDER.test(text)) bad.push(`${rel}: a {{ placeholder`);
    if (/\bnew-project\b/.test(text)) bad.push(`${rel}: the recipes' placeholder package name`);
  }
  assert.deepEqual(bad, []);
});

// --- Plain names (A37, A39, A40; task 27) -----------------------------------

test("A39: the six documents name no Director, no manual of its, no Doe-managed line and nobody retired", () => {
  // The two lines that tell a thread how to move off an old heading stay (A41).
  const allowed = [/`## Jarvis: after merge` gets the new heading/, /`## Jarvis API` section, the old name/];
  const banned = /jarvis|\bcody\b|\bdoe\b|doe-managed|director|engineer:|manager:|ci fixer/i;
  const bad = [];
  for (const { rel, text } of all()) {
    text.split("\n").forEach((line, i) => {
      if (banned.test(line) && !allowed.some((re) => re.test(line))) bad.push(`${rel}:${i + 1}: ${line}`);
    });
  }
  assert.deepEqual(bad, []);
});

test("A37: the documents name `## After merge`, and red-check.md says an old heading gets the new one", () => {
  for (const rel of ["docs/WORKING.md", "docs/working/plan.md", "docs/working/tests.md", "docs/working/build.md"]) {
    assert.ok(doc(rel).includes("`## After merge`"), `${rel} names the heading`);
    assert.ok(!doc(rel).includes("Jarvis: after merge"), `${rel} still names the old heading`);
  }
  const row = doc("docs/working/red-check.md").split("\n").find((l) => l.startsWith("| `check/pr-body`"));
  assert.ok(row, "red-check.md has a row for check/pr-body");
  assert.ok(row.includes("`## After merge`") && /`## Jarvis: after merge` gets the new heading/.test(row),
    "the row names the new heading and says the old one is renamed");
});

test("A40: tests.md and build.md say Assistant API", () => {
  for (const rel of ["docs/working/tests.md", "docs/working/build.md"]) {
    assert.ok(doc(rel).includes("Assistant API"), `${rel} says Assistant API`);
  }
});
