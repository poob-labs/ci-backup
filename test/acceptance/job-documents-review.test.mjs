// Tests from the review of pull request #168 (task 20): two gaps the
// review found in build.md and review-findings.md. Not one of the plan's
// locked acceptance tests: these hold the review's fixes in place.
import { test } from "node:test";
import { doc, oneChunkSays, section } from "./helpers.mjs";

const build = () => doc("docs/working/build.md");
const rf = () => doc("docs/working/review-findings.md");

// A21 says a fix issue is "built next". Filed after the plan's issues, it
// has a higher number, so the lowest-numbered pick alone would pass it by.
test("review of #168: build.md takes an open fix issue before any other task", () => {
  oneChunkSays(
    section(build(), "When this is your job"),
    ["Fix for task N: ", /comes first|before any other/i],
    "build.md, When this is your job",
  );
});

// The second gap was about the org's `review` check, on or required. That
// check is gone (spec A34, Dec 11, 2026): what holds in its place is that
// the document says what to do when Codex gave no answer at all.
test("review of #168, after A34: review-findings.md says what happens when Codex didn't answer", () => {
  oneChunkSays(
    rf(),
    [/didn't answer/i, /limit/i, /not set up/i, /no second look/i, /checklist/i],
    "review-findings.md",
  );
});
