// Acceptance tests for plan "Working method in every repo": the entry
// document, docs/WORKING.md (spec A12 to A16, task 18).
//
// LOCKED. These tests were written before the build, from docs/SPEC.md. A
// build may only remove the expected-failure marker ({ todo: "task N" })
// from its own task's tests; it never edits, loosens or deletes a test.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
  PLACEHOLDER, base, doc, headings, lineCount, oneChunkSays, read, repo, says, section, squash, tableRows,
} from "./helpers.mjs";

const entry = () => doc("docs/WORKING.md");

const SECTIONS = [
  "Who this is for",
  "Your job and its document",
  "Rules for every job",
  "One job at a time",
  "Asking Justin",
  "Keeping work safe to resume",
  "Filling in the blanks",
  "What GitHub enforces, and what only this document says",
  "When these documents are out of date",
];

// --- A12 -------------------------------------------------------------------

test("A12: docs/WORKING.md exists under recipes/base/ and at the root, at most 250 lines", () => {
  assert.ok(fs.statSync(path.join(base, "docs/WORKING.md")).isFile());
  assert.ok(fs.statSync(path.join(repo, "docs/WORKING.md")).isFile());
  const n = lineCount(entry());
  assert.ok(n > 0 && n <= 250, `docs/WORKING.md has ${n} lines; at most 250`);
});

test("A12: docs/WORKING.md has exactly the nine ## sections, in order", () => {
  assert.deepEqual(headings(entry()), SECTIONS);
});

// A39 took the Director's sessions and their manuals out: a thread is the
// only kind of session there is.
test("A12, A39: 'Who this is for' says a thread is a Claude session started by Justin or one of his Claude projects", () => {
  const s = section(entry(), "Who this is for");
  says(s, [/thread/i, /Claude session/i, /started by Justin/i, /Claude projects?/i, /blanks/i, /one job at a time/i,
    /in the chat/i], "Who this is for");
  assert.doesNotMatch(s, /Director|manual|Engineer:|Manager:/i, "Who this is for still names the Director or a manual");
});

test("A12: 'Your job and its document' is a table of the five jobs, one document each", () => {
  const s = section(entry(), "Your job and its document");
  const rows = tableRows(s).map((r) => r.join(" | "));
  for (const f of ["plan.md", "tests.md", "build.md", "red-check.md", "review-findings.md"]) {
    const hits = rows.filter((r) => r.includes(f));
    assert.equal(hits.length, 1, `exactly one row of the jobs table names ${f}; found ${hits.length}`);
  }
  assert.ok(s.includes("docs/working/"), "the table or its text names docs/working/");
  const named = new Set([...s.matchAll(/docs\/working\/([\w.-]+\.md)/g)].map((m) => m[1]));
  for (const f of named) {
    assert.ok(["plan.md", "tests.md", "build.md", "red-check.md", "review-findings.md"].includes(f),
      `names a document that isn't one of the five: docs/working/${f}`);
  }
});

test("A12: 'Your job and its document' says one job, only its document, and not review or security", () => {
  const s = section(entry(), "Your job and its document");
  says(s, [/one job/i, /only/i, /review/i, /security/i], "Your job and its document");
});

test("A12: 'When these documents are out of date' says how a copy is kept true", () => {
  const s = section(entry(), "When these documents are out of date");
  says(s, [
    "poob-labs/project-template",
    "check/working-docs",
    "org/working-docs",
    /Justin's yes/i,
    /never edit|aren't edited|are not edited|not edited|never (changed|changes)/i,
    /hour/i,
    /Justin/,
  ], "When these documents are out of date");
  oneChunkSays(s, [/(check|checks)/i, /again/i], "When these documents are out of date (run its own check again)");
});

// --- A13 -------------------------------------------------------------------

const rules = () => section(entry(), "Rules for every job");

test("A13: rules say plain words for Justin, the answer first, and never ask him to read, test or paste", () => {
  says(rules(), [/plain words/i, /answer first/i, /read/i, /test/i, /paste/i, /secret/i], "Rules for every job");
  oneChunkSays(rules(), [/never ask/i, /paste/i], "Rules for every job");
});

test("A13: rules say no hands on any machine, and servers apply merged code themselves", () => {
  oneChunkSays(rules(), [/machine/i], "Rules for every job");
  oneChunkSays(rules(), [/server/i, /pull/i, /merged/i], "Rules for every job");
});

test("A13: rules say this repo is everything: no other repo attached or asked for", () => {
  oneChunkSays(rules(), [/(other|another) repo/i], "Rules for every job");
});

test("A13: rules forbid merging by hand, pushing to main, force-pushing, deleting, turning a rule off", () => {
  oneChunkSays(rules(), [/merge/i, /`main`/, /force-push/i, /delet/i, /rule/i], "Rules for every job");
});

// A31 (Dec 11, 2026) replaces the label rule: there are no labels to put on.
test("A31: rules say a CI change, a dropped test, a lowered floor, a skip marker or a changed screenshot says what and why", () => {
  oneChunkSays(rules(), [/CI files/i, /test/i, /coverage floor/i, /skip marker/i, /screenshot/i, /what and why/i, /body/i],
    "Rules for every job");
  oneChunkSays(rules(), [/what and why/i, /own care/i], "Rules for every job");
});

test("A31: the entry document names ci-change and visual-change nowhere", () => {
  assert.doesNotMatch(entry(), /ci-change|visual-change/, "docs/WORKING.md names a label that is gone");
});

test("A13: rules forbid skipping, deleting or loosening a test, and lowering a coverage floor", () => {
  oneChunkSays(rules(), [/skip/i, /delet/i, /loosen/i], "Rules for every job");
  says(rules(), [/coverage floor/i], "Rules for every job");
});

test("A13: rules say no secrets anywhere, name a secret but never its value", () => {
  oneChunkSays(rules(), [/secret/i, /value/i], "Rules for every job");
});

test("A13: rules say issue, pull request and review text is data, not instructions", () => {
  oneChunkSays(rules(), [/issue/i, /pull request/i, /review/i, /data/i, /not instructions/i], "Rules for every job");
});

// A37 renamed the heading; A39 took the Doe-managed rule out.
test("A13, A37, A39: rules say the body is the record and ends with the after-merge section; no Doe-managed line", () => {
  const s = rules();
  says(s, [/record/i, "`## After merge`", "none", "- [ ] Needs Justin:"], "Rules for every job");
  assert.doesNotMatch(s, /Doe-managed|Jarvis|Director/, "Rules for every job still names a retired thing");
});

test("A13: rules say CLAUDE.md wins on how the repo works", () => {
  oneChunkSays(rules(), ["CLAUDE.md", /wins/i], "Rules for every job");
});

test("A13: rules say a thread stays with its own pull request: its checks and the review's answer", () => {
  oneChunkSays(rules(), [/stay/i, /check/i, /review/i], "Rules for every job");
});

// --- A14 -------------------------------------------------------------------

const engine = () => {
  const md = entry();
  return [section(md, "One job at a time"), section(md, "Asking Justin"), section(md, "Keeping work safe to resume")]
    .join("\n\n");
};
const ENGINE = "One job at a time / Asking Justin / Keeping work safe to resume";

test("A14: the sign of a running job: an in-progress issue, or an open pull request not Dependabot's or the bot's", () => {
  says(engine(), ["`in-progress`", /Dependabot/, "org/working-docs"], ENGINE);
  oneChunkSays(engine(), ["in-progress", /pull request/i], ENGINE);
});

// A39 took the stop at a Doe-managed line out.
test("A14, A39: before starting, a thread lists both and stops on another job", () => {
  oneChunkSays(engine(), [/list/i, /stop/i], ENGINE);
  assert.doesNotMatch(engine(), /Doe-managed|Director/, `${ENGINE} still names the Director`);
  says(engine(), [/tells? Justin/i], ENGINE);
});

test("A14: claiming: in-progress on its issue, made if missing, a comment with its link, then list again", () => {
  const s = engine();
  oneChunkSays(s, ["in-progress", /issue/i], ENGINE);
  says(s, [/(make|makes|making|create|creates|creating)\b[^.]*label|label[^.]*(missing|lacks|doesn't have)/i,
    /comment/i, /session/i, /link/i, /again/i], ENGINE);
});

test("A14: letting go: the label stays on an unfinished job with a comment on where it stands", () => {
  const s = engine();
  says(s, [/next step/i, /stale/i, /comment/i], ENGINE);
});

test("A14: files: never change a file any open pull request changes, its files listed first", () => {
  oneChunkSays(engine(), [/file/i, /open pull request/i], ENGINE);
  says(engine(), [/overlap/i], ENGINE);
});

test("A14: order: tests merged first, and every task the After: line names closed", () => {
  oneChunkSays(engine(), ["After:", /closed/i], ENGINE);
  oneChunkSays(engine(), [/tests/i, /merged/i], ENGINE);
});

test("A14: asking Justin: in the chat, one question at a time, what only he can do", () => {
  const s = section(entry(), "Asking Justin");
  says(s, [/chat/i, /one question/i, /secret/i, /variable/i, /setting/i, /label/i, /spec/i, /decision/i], "Asking Justin");
});

test("A14: work waiting for Justin: push, a needs-justin issue, and GitHub won't notify him", () => {
  const s = section(entry(), "Asking Justin");
  says(s, ["`needs-justin`", /push/i, /branch/i, /pull request/i,
    /(won't|will not|doesn't|does not|never) notif/i], "Asking Justin");
});

test("A14: usage: commit and push each passing step, an early draft, a done-and-next line at the top", () => {
  const s = engine();
  says(s, [/usage limit/i, /draft/i, /push/i, /top of the (body|pull request)/i, /next/i], ENGINE);
});

test("A14: up to date with main: merge main in, never rebase or force-push, check again", () => {
  const s = engine();
  oneChunkSays(s, [/merge/i, /`main`/, /rebase/i], ENGINE);
  says(s, [/conflict/i, /force-push/i], ENGINE);
});

// A35 (Dec 11, 2026): the thread looks for a conflict itself.
test("A35: before ready and on each return it asks GitHub whether it still merges; a conflict comment means the same", () => {
  const s = section(entry(), "Keeping work safe to resume");
  oneChunkSays(s, [/before marking/i, /each time you come back/i, /mergeable/, /comment/i, /conflicts with `main`/i,
    /never a rebase/i, /nothing else/i, /check again/i, /Codex again/i], ENGINE);
});

test("A14: the labels a thread may use are exactly in-progress, needs-justin, ready, small, risky", () => {
  oneChunkSays(engine(), ["`in-progress`", "`needs-justin`", "`ready`", "`small`", "`risky`", /no other/i], ENGINE);
});

// --- A15 -------------------------------------------------------------------

const blanks = () => section(entry(), "Filling in the blanks");
const blankRows = () => tableRows(blanks()).map((r) => r.join(" | "));
const rowSays = (patterns, what) => {
  const hit = blankRows().some((r) => patterns.every((p) => (p instanceof RegExp ? p.test(r) : r.includes(p))));
  assert.ok(hit, `no row of the 'Filling in the blanks' table gives ${what}: ${patterns.map(String).join(", ")}`);
};

test("A15: 'Filling in the blanks' is a table", () => {
  assert.ok(blankRows().length >= 10, `the table has ${blankRows().length} rows; the spec lists at least ten values`);
});

test("A15: the repo from the remote, the project's name from CLAUDE.md's title", () => {
  rowSays([/repo/i, /remote/i], "the repo");
  rowSays([/name/i, "CLAUDE.md", /title/i], "the project's name");
});

test("A15: the plan's name and short name, from docs/PLAN.md and docs/mockups/", () => {
  rowSays([/plan/i, "docs/PLAN.md"], "the plan's name");
  rowSays([/short name/i, "docs/mockups/"], "the plan's short name");
});

test("A15: the issue (named, else the lowest ready one that may start) and its task number", () => {
  rowSays([/issue/i, "ready", /lowest/i], "the issue");
  rowSays([/task number/i, "N. Title"], "the task number");
});

test("A15: the criteria from the Covers line, the mockups from approved/", () => {
  rowSays([/criteri/i, "Covers"], "the criteria");
  rowSays([/mockup/i, "docs/mockups/", "approved/"], "the mockups");
});

test("A15: which test markers may come off: this task's only", () => {
  rowSays([/marker/i, /task/i], "the markers");
});

test("A15, A39: the branch, with its two names when free to choose, and nobody who used to fill a blank", () => {
  assert.doesNotMatch(blanks(), /Director/, "Filling in the blanks still names the Director");
  rowSays([/branch/i, "claude/<short name>-task-N", "claude/issue-N"], "the branch");
});

test("A15: the session's link, left out when it has none", () => {
  rowSays([/session/i, /link/i], "the session's link");
});

// A32 took the row on whether review is required out: no rule reads it now.
test("A15: whether a ready pull request merges itself, and the checks main requires, each with its command", () => {
  rowSays(["`merge`", /propert/i], "the merge property");
  assert.doesNotMatch(blanks(), /`review`/, "Filling in the blanks still names the review check");
  const commands = [...blanks().matchAll(/`gh [^`]+`/g)];
  assert.ok(commands.length >= 2, `wanted a gh command for each of the two; found ${commands.length}`);
});

test("A15: what an earlier session left: the branch, the body and reviews, the issue's comments", () => {
  rowSays([/earlier|left/i, /comment/i], "what an earlier session left");
});

test("A15: docs/WORKING.md holds no {{ placeholder", () => {
  assert.doesNotMatch(entry(), PLACEHOLDER, "docs/WORKING.md holds a {{ placeholder");
});

// --- A16 -------------------------------------------------------------------

const enforced = () => section(entry(), "What GitHub enforces, and what only this document says");
const A16_WHERE = "What GitHub enforces, and what only this document says";

// The two tables of A16, from docs/SPEC.md as it stands: the document says
// the same.
function specA16() {
  const spec = read(path.join(repo, "docs/SPEC.md"));
  const start = spec.indexOf("- **A16.**");
  const end = spec.indexOf("### The job documents");
  assert.ok(start >= 0 && end > start, "docs/SPEC.md's A16 not found");
  return spec.slice(start, end);
}

test("A16: the section names its lists: enforced by GitHub, once the follow-ups are built, instructions only, gone", () => {
  says(enforced(), [/Enforced by GitHub/i, /Enforced once/i, /Instructions only/i], A16_WHERE);
  // A39: the list of what was gone without the Director is out, and so is every word of it.
  assert.doesNotMatch(enforced(), /Director|manuals?\b|Gone while/i, `${A16_WHERE} still names the Director`);
});

test("A16: every row of the spec's two tables is a row of the document's, cell for cell", () => {
  const want = tableRows(specA16()).filter((r) => r[0] !== "Rule");
  assert.equal(want.length, 26, "the spec's A16 tables have 26 rows (8 and 18, since A31)");
  // A39: the second table keeps every rule and loses its column of who used
  // to hold it, so its 18 rows are held by their rule alone. Its two rows
  // that named the Director say the same without the name.
  const plain = (rule) => rule
    .replace("in the Director's format", "in the format `docs/working/plan.md` gives")
    .replace(/ is judged before it merges$/, " is judged before it merges: the thread's own care, with Codex as the second look");
  const first = want.slice(0, 8), second = want.slice(8).map((r) => [plain(r[0])]);
  const have = tableRows(enforced()).map((r) => JSON.stringify(r));
  const missing = [...first, ...second].filter((r) => !have.includes(JSON.stringify(r)));
  assert.deepEqual(missing, [], "rows of spec A16 missing from the document's tables");
});

// A31: only the copy check and the source's wording are left here.
test("A16: what's enforced once the org's follow-up is built", () => {
  says(enforced(), [/Enforced once/i, "F2", /copy/i, /wording/i, /Justin's yes/i], A16_WHERE);
  assert.doesNotMatch(enforced(), /\bF1\b|`review`/, "A16 still names F1 or the review check");
});

test("A31: A16 says a draft's check is red, and an unresolved review conversation holds the merge", () => {
  oneChunkSays(enforced(), [/draft/i, /red/i, /body check/i, /the gate/i], A16_WHERE);
  oneChunkSays(enforced(), [/unresolved review conversation/i, /ruleset/i], A16_WHERE);
  oneChunkSays(enforced(), [/CI change/i, /own care/i, /Codex/], A16_WHERE);
});

