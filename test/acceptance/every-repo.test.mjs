// Acceptance tests for plan "Working method in every repo": the pointer,
// every new project's copy, and the template's own brief and check (spec
// A23, A24 and A26, task 22). They scaffold copies of this repo, and run the
// fast part of the root scripts/check.sh in copies, in temp folders.
//
// LOCKED. These tests were written before the build, from docs/SPEC.md. A
// build may only remove the expected-failure marker ({ todo: "task N" })
// from its own task's tests; it never edits, loosens or deletes a test.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, test } from "node:test";
import {
  DOCS, JOB_DOCS, POINTER, base, chunks, copyRepo, headings, lineCount, opening, read, repo, RECIPES, run,
  scaffold, tempDir, write,
} from "./helpers.mjs";


const tmp = tempDir("every-repo");
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

// A new project's brief: the title, its opening paragraph, then these
// sections (spec A2, as the root check's base brief step holds them).
const BRIEF_SECTIONS = [
  "Commands", "Done means", "Where we are", "Conventions", "Gotchas", "Deploy", "Pull requests", "Don't touch",
];

function pointerOnce(text, where) {
  const own = text.split("\n").filter((l) => l === POINTER).length;
  const any = text.split(POINTER).length - 1;
  assert.equal(own, 1, `${where} has the pointer on a line of its own ${own} times; wanted once`);
  assert.equal(any, 1, `${where} has the pointer's text ${any} times; wanted once`);
}

function briefShape(text, where) {
  const n = lineCount(text);
  assert.ok(n < 100, `${where} has ${n} lines; it must stay under 100`);
  assert.ok(text.startsWith("# "), `${where} starts with its title`);
  assert.deepEqual(headings(text, 2), BRIEF_SECTIONS, `${where}'s sections`);
  assert.ok(opening(text).split("\n").includes(POINTER), `${where} has the pointer in its opening paragraph`);
}

let projects;
function scaffolded() {
  projects ??= RECIPES.map((r) => ({ ...r, dir: scaffold(path.join(tmp, "scaffold"), r) }));
  return projects;
}

// --- A23 -------------------------------------------------------------------

test("A23: recipes/base/CLAUDE.md has the pointer once, on a line of its own, in its opening paragraph", () => {
  const brief = read(path.join(base, "CLAUDE.md"));
  pointerOnce(brief, "recipes/base/CLAUDE.md");
  assert.ok(opening(brief).split("\n").includes(POINTER), "the pointer isn't in the base brief's opening paragraph");
});

test("A23: the template's own CLAUDE.md has the pointer once, on a line of its own, in its opening paragraph", () => {
  const brief = read(path.join(repo, "CLAUDE.md"));
  pointerOnce(brief, "CLAUDE.md");
  assert.ok(opening(brief).split("\n").includes(POINTER), "the pointer isn't in CLAUDE.md's opening paragraph");
});

test("A23: every recipe's brief has the pointer and stays under 100 lines with its sections, a python service's included", () => {
  for (const p of scaffolded()) {
    const brief = read(path.join(p.dir, "CLAUDE.md"));
    pointerOnce(brief, `${p.label}'s CLAUDE.md`);
    briefShape(brief, `${p.label}'s CLAUDE.md`);
  }
});

test("A23: the brief no longer calls a red check the CI fixer's job, and points at docs/WORKING.md for it", () => {
  const brief = read(path.join(base, "CLAUDE.md"));
  assert.doesNotMatch(brief, /CI fixer/i, "the base brief still names the CI fixer");
  const red = chunks(brief).filter((c) => /\bred\b/i.test(c));
  assert.ok(red.length > 0, "the base brief says nothing about a red check");
  for (const c of red) assert.ok(c.includes("docs/WORKING.md"), `a line on a red check doesn't point at docs/WORKING.md: ${c}`);
});

test("A23: the brief no longer says a session ends without looking at its checks, and points at docs/WORKING.md", () => {
  const brief = read(path.join(base, "CLAUDE.md"));
  assert.doesNotMatch(brief, /don't watch CI/i, "the base brief still says not to watch CI");
  // A line telling a session when to end (not "a Stop hook runs it when a
  // session ends").
  const ending = chunks(brief).filter((c) =>
    /\b(end|ending|ends)\s+(the|a|your|its)\s+session\b|\bbefore (you|it|the session) ends?\b/i.test(c));
  assert.ok(ending.length > 0, "the base brief says nothing about ending a session");
  for (const c of ending) {
    assert.ok(c.includes("docs/WORKING.md"), `a line on ending a session doesn't point at docs/WORKING.md: ${c}`);
  }
});

// --- A24 -------------------------------------------------------------------

test("A24: every new project has the six documents, byte-identical to the source, and nothing else in docs/working/", () => {
  for (const p of scaffolded()) {
    for (const rel of DOCS) {
      const f = path.join(p.dir, rel);
      assert.ok(fs.existsSync(f) && fs.lstatSync(f).isFile(), `${p.label}: ${rel} isn't a plain file`);
      assert.ok(fs.readFileSync(f).equals(fs.readFileSync(path.join(base, rel))),
        `${p.label}: ${rel} isn't byte-identical to recipes/base/${rel}`);
    }
    assert.deepEqual(fs.readdirSync(path.join(p.dir, "docs/working")).sort(), [...JOB_DOCS].sort(),
      `${p.label}: docs/working/ holds the five and nothing else`);
  }
});

test("A24: the copy check passes on every new project", () => {
  const compare = path.join(repo, "actions/working-docs/compare.sh");
  for (const p of scaffolded()) {
    const res = run(compare, [p.dir]);
    assert.equal(res.status, 0, `${p.label}: compare.sh says:\n${res.out}`);
  }
});

test("A24: the template's README says what the documents are, how a copy reaches a repo, what's enforced", () => {
  const readme = read(path.join(repo, "README.md"));
  for (const want of ["docs/WORKING.md", "docs/working/", "actions/working-docs/"]) {
    assert.ok(readme.includes(want), `README.md doesn't name ${want}`);
  }
  assert.match(readme, /enforced/i, "README.md doesn't say what is and isn't enforced");
  assert.match(readme, /org\/working-docs|org's bot|the bot/i, "README.md doesn't say how a copy reaches a repo");
});

// --- A26 -------------------------------------------------------------------

// Since A31 the wording changes on Justin's yes in the chat: no label, no tap.
test("A26: the root CLAUDE.md says where the documents live, the one source, Justin's yes, other repos' CI", () => {
  const brief = read(path.join(repo, "CLAUDE.md"));
  for (const want of ["docs/WORKING.md", "docs/working/", "recipes/base/", "actions/working-docs/"]) {
    assert.ok(brief.includes(want), `CLAUDE.md doesn't name ${want}`);
  }
  assert.match(brief, /only on Justin's yes/i, "CLAUDE.md doesn't say the text changes only on Justin's yes");
  assert.match(brief, /every repo|other repos/i, "CLAUDE.md doesn't say the text is the source for every repo");
});

test("A26: docs/working-method-source/ is gone", () => {
  assert.ok(!fs.existsSync(path.join(repo, "docs/working-method-source")));
});

// The fast part of the root check, run in a copy of this repo after CHANGE.
function rootCheck(label, change) {
  const dir = copyRepo(path.join(tmp, "check", label));
  change(dir);
  return run("scripts/check.sh", ["--fast"], { cwd: dir, env: { ...process.env, CI: "" }, timeout: 300000 });
}

test("A26: the root check passes as it is, and fails when the base brief lacks the pointer", () => {
  const ok = rootCheck("as-is", () => {});
  assert.equal(ok.status, 0, `the root check fails in an unchanged copy:\n${ok.out.slice(-2000)}`);
  const res = rootCheck("no-base-pointer", (dir) => {
    const f = path.join(dir, "recipes/base/CLAUDE.md");
    assert.ok(read(f).includes(POINTER), "the base brief has no pointer to take out");
    write(f, read(f).split("\n").filter((l) => l !== POINTER).join("\n"));
  });
  assert.notEqual(res.status, 0, "the root check passed with no pointer in recipes/base/CLAUDE.md");
});

test("A26: the root check fails when the root brief lacks the pointer", () => {
  const res = rootCheck("no-root-pointer", (dir) => {
    const f = path.join(dir, "CLAUDE.md");
    assert.ok(read(f).includes(POINTER), "the root brief has no pointer to take out");
    write(f, read(f).split("\n").filter((l) => l !== POINTER).join("\n"));
  });
  assert.notEqual(res.status, 0, "the root check passed with no pointer in CLAUDE.md");
});

test("A26: the root check runs the copy check's own test, test/working_docs_test.sh", () => {
  assert.ok(fs.existsSync(path.join(repo, "test/working_docs_test.sh")), "test/working_docs_test.sh isn't there");
  const res = rootCheck("broken-copy-check-test", (dir) => {
    write(path.join(dir, "test/working_docs_test.sh"),
      "#!/usr/bin/env bash\necho 'a stand-in that fails'\nexit 1\n", 0o755);
  });
  assert.notEqual(res.status, 0, "the root check passed with test/working_docs_test.sh failing");
});

// --- Plain names (A37, A38, A40, A41; task 28) -------------------------------

test("A37: the pull request template, base and root, ends with ## After merge and none", () => {
  for (const root of [base, repo]) {
    const lines = read(path.join(root, ".github/pull_request_template.md")).split("\n").filter((l) => l !== "");
    assert.deepEqual(lines.slice(-2), ["## After merge", "none"], `${root}'s template`);
  }
});

test("A38: both workflow folders hold the org's four callers under today's names", () => {
  for (const root of [base, repo]) {
    assert.deepEqual(fs.readdirSync(path.join(root, ".github/workflows")).sort(),
      ["after-merge.yml", "auto-merge.yml", "check.yml", "conflicts.yml"], `${root}/.github/workflows`);
  }
});

test("A40: the base spec has an Assistant API section, and the base brief says Assistant API", () => {
  assert.ok(read(path.join(base, "docs/SPEC.md")).split("\n").includes("## Assistant API"), "the base spec's heading");
  assert.ok(read(path.join(base, "CLAUDE.md")).includes("The Assistant API is documented"), "the base brief");
});

test("A41: docs/plan/ is gone, and the spec says the first eleven in short", () => {
  assert.ok(!fs.existsSync(path.join(repo, "docs/plan")), "docs/plan/ still exists");
  const spec = read(path.join(repo, "docs/SPEC.md"));
  const start = spec.indexOf("### The first eleven, as they stand");
  assert.ok(start >= 0, "docs/SPEC.md has no section for the first eleven");
  const part = spec.slice(start, spec.indexOf("### The entry document"));
  for (let n = 1; n <= 11; n += 1) assert.ok(part.includes(`- **A${n}.**`), `the section lacks A${n}`);
});

test("A41: the root check fails when a brief or a README names someone retired", () => {
  // Built at run time, so this file holds the names only in pieces.
  const names = [["Jar", "vis"], ["the Engineering Direc", "tor"], ["Co", "dy"]].map((p) => p.join(""));
  for (const [i, rel] of ["README.md", "recipes/base/README.md", "CLAUDE.md"].entries()) {
    const res = rootCheck(`retired-${i}`, (dir) => {
      const f = path.join(dir, rel);
      write(f, `${read(f)}\n${names[i]} runs the steps after a merge.\n`);
    });
    assert.notEqual(res.status, 0, `the root check passed with ${names[i]} named in ${rel}`);
    assert.match(res.out, /plain names/, "the failing step is plain names");
  }
});
