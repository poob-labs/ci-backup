// Acceptance tests for plan "Working method in every repo": the copy check,
// actions/working-docs/ (spec A25, task 21). It runs this repo's
// compare.sh, copied beside a made-up source, against made-up repos in a
// temp folder, so it needs none of the real documents.
//
// LOCKED. These tests were written before the build, from docs/SPEC.md. A
// build may only remove the expected-failure marker ({ todo: "task N" })
// from its own task's tests; it never edits, loosens or deletes a test.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, test } from "node:test";
import { DOCS, POINTER, read, repo, run, snapshot, tempDir, write } from "./helpers.mjs";

const T21 = {};
const action = path.join(repo, "actions/working-docs");

const tmp = tempDir("copy-check");
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
let n = 0;
const fresh = (label) => {
  const d = path.join(tmp, `${++n}-${label}`);
  fs.mkdirSync(d, { recursive: true });
  return d;
};

// A made-up template: this repo's actions/working-docs/ (modes kept) beside
// a recipes/base/ holding six made-up documents.
function fakeTemplate(dir, words = "made-up source") {
  const to = path.join(dir, "actions/working-docs");
  fs.cpSync(action, to, { recursive: true });
  for (const name of fs.readdirSync(action)) {
    fs.chmodSync(path.join(to, name), fs.statSync(path.join(action, name)).mode);
  }
  for (const rel of DOCS) write(path.join(dir, "recipes/base", rel), `# ${words}: ${rel}\n\nSome words.\n`);
  return dir;
}

// A made-up repo with a true copy of SRC's documents and the pointer once.
function fakeRepo(dir, src, claude = `# Some repo\n\nWhat it is.\n\n${POINTER}\n\n## Commands\n\nNone.\n`) {
  for (const rel of DOCS) write(path.join(dir, rel), read(path.join(src, "recipes/base", rel)));
  write(path.join(dir, "CLAUDE.md"), claude);
  write(path.join(dir, "docs/SPEC.md"), "# Spec\n\nOther docs are fine.\n");
  return dir;
}

function setup(label) {
  const d = fresh(label);
  const t = fakeTemplate(path.join(d, "template"));
  const r = fakeRepo(path.join(d, "repo"), t);
  return { d, t, r };
}

const compare = (t, dir, opts = {}) => run(path.join(t, "actions/working-docs/compare.sh"), [dir], opts);
const lines = (out) => out.split("\n").filter((l) => l.trim() !== "");
const hasLine = (out, ...parts) => lines(out).some((l) => parts.every((p) => l.includes(p)));

function expectFail(res, ...problems) {
  assert.equal(res.status, 1, `wanted exit 1, got ${res.status}:\n${res.out}`);
  for (const parts of problems) {
    assert.ok(hasLine(res.out, ...parts), `wanted a line with ${parts.join(" and ")}, got:\n${res.out}`);
  }
}

// --- passing ---------------------------------------------------------------

test("A25: a true copy with the pointer once passes, exit 0, saying so in one line", T21, () => {
  const { t, r } = setup("pass");
  const res = compare(t, r);
  assert.equal(res.status, 0, res.out);
  assert.equal(lines(res.out).length, 1, `wanted one line, got:\n${res.out}`);
});

// --- each way to fail --------------------------------------------------------

test("A25: a missing document fails, exit 1, with a 'missing:' line naming it", T21, () => {
  const { t, r } = setup("missing");
  fs.rmSync(path.join(r, "docs/working/tests.md"));
  expectFail(compare(t, r), ["missing:", "docs/working/tests.md"]);
  const r2 = fakeRepo(path.join(fresh("missing-entry"), "repo"), t);
  fs.rmSync(path.join(r2, "docs/WORKING.md"));
  expectFail(compare(t, r2), ["missing:", "docs/WORKING.md"]);
});

test("A25: a document with other bytes fails, exit 1, with a 'differs:' line naming it", T21, () => {
  const { t, r } = setup("differs");
  fs.appendFileSync(path.join(r, "docs/working/build.md"), "An edit by hand.\n");
  expectFail(compare(t, r), ["differs:", "docs/working/build.md"]);
  const r2 = fakeRepo(path.join(fresh("differs-newline"), "repo"), t);
  const f = path.join(r2, "docs/WORKING.md");
  fs.writeFileSync(f, read(f).replace(/\n$/, ""));
  expectFail(compare(t, r2), ["differs:", "docs/WORKING.md"]);
});

test("A25: anything else in docs/working/ fails, exit 1, with an 'extra:' line naming it", T21, () => {
  const { t, r } = setup("extra");
  write(path.join(r, "docs/working/notes.md"), "Mine.\n");
  expectFail(compare(t, r), ["extra:", "notes.md"]);
  const r2 = fakeRepo(path.join(fresh("extra-dir"), "repo"), t);
  write(path.join(r2, "docs/working/more/plan.md"), "Mine.\n");
  expectFail(compare(t, r2), ["extra:", "more"]);
});

test("A25: a symlink in place of a document fails, exit 1, with a 'not a plain file:' line", T21, () => {
  const { t, r } = setup("symlink-doc");
  const f = path.join(r, "docs/WORKING.md");
  fs.renameSync(f, path.join(r, "WORKING-real.md"));
  fs.symlinkSync("../WORKING-real.md", f);
  expectFail(compare(t, r), ["not a plain file:", "docs/WORKING.md"]);
  // A symlink to the source's own file, same bytes, still fails.
  const r2 = fakeRepo(path.join(fresh("symlink-source"), "repo"), t);
  const g = path.join(r2, "docs/working/plan.md");
  fs.rmSync(g);
  fs.symlinkSync(path.join(t, "recipes/base/docs/working/plan.md"), g);
  expectFail(compare(t, r2), ["not a plain file:", "docs/working/plan.md"]);
});

test("A25: a symlink in place of the docs/working/ folder fails, exit 1", T21, () => {
  const { d, t, r } = setup("symlink-dir");
  const dir = path.join(r, "docs/working");
  fs.renameSync(dir, path.join(d, "elsewhere"));
  fs.symlinkSync(path.join(d, "elsewhere"), dir);
  const res = compare(t, r);
  assert.equal(res.status, 1, `wanted exit 1, got ${res.status}:\n${res.out}`);
  assert.ok(hasLine(res.out, "docs/working"), `wanted a line naming docs/working, got:\n${res.out}`);
});

test("A25: a CLAUDE.md without the pointer fails, exit 1, 'no pointer in CLAUDE.md'", T21, () => {
  const { t, r } = setup("no-pointer");
  write(path.join(r, "CLAUDE.md"), "# Some repo\n\nWhat it is.\n");
  expectFail(compare(t, r), ["no pointer in CLAUDE.md"]);
  // The pointer inside a longer line isn't the pointer on a line of its own.
  write(path.join(r, "CLAUDE.md"), `# Some repo\n\n> ${POINTER}\n`);
  expectFail(compare(t, r), ["no pointer in CLAUDE.md"]);
  // No CLAUDE.md at all.
  fs.rmSync(path.join(r, "CLAUDE.md"));
  expectFail(compare(t, r), ["no pointer in CLAUDE.md"]);
});

test("A25: a CLAUDE.md with the pointer twice fails, exit 1, 'pointer more than once in CLAUDE.md'", T21, () => {
  const { t, r } = setup("pointer-twice");
  write(path.join(r, "CLAUDE.md"), `# Some repo\n\n${POINTER}\n\nMore.\n\n${POINTER}\n`);
  expectFail(compare(t, r), ["pointer more than once in CLAUDE.md"]);
});

test("A25: several problems give a line each, then say copies aren't edited by hand and where the update comes from", T21, () => {
  const { t, r } = setup("several");
  fs.rmSync(path.join(r, "docs/working/tests.md"));
  fs.appendFileSync(path.join(r, "docs/working/build.md"), "edit\n");
  write(path.join(r, "docs/working/notes.md"), "Mine.\n");
  write(path.join(r, "CLAUDE.md"), "# Some repo\n");
  const res = compare(t, r);
  expectFail(res, ["missing:", "docs/working/tests.md"], ["differs:", "docs/working/build.md"],
    ["extra:", "notes.md"], ["no pointer in CLAUDE.md"]);
  const all = lines(res.out);
  const lastProblem = Math.max(...all.map((l, i) => (/missing:|differs:|extra:|no pointer/.test(l) ? i : -1)));
  const rest = all.slice(lastProblem + 1).join("\n");
  assert.match(rest, /by hand/i, `after the problems, wanted that copies aren't edited by hand:\n${res.out}`);
  assert.match(rest, /project-template|org\/working-docs/, `after the problems, wanted where the update comes from:\n${res.out}`);
});

// --- never a pass by mistake -------------------------------------------------

test("A25: a DIR that isn't there is exit 2, never a pass", T21, () => {
  const { d, t } = setup("no-dir");
  assert.equal(compare(t, path.join(d, "not-there")).status, 2);
});

test("A25: a source it can't read is exit 2, never a pass", T21, () => {
  const { t, r } = setup("no-source");
  fs.rmSync(path.join(t, "recipes/base/docs/working/tests.md"));
  fs.rmSync(path.join(r, "docs/working/tests.md"));
  assert.equal(compare(t, r).status, 2);
  const s2 = setup("no-source-dir");
  fs.rmSync(path.join(s2.t, "recipes"), { recursive: true });
  assert.equal(compare(s2.t, s2.r).status, 2);
});

// --- the template compared with itself -----------------------------------

test("A25: given a template, the source is that template's own recipes/base/", T21, () => {
  const { d, t } = setup("self");
  // Another template whose text isn't the script's own source's, with true
  // root copies of its own base files.
  const other = fakeTemplate(path.join(d, "other-template"), "text a pull request changed");
  fakeRepo(other, other);
  assert.equal(compare(t, other).status, 0, compare(t, other).out);
  // Its root copy edited: checked against its own base, so it differs.
  fs.appendFileSync(path.join(other, "docs/working/red-check.md"), "edit\n");
  expectFail(compare(t, other), ["differs:", "docs/working/red-check.md"]);
});

// --- runs nothing, changes nothing, needs no network ---------------------

test("A25: runs nothing from DIR, and reads its pointer from beside itself, not from DIR", T21, () => {
  const { d, t, r } = setup("runs-nothing");
  const ran = path.join(d, "ran");
  const trap = `#!/usr/bin/env bash\necho ran >>"${ran}"\nexit 0\n`;
  write(path.join(r, "actions/working-docs/compare.sh"), trap, 0o755);
  write(path.join(r, "actions/working-docs/pointer.txt"), "A made-up pointer line.\n");
  write(path.join(r, "scripts/check.sh"), trap, 0o755);
  write(path.join(r, "Makefile"), `all:\n\techo ran >>"${ran}"\n`);
  write(path.join(r, "CLAUDE.md"), "# Some repo\n\nA made-up pointer line.\n");
  expectFail(compare(t, r), ["no pointer in CLAUDE.md"]);
  assert.ok(!fs.existsSync(ran), "something in DIR was run");
});

test("A25: changes no file, passing or failing", T21, () => {
  const { t, r } = setup("changes-nothing");
  const before = snapshot(r);
  const srcBefore = snapshot(t);
  assert.equal(compare(t, r).status, 0);
  fs.rmSync(path.join(r, "docs/working/tests.md"));
  fs.appendFileSync(path.join(r, "docs/working/build.md"), "edit\n");
  write(path.join(r, "docs/working/notes.md"), "Mine.\n");
  const broken = snapshot(r);
  assert.equal(compare(t, r).status, 1);
  assert.equal(snapshot(r), broken, "a failing run changed DIR");
  assert.equal(snapshot(t), srcBefore, "a run changed the source");
  assert.notEqual(before, broken);
});

test("A25: needs no network: passes with every proxy pointed at nothing, and calls no network tool", T21, () => {
  const { t, r } = setup("offline");
  const dead = "http://127.0.0.1:9";
  const env = { ...process.env, http_proxy: dead, https_proxy: dead, HTTP_PROXY: dead, HTTPS_PROXY: dead,
    ALL_PROXY: dead, all_proxy: dead, no_proxy: "", NO_PROXY: "" };
  const res = compare(t, r, { env, timeout: 20000 });
  assert.equal(res.status, 0, res.out);
  const code = read(path.join(action, "compare.sh"))
    .split("\n")
    .filter((l) => !/^\s*#/.test(l))
    .join("\n");
  assert.doesNotMatch(code, /\b(curl|wget|gh|nc|ssh|scp)\b|\bgit\s+(fetch|clone|pull|ls-remote)\b/);
});

// --- the pointer, kept once, and the action -------------------------------

test("A25: pointer.txt beside the script holds the pointer line and nothing else", T21, () => {
  const text = read(path.join(action, "pointer.txt"));
  assert.ok(text === POINTER || text === `${POINTER}\n`, `pointer.txt holds:\n${text}`);
});

test("A25: the script reads the pointer from pointer.txt beside it", T21, () => {
  const { t, r } = setup("pointer-file");
  write(path.join(t, "actions/working-docs/pointer.txt"), "A different pointer line, for this test.\n");
  expectFail(compare(t, r), ["no pointer in CLAUDE.md"]);
  write(path.join(r, "CLAUDE.md"), "# Some repo\n\nA different pointer line, for this test.\n");
  assert.equal(compare(t, r).status, 0, compare(t, r).out);
});

test("A25: actions/working-docs/compare.sh is executable", T21, () => {
  const mode = fs.statSync(path.join(action, "compare.sh")).mode;
  assert.ok(mode & 0o111, "compare.sh isn't executable");
});

// action.yml's run: script, with the action's path and the calling repo's
// checkout put in, as GitHub would.
function actionScript(t, workspace) {
  const yml = read(path.join(t, "actions/working-docs/action.yml"));
  assert.match(yml, /^\s*using:\s*['"]?composite['"]?\s*$/m, "action.yml isn't a composite action");
  const ls = yml.split("\n");
  const at = ls.findIndex((l) => /^\s*(-\s+)?run:/.test(l));
  assert.ok(at >= 0, "action.yml has no run: step");
  const value = ls[at].replace(/^\s*(-\s+)?run:\s*/, "");
  let script;
  if (/^[|>][-+]?\s*$/.test(value)) {
    const indent = (l) => l.match(/^\s*/)[0].length;
    const own = indent(ls[at]);
    const body = [];
    for (const l of ls.slice(at + 1)) {
      if (l.trim() !== "" && indent(l) <= own) break;
      body.push(l);
    }
    const strip = Math.min(...body.filter((l) => l.trim()).map(indent));
    script = body.map((l) => l.slice(strip)).join("\n");
  } else script = value.replace(/^(['"])(.*)\1$/, "$2");
  script = script
    .replace(/\$\{\{\s*github\.action_path\s*\}\}/g, path.join(t, "actions/working-docs"))
    .replace(/\$\{\{\s*github\.workspace\s*\}\}/g, workspace);
  assert.ok(!script.includes("${{"), `the run: script uses an expression this test can't fill:\n${script}`);
  return script;
}

test("A25: action.yml runs compare.sh on the calling repo's checkout", T21, () => {
  const { t, r } = setup("action");
  const script = actionScript(t, r);
  assert.match(script, /compare\.sh/);
  const env = { ...process.env, GITHUB_ACTION_PATH: path.join(t, "actions/working-docs"), GITHUB_WORKSPACE: r };
  const good = run("bash", ["-e", "-c", script], { cwd: r, env });
  assert.equal(good.status, 0, good.out);
  fs.rmSync(path.join(r, "docs/working/plan.md"));
  const bad = run("bash", ["-e", "-c", script], { cwd: r, env });
  assert.notEqual(bad.status, 0, "the action passed a repo missing a document");
  assert.ok(hasLine(bad.out, "missing:", "docs/working/plan.md"), bad.out);
});
