// Shared helpers for the acceptance tests in this folder (node:test, run by
// the root scripts/check.sh). LOCKED, like the tests themselves: a build may
// only remove the expected-failure marker from its own task's tests, never
// change what a test or a helper checks.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const base = path.join(repo, "recipes/base");

// Spec A23, word for word.
export const POINTER =
  "Before any work here, read `docs/WORKING.md`: it says how work is done.";

// Spec A22: the six documents, as paths inside a repo that has the method.
export const JOB_DOCS = ["plan.md", "tests.md", "build.md", "red-check.md", "review-findings.md"];
export const DOCS = ["docs/WORKING.md", ...JOB_DOCS.map((f) => `docs/working/${f}`)];

// The scaffold's blank marker, built from two strings so this file doesn't
// read as holding one.
export const BLANK = "TODO" + "(newproject)";

export function read(file) {
  return fs.readFileSync(file, "utf8");
}

// A document's source text: the file under recipes/base/.
export function doc(rel) {
  return read(path.join(base, rel));
}

export function lineCount(text) {
  if (text === "") return 0;
  return text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
}

// Every heading of the given level outside code fences, as its text.
export function headings(md, level = 2) {
  const hashes = "#".repeat(level) + " ";
  const found = [];
  let fence = false;
  for (const line of md.split("\n")) {
    if (/^\s*```/.test(line)) {
      fence = !fence;
      continue;
    }
    if (!fence && line.startsWith(hashes)) found.push(line.slice(hashes.length).trim());
  }
  return found;
}

// The text of one `## ` section, from its heading to the next `## `.
export function section(md, name) {
  const lines = md.split("\n");
  let fence = false;
  let start = -1;
  let end = lines.length;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*```/.test(lines[i])) fence = !fence;
    if (fence || !lines[i].startsWith("## ")) continue;
    if (start >= 0) {
      end = i;
      break;
    }
    if (lines[i].slice(3).trim() === name) start = i + 1;
  }
  if (start < 0) throw new Error(`no "## ${name}" section`);
  return lines.slice(start, end).join("\n");
}

// The text between the title and the first `## ` heading.
export function opening(md) {
  const lines = md.split("\n");
  const end = lines.findIndex((l, i) => i > 0 && l.startsWith("## "));
  return lines.slice(1, end < 0 ? lines.length : end).join("\n");
}

// The pieces a sentence can't cross: each paragraph, each list item and each
// table row on its own, whitespace collapsed.
export function chunks(md) {
  const out = [];
  let cur = [];
  const flush = () => {
    if (cur.length) out.push(cur.join(" ").replace(/\s+/g, " ").trim());
    cur = [];
  };
  for (const line of md.split("\n")) {
    if (line.trim() === "") flush();
    else if (/^\s*\|/.test(line)) {
      flush();
      cur.push(line);
      flush();
    } else if (/^\s*([-*]|\d+\.)\s/.test(line)) {
      flush();
      cur.push(line);
    } else cur.push(line);
  }
  flush();
  return out;
}

export function squash(text) {
  return text.replace(/\s+/g, " ").trim();
}

// A markdown table's rows as arrays of trimmed cells, separator rows left out.
export function tableRows(md) {
  return md
    .split("\n")
    .filter((l) => /^\s*\|/.test(l))
    .filter((l) => !/^\s*\|[\s:|-]+\|\s*$/.test(l))
    .map((l) =>
      l
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => squash(c)),
    );
}

// Fails naming every pattern the text lacks.
export function says(raw, patterns, where) {
  const text = squash(raw);
  const missing = patterns.filter((p) => !(p instanceof RegExp ? p.test(text) : text.includes(p)));
  if (missing.length) {
    throw new Error(`${where} doesn't say: ${missing.map(String).join(", ")}`);
  }
}

// Fails unless one list item, paragraph or table row says all the patterns.
export function oneChunkSays(md, patterns, where) {
  const hit = chunks(md).some((c) =>
    patterns.every((p) => (p instanceof RegExp ? p.test(c) : c.includes(p))),
  );
  if (!hit) {
    throw new Error(`no one paragraph, item or row of ${where} says all of: ${patterns.map(String).join(", ")}`);
  }
}

// A placeholder of the {{NAME}} kind, such as the Director's manuals hold. Naming
// the marker itself, as in "no {{ placeholder", isn't one.
export const PLACEHOLDER = /\{\{\s*[A-Za-z_][\w.\s-]*\}\}/;

export function tempDir(label) {
  return fs.mkdtempSync(path.join(os.tmpdir(), `acceptance-${label}-`));
}

export function write(file, text, mode) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  if (mode !== undefined) fs.chmodSync(file, mode);
}

const git = (dir, ...args) =>
  execFileSync(
    "git",
    ["-C", dir, "-c", "user.name=acceptance test", "-c", "user.email=acceptance@localhost",
      "-c", "commit.gpgsign=false", "-c", "init.defaultBranch=main", ...args],
    { stdio: "pipe" },
  );

// The repo as it is now (uncommitted edits included, ignored files and
// installed packages left out) copied to DEST as a fresh one-commit git repo
// on a branch, as test/scaffold_test.sh copies it.
export function copyRepo(dest) {
  fs.mkdirSync(dest, { recursive: true });
  const files = execFileSync("git", ["-C", repo, "ls-files", "-co", "--exclude-standard", "-z"])
    .toString()
    .split("\0")
    .filter((f) => f && !/(^|\/)(node_modules|\.venv)\//.test(f))
    .filter((f) => fs.existsSync(path.join(repo, f)));
  const tar = spawnSync("bash", ["-c", `tar -C "$1" -cf - --null -T - | tar -C "$2" -xf -`, "_", repo, dest], {
    input: files.join("\0"),
  });
  if (tar.status !== 0) throw new Error(`copying the repo failed: ${tar.stderr}`);
  git(dest, "init", "-q");
  git(dest, "add", "-A");
  git(dest, "commit", "-q", "-m", "the template, copied for a test");
  git(dest, "checkout", "-q", "-b", "acceptance");
  return dest;
}

// run(cmd, args, opts): { status, out } with stdout and stderr together.
export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", ...opts });
  if (r.error) return { status: -1, out: String(r.error) };
  return { status: r.status, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

// What the scaffold makes, as test/scaffold_test.sh names it: the base
// only, since spec A27 (no stack recipes).
export const RECIPES = [{ label: "base", args: [] }];

// A new project scaffolded from a copy of this repo, in a temp folder.
export function scaffold(parent, recipe) {
  const dir = copyRepo(path.join(parent, recipe.label.replace("+", "-")));
  const r = run("scripts/scaffold.sh", ["--name", "demo-app", ...recipe.args], { cwd: dir });
  if (r.status !== 0) throw new Error(`scaffolding ${recipe.label} failed:\n${r.out}`);
  return dir;
}

// Every path under DIR with its type, mode and content hash: equal before
// and after means nothing in DIR changed.
export function snapshot(dir) {
  const out = [];
  const walk = (d) => {
    for (const name of fs.readdirSync(d).sort()) {
      const p = path.join(d, name);
      const st = fs.lstatSync(p);
      const rel = path.relative(dir, p);
      if (st.isSymbolicLink()) out.push(`${rel} link ${fs.readlinkSync(p)}`);
      else if (st.isDirectory()) {
        out.push(`${rel} dir ${st.mode}`);
        walk(p);
      } else out.push(`${rel} file ${st.mode} ${st.mtimeMs} ${read(p).length} ${read(p)}`);
    }
  };
  walk(dir);
  return out.join("\n");
}
