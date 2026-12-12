import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { line, LINE_MAX } from "./line.js";

test("a line is the mode, a colon, then why", () => {
  assert.equal(line("off", "the pool is up"), "off: the pool is up");
});

test("blanks get words, and spaces fold", () => {
  assert.equal(line("", ""), "error: no reason given");
  assert.equal(line(undefined, null), "error: no reason given");
  assert.equal(line(" on ", "two\nlines\t here"), "on: two lines here");
});

test("a long reason is cut to the limit", () => {
  const out = line("on", "x".repeat(500));
  assert.equal(out.length, LINE_MAX);
  assert.ok(out.endsWith("…"));
});

test("property: always one line, never over the limit, always mode first", () => {
  fc.assert(
    fc.property(fc.string(), fc.string(), (mode, why) => {
      const out = line(mode, why);
      assert.ok(!/[\r\n]/.test(out));
      assert.ok(out.length <= LINE_MAX);
      const head = mode.replace(/\s+/g, " ").trim() || "error";
      if (head.length < 50) assert.ok(out.startsWith(`${head}: `));
    }),
  );
});
