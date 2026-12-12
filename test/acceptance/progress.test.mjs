// Acceptance tests for spec A36 (task 26): one file per progress entry.
//
// LOCKED. A build never edits, loosens or deletes a test here.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { base, doc, read, repo } from "./helpers.mjs";

const ENTRY = /^\d{4}-\d{2}-\d{2}-.+\.md$/;

test("A36: the base ships docs/progress/ with its README alone, saying the file's name and shape", () => {
  const dir = path.join(base, "docs/progress");
  assert.deepEqual(fs.readdirSync(dir), ["README.md"]);
  const readme = read(path.join(dir, "README.md"));
  assert.match(readme, /one file per pull request/i);
  assert.ok(readme.includes("<date>-<issue number>-<a few words>.md"), "the README doesn't give the file's name");
});

test("A36: the base's docs/PROGRESS.md is one line pointing at the folder", () => {
  const lines = read(path.join(base, "docs/PROGRESS.md")).split("\n").filter((l) => l.trim() !== "");
  assert.equal(lines.length, 2, "a heading and one line");
  assert.ok(lines[1].includes("`docs/progress/`"));
});

test("A36: the base brief, the base README's folder and the pull request template say docs/progress/", () => {
  for (const rel of ["CLAUDE.md", ".github/pull_request_template.md"]) {
    const text = read(path.join(base, rel));
    assert.ok(text.includes("`docs/progress/`"), `${rel} doesn't name docs/progress/`);
    assert.ok(!text.includes("docs/PROGRESS.md"), `${rel} still names docs/PROGRESS.md`);
  }
});

test("A36: the working documents say docs/progress/, or docs/PROGRESS.md where the repo still keeps one", () => {
  for (const rel of ["docs/WORKING.md", "docs/working/build.md", "docs/working/plan.md"]) {
    const text = doc(rel);
    assert.ok(text.includes("`docs/progress/`"), `${rel} doesn't name docs/progress/`);
    for (const line of text.split("\n")) {
      if (line.includes("docs/PROGRESS.md")) {
        assert.match(line, /\(or `docs\/PROGRESS\.md`/, `${rel}: docs/PROGRESS.md named other than as the older way: ${line}`);
      }
    }
  }
  assert.match(doc("docs/working/build.md"), /where the repo still keeps one/);
});

test("A36: this template's own progress is dated files, its old entries kept in one of them", () => {
  const files = fs.readdirSync(path.join(repo, "docs/progress")).filter((f) => f !== "README.md");
  assert.ok(files.length >= 2, "the old entries' file and at least one new one");
  for (const f of files) assert.match(f, ENTRY, `docs/progress/${f} isn't named <date>-...md`);
  const old = files.map((f) => read(path.join(repo, "docs/progress", f))).find((t) => t.includes("#1 skeleton files"));
  assert.ok(old, "the old entries aren't kept");
  assert.ok(old.includes("### 2026-12-11: #206"), "the old entries' file doesn't run up to the last one");
});
