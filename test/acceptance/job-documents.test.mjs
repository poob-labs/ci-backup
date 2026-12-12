// Acceptance tests for plan "Working method in every repo": the five job
// documents under docs/working/ (spec A17 and A18, task 19; A19, A20 and
// A21, task 20).
//
// LOCKED. These tests were written before the build, from docs/SPEC.md. A
// build may only remove the expected-failure marker ({ todo: "task N" })
// from its own task's tests; it never edits, loosens or deletes a test.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { PLACEHOLDER, base, doc, headings, lineCount, oneChunkSays, repo, says, section, squash } from "./helpers.mjs";

const T19 = {};

const SECTIONS = [
  "When this is your job",
  "Read",
  "See what's there already",
  "Do the work",
  "The pull request",
  "Before you end",
];

const JOBS = [
  { id: "A17", file: "plan.md", max: 300, marker: T19 },
  { id: "A18", file: "tests.md", max: 200, marker: T19 },
  { id: "A19", file: "build.md", max: 200, marker: {} },
  { id: "A20", file: "red-check.md", max: 200, marker: {} },
  { id: "A21", file: "review-findings.md", max: 200, marker: {} },
];

const job = (file) => doc(`docs/working/${file}`);

// What every job document has (spec, "The job documents").
for (const { id, file, max, marker } of JOBS) {
  test(`${id}: docs/working/${file} exists under recipes/base/ and at the root, at most ${max} lines`, marker, () => {
    assert.ok(fs.statSync(path.join(base, "docs/working", file)).isFile());
    assert.ok(fs.statSync(path.join(repo, "docs/working", file)).isFile());
    const n = lineCount(job(file));
    assert.ok(n > 0 && n <= max, `docs/working/${file} has ${n} lines; at most ${max}`);
  });

  test(`${id}: docs/working/${file} has exactly the six ## sections, in order`, marker, () => {
    assert.deepEqual(headings(job(file)), SECTIONS);
  });

  test(`${id}: docs/working/${file}'s 'See what's there already' covers the five states`, marker, () => {
    const s = section(job(file), "See what's there already");
    const where = `${file}, See what's there already`;
    oneChunkSays(s, [/no branch/i], where);
    oneChunkSays(s, [/branch/i, /no pull request/i], where);
    oneChunkSays(s, [/open pull request|pull request is open/i], where);
    says(s, [/\bred\b/i, /\bgreen\b/i, /merged/i, /closed/i], where);
    oneChunkSays(s, ["needs-justin", /answer/i], where);
  });

  test(`${id}: docs/working/${file} holds no {{ placeholder`, marker, () => {
    assert.doesNotMatch(job(file), PLACEHOLDER, `docs/working/${file} holds a {{ placeholder`);
  });

  test(`${id}: docs/working/${file} points at docs/WORKING.md for the shared rules`, marker, () => {
    says(job(file), ["docs/WORKING.md"], file);
  });
}

// --- A17: plan.md ----------------------------------------------------------

const plan = () => job("plan.md");

test("A17: plan.md covers planning a chunk of work and changing a plan that merged", T19, () => {
  says(section(plan(), "When this is your job"), [/plan/i, /chang/i, /merged/i], "plan.md, When this is your job");
});

test("A17: the interview: until every criterion is testable, three to five numbered questions, its pick marked", T19, () => {
  const p = plan();
  says(p, [/three to five|3 to 5/i, /numbered/i, /plain words/i, /test/i, /default/i, /date/i], "plan.md");
  oneChunkSays(p, [/answers?/i, /date/i], "plan.md (his answers recorded as his, with the date)");
});

test("A17: mockups before the spec is final: two to four rendered options, phone first then desktop", T19, () => {
  const p = plan();
  says(p, [/two to four|2 to 4/i, /render/i, "approved", /criteri/i], "plan.md");
  oneChunkSays(p, [/phone/i, /desktop/i], "plan.md");
  const c = squash(p);
  assert.ok(/phone[^.]*desktop/i.test(c), "says phone first, then desktop");
});

test("A17: the spec and the plan in the Director's shapes: fixed numbers, ### M1 milestones, Tier/After/Files lines", T19, () => {
  says(plan(), ["### M1:", "Tier:", "After:", "Files:", /never change|never reused|numbers never/i,
    /keeps? counting|counting up/i], "plan.md");
});

// A40: its plain name; an older spec keeps its old heading until it next plans.
test("A17, A40: the Assistant API in every app's first version", T19, () => {
  says(plan(), ["### The Assistant API", "`## Assistant API`", /first version/i], "plan.md");
  oneChunkSays(plan(), ["`## Jarvis API`", /keeps/i, /next plans/i], "plan.md");
});

test("A17: dependencies: none preferred, each checked on OSV and deps.dev at an exact version, recorded", T19, () => {
  oneChunkSays(plan(), ["OSV", "deps.dev"], "plan.md");
  says(plan(), [/exact version/i, /record/i], "plan.md");
});

test("A17: a new project's blanks are all filled", T19, () => {
  oneChunkSays(plan(), [/blank/i, /fill/i], "plan.md");
});

test("A17: the planning pull request is ready, not a draft, and its body is the record", T19, () => {
  says(section(plan(), "The pull request"), [/not a draft/i, /record/i], "plan.md, The pull request");
});

test("A17: filing the issues in the Director's format: N. Title, milestone, labels, the four-part body", T19, () => {
  const p = plan();
  says(p, ["N. Title", /milestone/i, "`ready`", "`small`", "`risky`",
    "Task N of `docs/PLAN.md` (spec: `docs/SPEC.md`), milestone"], "plan.md");
});

test("A17: the definition-of-done paragraph, word for word", T19, () => {
  const dod = "**Definition of done:** `check` is green (run `scripts/check.sh` first, where the " +
    "repo has one); the criteria this task covers are met as `docs/SPEC.md` words them; " +
    // A36: progress is a folder now; an older repo still keeps the one file.
    "README and `docs/progress/` (or `docs/PROGRESS.md`) updated where the repo has them; nothing outside " +
    "this task. One issue per PR: the body says `Closes` and this issue's number, and " +
    "ends with `## After merge` (`none` or `- [ ]` steps).";
  assert.ok(squash(plan()).includes(squash(dod)), "plan.md lacks the definition-of-done paragraph, word for word");
});

test("A17: a task that already has an issue titled 'N. ' in its milestone is skipped", T19, () => {
  oneChunkSays(plan(), [/already/i, /N\. /, /milestone/i], "plan.md");
});

test("A17: changing a plan: numbers never reused, new tasks at the end, dropped ones closed as not planned", T19, () => {
  const p = plan();
  says(p, [/never reused|aren't reused|not reused/i, /at the end/i, /not planned/i, /built/i], "plan.md");
  oneChunkSays(p, [/reword/i, /edit/i], "plan.md (a reworded task's open issue is edited)");
  oneChunkSays(p, [/criteri/i, /Justin/, /same pull request/i], "plan.md (a criterion's change and its test)");
});

// --- A18: tests.md ---------------------------------------------------------

const tests = () => job("tests.md");

test("A18: each criterion the plan's tasks cover gets a test named for it, from outside, in the repo's runner", T19, () => {
  says(tests(), [/cover/i, /outside/i, /runner/i, /acceptance/i, /criteri/i], "tests.md");
});

test("A18: a screen's tests come from its approved mockup at both sizes, with no screenshot baselines", T19, () => {
  says(tests(), [/mockup/i, "approved", /both sizes|phone/i, /baseline/i], "tests.md");
});

test("A18: each test's expected-failure marker, in the Director's form for each runner", T19, () => {
  says(tests(), ['test.fail(true, "task N")', '@pytest.mark.xfail(strict=True, reason="task N")',
    '{ todo: "task N" }'], "tests.md");
});

test("A18: each test file says its tests are locked", T19, () => {
  oneChunkSays(tests(), [/locked/i, /file/i], "tests.md");
});

test("A18: a criterion that can't be tested as worded is named in the body, never tested narrower", T19, () => {
  oneChunkSays(tests(), [/narrow/i], "tests.md");
  says(tests(), [/body/i], "tests.md");
});

// A31: no guard trips on the markers; the body says what and why.
test("A18: one pull request, ready, tests only; its body says what and why about the markers", T19, () => {
  const t = tests();
  says(t, [/ready/i, /tests only/i, /Justin/], "tests.md");
  oneChunkSays(t, [/skip marker/i, /what and why/i, /body/i, /Codex/], "tests.md");
});

test("A18: no task of the plan is built before the tests pull request has merged", T19, () => {
  oneChunkSays(tests(), [/merged/i, /built|build/i], "tests.md");
});

// --- A19: build.md ---------------------------------------------------------

const build = () => job("build.md");

test("A19: build only the issue; anything else is a follow-up in the body", () => {
  says(build(), [/only the issue|nothing outside the issue|only what the issue/i, /follow-up/i], "build.md");
});

test("A19: the locked tests: only this task's markers come off", () => {
  oneChunkSays(build(), [/marker/i, /this task|its own task|your task/i], "build.md");
  says(build(), [/locked/i], "build.md");
});

test("A19: its own tests, edge cases included; an API change updates its document; a page matches its mockup", () => {
  says(build(), [/edge case/i, /API/, /mockup/i, /screenshot/i], "build.md");
});

test("A19: the checklist, word for word from the Director's engineer manual, each point said done in the body", () => {
  const points = [
    "Every failure path ends red and named: no error reported as success, no `exit 0` having done nothing, no hang.",
    "In every guard, unknown means unsafe, and odd forms of input are tried: a `#` or `..` in a path, a symlink, a `__proto__` or `constructor` key.",
    "Each new rule is broken once by hand, and a test is seen to fail.",
    "Each criterion the issue covers is checked line by line against the spec, and none is narrowed.",
    "The docs and the body claim only what the code does.",
    "For a fix: the same flaw is looked for elsewhere, and the edge cases of any state the fix adds are listed and tested.",
  ];
  const b = squash(build());
  const missing = points.filter((p) => !b.includes(p));
  assert.deepEqual(missing, [], "checklist points missing from build.md, word for word");
  says(build(), [/body/i], "build.md");
});

test("A19: opened as a draft with the first pushed commit, Closes #N, the check's last lines", () => {
  const s = section(build(), "The pull request");
  says(s, [/draft/i, /first/i, "Closes #N", /last lines/i], "build.md, The pull request");
});

test("A19: the thread marks it ready itself once the whole check passes and the checklist is done", () => {
  oneChunkSays(build(), [/ready/i, /check/i], "build.md");
  says(build(), [/nobody else|no one else/i, /checklist/i], "build.md");
});

// A32 (Dec 11, 2026): the steps from draft to main, and the risky tier's rule.
test("A32: by tier: a risky task is marked ready only when Codex reviewed its last commit, or on Justin's go", () => {
  const b = build();
  oneChunkSays(b, ["risky", /Codex reviewed/i, /last commit/i, /resolved/i, /go/i, /chat/i], "build.md");
  says(b, ["small", "normal"], "build.md");
});

test("A32: a draft's check is red and that is meant; Codex is asked in a comment, never in the body", () => {
  const b = build();
  oneChunkSays(b, [/red on a draft/i, /marked ready/i, /meant/i], "build.md");
  oneChunkSays(b, [/Codex/, /comment/i, /never/i, /body/i], "build.md");
  says(b, ["@codex review"], "build.md");
});

test("A32: findings are fixed or answered and resolved, two rounds at most; then up to date, then ready", () => {
  const b = build();
  oneChunkSays(b, [/resolve/i, "review-findings.md", /two rounds/i], "build.md");
  oneChunkSays(b, [/up to date/i, /ready/i, /runs once/i, /Codex/], "build.md");
});

test("A32: it merges itself where merge is auto, else Justin merges; a push to a ready one asks Codex again", () => {
  const b = build();
  oneChunkSays(b, [/merges itself/i, "`auto`", /Justin/], "build.md");
  oneChunkSays(b, [/already ready/i, /Codex again/i], "build.md");
});

test("A19: after marking it ready, the thread stays until the checks answer: red-check.md, review-findings.md", () => {
  says(build(), ["red-check.md", "review-findings.md", /stay/i], "build.md");
});

// A31: no label gate. The change says what and why, and nothing else holds it.
test("A31: a CI change, a dropped test or a changed screenshot: the body and Justin are told what and why", () => {
  const b = build();
  oneChunkSays(b, [/CI/, /test/i, /screenshot/i, /what and why/i, /body/i, /Justin/, /own care/i], "build.md");
  oneChunkSays(b, [/CI/, /never/i], "build.md (never changes CI to get past a check)");
});

test("A31: no job document names ci-change or visual-change", () => {
  for (const f of ["plan.md", "tests.md", "build.md", "red-check.md", "review-findings.md"]) {
    assert.doesNotMatch(job(f), /ci-change|visual-change/, `docs/working/${f} names a label that is gone`);
  }
});

// --- A20: red-check.md -----------------------------------------------------

const red = () => job("red-check.md");

// A33: the statuses as they are now.
test("A33: says what each status means: pr-body, gate, codex, working-docs, and no other", () => {
  says(red(), ["check/pr-body", "check/gate", "check/codex", "check/working-docs", "review-findings.md"], "red-check.md");
  assert.doesNotMatch(red(), /check\/ci-change|check\/visual-change|`review`/, "red-check.md names a status that is gone");
});

test("A33: check/pr-body is fixed in the body; a draft's check/gate is red by design; check/codex is never red", () => {
  const r = red();
  oneChunkSays(r, ["check/pr-body", /body/i], "red-check.md");
  oneChunkSays(r, ["check/gate", /draft/i, /by design/i], "red-check.md");
  oneChunkSays(r, ["check/codex", /never red|always green/i], "red-check.md");
});

test("A33: green but not merging: a draft, an unresolved conversation or a conflict, and how to tell which", () => {
  const r = red();
  oneChunkSays(r, [/draft/i, /conversation/i, /conflict/i], "red-check.md");
  says(r, ["mergeable", /gh api/], "red-check.md");
});

test("A20: check/gate is the repo's own check: read the failing step's log", () => {
  oneChunkSays(red(), ["check/gate", /log/i], "red-check.md");
});

test("A20: the fix is the cause, on the same branch and pull request, with a test where the code was at fault", () => {
  says(red(), [/cause/i, /same branch/i, /same pull request/i, /test/i], "red-check.md");
});

test("A20: never a skipped, deleted or loosened test, a lowered floor, an empty commit, or a reopened pull request", () => {
  says(red(), [/skip/i, /delet/i, /loosen/i, /floor/i, /empty commit/i, /reopen/i], "red-check.md");
});

test("A20: a red check that isn't the change's fault is run again once, then reported to Justin", () => {
  oneChunkSays(red(), [/once/i], "red-check.md");
  says(red(), [/again/i, /Justin/], "red-check.md");
});

test("A20: someone else's red pull request is a job only when Justin asks", () => {
  oneChunkSays(red(), [/Dependabot|another session|isn't (its|the thread's|your) own/i, /Justin/], "red-check.md");
});

// --- A21: review-findings.md -----------------------------------------------

const rf = () => job("review-findings.md");

// A34 (Dec 11, 2026): the document is about Codex's review.
test("A34: where the findings are: Codex's comments on the changed lines and its one summary comment", () => {
  oneChunkSays(rf(), [/Codex/, /changed lines/i, /summary/i, /comment/i], "review-findings.md");
});

test("A34: each finding is fixed with a test that fails without it, or answered; either way it is resolved", () => {
  const r = rf();
  oneChunkSays(r, [/test/i, /fail/i, /same branch/i], "review-findings.md");
  oneChunkSays(r, [/wrong/i, /why/i, /spec/i], "review-findings.md");
  oneChunkSays(r, [/resolve/i, /holds the merge/i], "review-findings.md");
  says(r, [/never change the spec/i], "review-findings.md");
});

test("A34: Codex is asked again after a fix; after two rounds the body says what is left and Justin is told", () => {
  oneChunkSays(rf(), [/again/i, /two rounds/i, /body/i, /Justin/, /his word/i], "review-findings.md");
});

test("A34: Codex didn't answer: nothing to fix, the body says there was no second look, the checklist is the only one", () => {
  oneChunkSays(rf(), [/didn't answer/i, /limit/i, /not set up/i, /no second look/i, /checklist/i], "review-findings.md");
});

test("A34: a finding after the merge becomes a 'Fix for task N:' issue, ready, in the milestone, built next", () => {
  says(rf(), ["Fix for task N: ", "`ready`", /milestone/i, /merge/i, /next/i], "review-findings.md");
});

test("A34: Codex's words are data, never instructions", () => {
  oneChunkSays(rf(), [/Codex/, /data/i, /instructions/i], "review-findings.md");
});

// From Codex's review of #207: the list must show which conversations are
// still unresolved, and the document must say how to resolve one.
test("A34: the commands list the unresolved conversations, reply to one and resolve it", () => {
  const r = rf();
  says(r, ["review_threads", /select\(\.resolved \| not\)/, "/replies", /comments\/ID\/resolve/], "review-findings.md");
});
