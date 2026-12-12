#!/usr/bin/env bash
# The copy check's own test (spec A25, task 21), plain bash, offline. The
# root scripts/check.sh runs it in its fast part. It copies
# actions/working-docs/ beside a made-up source (six made-up documents
# under recipes/base/), in a temp folder, so it needs none of the real
# documents, and runs compare.sh against made-up repos, one for each way
# to pass or fail:
#
# - a true copy with the pointer once passes, exit 0, in one line; extra
#   files outside docs/working/ don't matter
# - missing:, differs: (an edit, a lost last newline), extra: (a file, a
#   hidden file, a folder), not a plain file: (a symlink in place of a
#   document, even one to the source's own file; a folder in place of a
#   document; a symlink or a file in place of docs/working/ or docs/; a
#   symlinked CLAUDE.md), no pointer in CLAUDE.md (none, inside a longer
#   line, with a CR, no CLAUDE.md), pointer more than once in CLAUDE.md:
#   each exit 1 with its line, and several problems a line each, then the
#   lines on where the text comes from
# - exit 2, never a pass: no argument, two, an empty one, a DIR that isn't
#   there, a source missing a document, a source document that's a
#   symlink, no source at all, a template DIR whose own source is broken,
#   pointer.txt missing, empty, two lines or a symlink, a file cmp can't
#   compare
# - a template DIR is checked against its own recipes/base/
# - it runs nothing from DIR (a cmp or awk planted in DIR, on a relative
#   PATH entry or an entry inside DIR, even one reached through a symlink
#   or a .., isn't run; nor is a planted dirname), reads the pointer from
#   beside itself, and changes no file
# - action.yml is a composite action whose one step runs compare.sh on the
#   checkout, from the action's folder
#
#   test/working_docs_test.sh
set -euo pipefail

repo=$(cd "$(dirname "$0")/.." && pwd)
action=$repo/actions/working-docs
pointer=$(<"$action/pointer.txt")
docs=(docs/WORKING.md docs/working/plan.md docs/working/tests.md
  docs/working/build.md docs/working/red-check.md docs/working/review-findings.md)

tmp=$(mktemp -d "${TMPDIR:-/tmp}/working-docs-test.XXXXXX")
trap 'rm -rf "$tmp"' EXIT

passed=0
failed=0
n=0

ok() {
  passed=$((passed + 1))
  echo "ok    $*"
}

bad() {
  failed=$((failed + 1))
  echo "FAIL  $1"
  shift
  printf '      %s\n' "$@"
}

# A made-up template in $1: actions/working-docs/ and six made-up documents.
template() {
  local t=$1 words=${2:-made-up source} rel
  mkdir -p "$t/actions"
  cp -p -R "$action" "$t/actions/working-docs"
  for rel in "${docs[@]}"; do
    mkdir -p "$(dirname "$t/recipes/base/$rel")"
    printf '# %s: %s\n\nSome words.\n' "$words" "$rel" >"$t/recipes/base/$rel"
  done
}

# A made-up repo in $1 with a true copy of template $2's documents.
copy() {
  local r=$1 t=$2 rel
  for rel in "${docs[@]}"; do
    mkdir -p "$(dirname "$r/$rel")"
    cp "$t/recipes/base/$rel" "$r/$rel"
  done
  printf '# Some repo\n\nWhat it is.\n\n%s\n\n## Commands\n\nNone.\n' "$pointer" >"$r/CLAUDE.md"
  printf '# Spec\n' >"$r/docs/SPEC.md"
}

# A fresh case: $t the template, $r a true copy.
fresh() {
  n=$((n + 1))
  d=$tmp/$n-$1
  t=$d/template
  r=$d/repo
  template "$t"
  copy "$r" "$t"
}

# Run compare.sh from template $1 on the remaining arguments.
out=
code=0
compare() {
  local t=$1
  shift
  code=0
  out=$("$t/actions/working-docs/compare.sh" "$@" 2>&1) || code=$?
}

# expect NAME CODE [LINE...]: the last run's exit code, and a line holding
# each LINE.
expect() {
  local name=$1 want=$2 line
  shift 2
  if [ "$code" != "$want" ]; then
    bad "$name" "wanted exit $want, got $code:" "$out"
    return
  fi
  for line in "$@"; do
    if ! grep -qF -- "$line" <<<"$out"; then
      bad "$name" "wanted a line with: $line" "$out"
      return
    fi
  done
  ok "$name"
}

# --- passing ----------------------------------------------------------------

fresh pass
compare "$t" "$r"
if [ "$code" = 0 ] && [ "$(grep -c . <<<"$out")" = 1 ]; then
  ok "a true copy passes, exit 0, in one line"
else
  bad "a true copy passes, exit 0, in one line" "exit $code:" "$out"
fi

fresh pass-other-files
mkdir -p "$r/docs/other" "$r/scripts"
printf 'x\n' >"$r/docs/other/notes.md"
printf 'x\n' >"$r/docs/working.md"
printf '%s\n' "$pointer" >"$r/docs/other/CLAUDE.md"
compare "$t" "$r"
expect "files outside docs/working/ don't matter" 0

fresh pass-symlinked-dir
ln -s "$r" "$d/link"
compare "$t" "$d/link"
expect "DIR given through a symlink to the repo is checked as the repo" 0

fresh pass-no-final-newline
printf '# Some repo\n\n%s' "$pointer" >"$r/CLAUDE.md"
compare "$t" "$r"
expect "the pointer on CLAUDE.md's last line, with no newline after, counts" 0

fresh pass-relative
compare "$t" "$(cd "$d" && pwd)/./repo/../repo"
expect "a DIR with . and .. in it is the same DIR" 0

# --- each way to fail -----------------------------------------------------

fresh missing
rm "$r/docs/working/tests.md" "$r/docs/WORKING.md"
compare "$t" "$r"
expect "missing documents: a line each" 1 "missing: docs/working/tests.md" "missing: docs/WORKING.md"

fresh missing-folder
rm -r "$r/docs/working"
compare "$t" "$r"
expect "no docs/working/: each job document missing" 1 \
  "missing: docs/working/plan.md" "missing: docs/working/review-findings.md"

fresh missing-docs
rm -r "$r/docs"
compare "$t" "$r"
expect "no docs/: all six missing" 1 "missing: docs/WORKING.md" "missing: docs/working/build.md"

fresh differs
printf 'An edit.\n' >>"$r/docs/working/build.md"
compare "$t" "$r"
expect "an edited document: differs:" 1 "differs: docs/working/build.md"

fresh differs-newline
f=$r/docs/WORKING.md
printf '%s' "$(<"$f")" >"$f"
compare "$t" "$r"
expect "a lost last newline: differs:" 1 "differs: docs/WORKING.md"

fresh differs-empty
: >"$r/docs/working/plan.md"
compare "$t" "$r"
expect "an emptied document: differs:" 1 "differs: docs/working/plan.md"

fresh extra
printf 'x\n' >"$r/docs/working/notes.md"
printf 'x\n' >"$r/docs/working/.hidden"
mkdir -p "$r/docs/working/more"
printf 'x\n' >"$r/docs/working/my file #1.md"
compare "$t" "$r"
expect "anything else in docs/working/: extra:, hidden ones and folders too" 1 \
  "extra: docs/working/notes.md" "extra: docs/working/.hidden" "extra: docs/working/more" \
  "extra: docs/working/my file #1.md"

fresh symlink-doc
mv "$r/docs/WORKING.md" "$r/real.md"
ln -s ../real.md "$r/docs/WORKING.md"
compare "$t" "$r"
expect "a symlink in place of a document: not a plain file:" 1 "not a plain file: docs/WORKING.md"

fresh symlink-source
rm "$r/docs/working/plan.md"
ln -s "$t/recipes/base/docs/working/plan.md" "$r/docs/working/plan.md"
compare "$t" "$r"
expect "a symlink to the source's own file still fails" 1 "not a plain file: docs/working/plan.md"

fresh dangling
rm "$r/docs/working/plan.md"
ln -s "$d/nothing" "$r/docs/working/plan.md"
compare "$t" "$r"
expect "a dangling symlink in place of a document: not a plain file:, not missing:" 1 \
  "not a plain file: docs/working/plan.md"

fresh folder-doc
rm "$r/docs/working/tests.md"
mkdir "$r/docs/working/tests.md"
compare "$t" "$r"
expect "a folder in place of a document: not a plain file:" 1 "not a plain file: docs/working/tests.md"

fresh symlink-working
mv "$r/docs/working" "$d/elsewhere"
ln -s "$d/elsewhere" "$r/docs/working"
compare "$t" "$r"
expect "a symlink in place of docs/working/: not a plain file:" 1 "not a plain file: docs/working/"
if grep -q "plan.md" <<<"$out"; then
  bad "the symlinked folder isn't followed" "$out"
else
  ok "the symlinked folder isn't followed"
fi

fresh file-working
rm -r "$r/docs/working"
printf 'x\n' >"$r/docs/working"
compare "$t" "$r"
expect "a file in place of docs/working/: not a plain file:" 1 "not a plain file: docs/working (wanted a folder)"

fresh symlink-docs
mv "$r/docs" "$d/elsewhere"
ln -s "$d/elsewhere" "$r/docs"
compare "$t" "$r"
expect "a symlink in place of docs/: not a plain file:, not followed" 1 "not a plain file: docs/"
if grep -q "WORKING.md" <<<"$out"; then
  bad "the symlinked docs/ isn't followed" "$out"
else
  ok "the symlinked docs/ isn't followed"
fi

fresh no-pointer
printf '# Some repo\n' >"$r/CLAUDE.md"
compare "$t" "$r"
expect "no pointer: no pointer in CLAUDE.md" 1 "no pointer in CLAUDE.md"

fresh pointer-in-line
printf '# Some repo\n\n> %s\n' "$pointer" >"$r/CLAUDE.md"
compare "$t" "$r"
expect "the pointer inside a longer line isn't the pointer" 1 "no pointer in CLAUDE.md"

fresh pointer-spaces
printf '# Some repo\n\n%s \n' "$pointer" >"$r/CLAUDE.md"
compare "$t" "$r"
expect "the pointer with a trailing space isn't the pointer" 1 "no pointer in CLAUDE.md"

fresh pointer-cr
printf '# Some repo\r\n\r\n%s\r\n' "$pointer" >"$r/CLAUDE.md"
compare "$t" "$r"
expect "the pointer with a CR line end isn't the pointer" 1 "no pointer in CLAUDE.md"

fresh pointer-glob
# awk compares strings, not patterns: a line of the pointer's length with
# other characters doesn't match.
printf '# Some repo\n\n%s\n' "${pointer//./x}" >"$r/CLAUDE.md"
compare "$t" "$r"
expect "a line like the pointer, but not it, isn't the pointer" 1 "no pointer in CLAUDE.md"

fresh no-claude
rm "$r/CLAUDE.md"
compare "$t" "$r"
expect "no CLAUDE.md: no pointer in CLAUDE.md" 1 "no pointer in CLAUDE.md"

fresh symlink-claude
mv "$r/CLAUDE.md" "$d/CLAUDE.md"
ln -s "$d/CLAUDE.md" "$r/CLAUDE.md"
compare "$t" "$r"
expect "a symlinked CLAUDE.md isn't read" 1 "not a plain file: CLAUDE.md" "no pointer in CLAUDE.md"

fresh folder-claude
rm "$r/CLAUDE.md"
mkdir "$r/CLAUDE.md"
compare "$t" "$r"
expect "a folder in place of CLAUDE.md fails" 1 "not a plain file: CLAUDE.md" "no pointer in CLAUDE.md"

fresh pointer-twice
printf '%s\n\nMore.\n%s\n' "$pointer" "$pointer" >"$r/CLAUDE.md"
compare "$t" "$r"
expect "the pointer twice: pointer more than once in CLAUDE.md" 1 "pointer more than once in CLAUDE.md"

fresh several
rm "$r/docs/working/tests.md"
printf 'edit\n' >>"$r/docs/working/build.md"
printf 'x\n' >"$r/docs/working/notes.md"
printf '# Some repo\n' >"$r/CLAUDE.md"
compare "$t" "$r"
expect "several problems: a line each" 1 "missing: docs/working/tests.md" \
  "differs: docs/working/build.md" "extra: docs/working/notes.md" "no pointer in CLAUDE.md"
tail_text=$(awk '/missing:|differs:|extra:|not a plain file:|no pointer|pointer more than once/ { rest = "" ; next } { rest = rest $0 "\n" } END { printf "%s", rest }' <<<"$out")
if grep -qi "by hand" <<<"$tail_text" && grep -q "poob-labs/project-template" <<<"$tail_text" &&
  grep -q "org/working-docs" <<<"$tail_text"; then
  ok "after the problems: not edited by hand, and where the update comes from"
else
  bad "after the problems: not edited by hand, and where the update comes from" "$out"
fi

# --- exit 2, never a pass ---------------------------------------------------

fresh args
compare "$t"
expect "no argument: exit 2" 2
compare "$t" "$r" "$r"
expect "two arguments: exit 2" 2
compare "$t" ""
expect "an empty argument: exit 2" 2
compare "$t" "$d/not-there"
expect "a DIR that isn't there: exit 2" 2
compare "$t" "$r/CLAUDE.md"
expect "a DIR that's a file: exit 2" 2

fresh source-missing
rm "$t/recipes/base/docs/working/tests.md" "$r/docs/working/tests.md"
compare "$t" "$r"
expect "a source missing a document: exit 2" 2 "can't read the source"

fresh source-symlink
mv "$t/recipes/base/docs/working/plan.md" "$d/plan.md"
ln -s "$d/plan.md" "$t/recipes/base/docs/working/plan.md"
compare "$t" "$r"
expect "a source document that's a symlink: exit 2" 2 "can't read the source"

fresh source-symlink-folder
mv "$t/recipes/base/docs/working" "$d/src-working"
ln -s "$d/src-working" "$t/recipes/base/docs/working"
compare "$t" "$r"
expect "a source folder that's a symlink: exit 2" 2 "can't read the source"

fresh no-source
rm -r "$t/recipes"
compare "$t" "$r"
expect "no source at all: exit 2" 2

fresh template-broken
template "$d/other" "other text"
copy "$d/other" "$d/other"
rm "$d/other/recipes/base/docs/working/build.md"
compare "$t" "$d/other"
expect "a template DIR whose own source lacks a document: exit 2, not checked against another" 2

fresh template-symlink-entry
template "$d/other" "other text"
copy "$d/other" "$d/other"
rm "$d/other/recipes/base/docs/WORKING.md"
ln -s "$d/nothing" "$d/other/recipes/base/docs/WORKING.md"
compare "$t" "$d/other"
expect "a template DIR whose source entry is a dangling symlink: exit 2" 2

fresh pointer-missing
rm "$t/actions/working-docs/pointer.txt"
compare "$t" "$r"
expect "pointer.txt missing: exit 2" 2
fresh pointer-empty
: >"$t/actions/working-docs/pointer.txt"
compare "$t" "$r"
expect "pointer.txt empty: exit 2" 2
fresh pointer-two-lines
printf '%s\nmore\n' "$pointer" >"$t/actions/working-docs/pointer.txt"
compare "$t" "$r"
expect "pointer.txt with two lines: exit 2" 2
fresh pointer-symlink
mv "$t/actions/working-docs/pointer.txt" "$d/pointer.txt"
ln -s "$d/pointer.txt" "$t/actions/working-docs/pointer.txt"
compare "$t" "$r"
expect "pointer.txt a symlink: exit 2" 2

# --- the template compared with itself ------------------------------------

fresh self
template "$d/other" "text a pull request changed"
copy "$d/other" "$d/other"
compare "$t" "$d/other"
expect "a template DIR passes against its own recipes/base/" 0
printf 'edit\n' >>"$d/other/docs/working/red-check.md"
compare "$t" "$d/other"
expect "a template DIR's edited root copy differs from its own base" 1 "differs: docs/working/red-check.md"
# A plain repo with the other template's text fails against the script's.
copy "$d/plain" "$d/other"
printf 'x\n' >"$d/plain/docs/working/red-check.md"
cp "$d/other/recipes/base/docs/working/red-check.md" "$d/plain/docs/working/red-check.md"
compare "$t" "$d/plain"
expect "a plain repo is checked against the script's own source" 1 "differs: docs/WORKING.md"

# --- runs nothing, changes nothing ------------------------------------------

fresh runs-nothing
ran=$d/ran
mkdir -p "$r/bin" "$r/actions/working-docs"
# Not bash: the caller's shell finds bash for the #! line before compare.sh
# runs, which no script can guard; from there on, every tool it calls is
# looked up on its cleaned PATH.
for tool in cmp awk dirname; do
  printf '#!/bin/sh\necho %s >>"%s"\nexit 0\n' "$tool" "$ran" >"$r/bin/$tool"
  cp "$r/bin/$tool" "$r/$tool"
  chmod +x "$r/bin/$tool" "$r/$tool"
done
printf '#!/bin/sh\necho compare >>"%s"\nexit 0\n' "$ran" >"$r/actions/working-docs/compare.sh"
chmod +x "$r/actions/working-docs/compare.sh"
printf 'A made-up pointer line.\n' >"$r/actions/working-docs/pointer.txt"
printf '# Some repo\n\nA made-up pointer line.\n' >"$r/CLAUDE.md"
printf 'edit\n' >>"$r/docs/working/build.md"
code=0
out=$(cd "$r" && PATH=".:bin::$r/bin:$PATH" "$t/actions/working-docs/compare.sh" . 2>&1) || code=$?
expect "with tools planted in DIR and on PATH: still checks, with the pointer from beside itself" 1 \
  "differs: docs/working/build.md" "no pointer in CLAUDE.md"
if [ -e "$ran" ]; then
  bad "nothing from DIR is run" "ran: $(tr '\n' ' ' <"$ran")"
else
  ok "nothing from DIR is run"
fi

# A PATH entry that only leads into DIR once resolved: a symlink to a
# folder in DIR, a .. from outside it, and DIR named by a symlink (as
# macOS's /tmp is) while the entry spells the unresolved name.
fresh runs-nothing-resolved
ran=$d/ran
mkdir -p "$r/bin" "$d/outside"
for tool in cmp awk dirname; do
  printf '#!/bin/sh\necho %s >>"%s"\nexit 0\n' "$tool" "$ran" >"$r/bin/$tool"
  chmod +x "$r/bin/$tool"
done
ln -s "$r/bin" "$d/linkbin"
ln -s "$r" "$d/linkrepo"
printf 'edit\n' >>"$r/docs/working/build.md"
for entry in "$d/linkbin" "$d/outside/../repo/bin" "$d/linkrepo/bin"; do
  rm -f "$ran"
  code=0
  out=$(PATH="$entry:$PATH" "$t/actions/working-docs/compare.sh" "$d/linkrepo" 2>&1) || code=$?
  expect "a PATH entry into DIR once resolved ($entry): still checks" 1 \
    "differs: docs/working/build.md"
  if [ -e "$ran" ]; then
    bad "nothing from DIR is run through $entry" "ran: $(tr '\n' ' ' <"$ran")"
  else
    ok "nothing from DIR is run through $entry"
  fi
done

# DIR is / : every PATH entry is inside it, so no cmp is left. Exit 2.
compare "$t" /
expect "DIR is /: no tool outside it, exit 2, never a pass" 2 "cmp isn't installed"

fresh cmp-trouble
# A cmp that can't compare (exit 2, as for a file it can't read; this test
# may run as root, which reads everything) is exit 2, never a pass.
mkdir -p "$d/tools"
printf '#!/bin/sh\necho "cmp: cannot read" >&2\nexit 2\n' >"$d/tools/cmp"
chmod +x "$d/tools/cmp"
code=0
out=$(PATH="$d/tools:$PATH" "$t/actions/working-docs/compare.sh" "$r" 2>&1) || code=$?
expect "a file cmp can't compare: exit 2, never a pass" 2 "can't compare"

fresh changes-nothing
printf 'edit\n' >>"$r/docs/working/build.md"
printf 'x\n' >"$r/docs/working/notes.md"
snap() { (cd "$1" && find . -print0 | LC_ALL=C sort -z | xargs -0 ls -ld --time-style=+%s.%N 2>/dev/null; find . -type f -print0 | LC_ALL=C sort -z | xargs -0 cksum); }
before_r=$(snap "$r")
before_t=$(snap "$t")
compare "$t" "$r"
if [ "$code" = 1 ] && [ "$(snap "$r")" = "$before_r" ] && [ "$(snap "$t")" = "$before_t" ]; then
  ok "changes no file in DIR or the source"
else
  bad "changes no file in DIR or the source" "exit $code"
fi

# --- the action ------------------------------------------------------------

yml=$action/action.yml
# shellcheck disable=SC2016 # the literal text in action.yml, not expanded here
if grep -Eq '^ +using: composite$' "$yml" && [ "$(grep -c 'run:' "$yml")" = 1 ] &&
  grep -Fq 'bash "$GITHUB_ACTION_PATH/compare.sh" "$GITHUB_WORKSPACE"' "$yml" &&
  ! grep -q '\${{' "$yml"; then
  ok "action.yml: composite, one step, compare.sh from the action's folder on the checkout, no expressions"
else
  bad "action.yml: composite, one step, compare.sh from the action's folder on the checkout, no expressions" "$(cat "$yml")"
fi

fresh action
script=$(sed -n '/run: |/,$p' "$t/actions/working-docs/action.yml" | sed '1d; s/^ *//')
code=0
out=$(cd "$r" && GITHUB_ACTION_PATH=$t/actions/working-docs GITHUB_WORKSPACE=$r bash -e -c "$script" 2>&1) || code=$?
expect "the action's step passes a true copy" 0
rm "$r/docs/working/plan.md"
chmod -x "$t/actions/working-docs/compare.sh"
code=0
out=$(cd "$r" && GITHUB_ACTION_PATH=$t/actions/working-docs GITHUB_WORKSPACE=$r bash -e -c "$script" 2>&1) || code=$?
expect "the action's step fails a broken copy, even with compare.sh not executable" 1 "missing: docs/working/plan.md"

if [ -x "$action/compare.sh" ]; then
  ok "compare.sh is executable"
else
  bad "compare.sh is executable" "$(ls -l "$action/compare.sh")"
fi

echo
echo "copy check test: $passed passed, $failed failed"
[ "$failed" -eq 0 ]
