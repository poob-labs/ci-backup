#!/usr/bin/env bash
# Builds a new project from recipes/base/ and replaces this tree with it
# (spec A9, and A27: the base only, no stack recipe). It runs once per new
# project, in a clone of the new repo, on a branch that holds the
# template's files, and the result reaches main as a pull request: in the
# poob-labs org, main takes nothing but a merged pull request. The
# template's README ("Starting a new project") has the steps. It deletes
# everything but .git, so never run it in a checkout you're working in:
# test/ copies the repo to a temp directory first.
#
#   scripts/scaffold.sh --name NAME
#
# It works on the git checkout around the current directory, in this order,
# and changes nothing there until the new tree is built and checked in a
# temp directory:
#
# 1. A tree with a .scaffolded note is done already: the same name says so
#    and exits 0, another name is refused.
# 2. Refuses to run on main, since its result goes in as a pull request,
#    and refuses a tree holding anything git would lose: changes, untracked
#    files, ignored files.
# 3. Copies recipes/base/ and fills the name blank (the headings of
#    CLAUDE.md and README.md). Every other blank waits for the project's
#    first build and its planning, and sits only in CLAUDE.md, README.md,
#    docs/SPEC.md and docs/PLAN.md (A2). scripts/check.sh keeps its empty
#    recipe body: the first build writes it, as docs/GATE.md says, and
#    until then the new project's check fails on purpose.
# 4. Replaces everything but .git with the new tree plus a .scaffolded
#    note, and stages it all for the commit on this branch, scripts/check.sh
#    executable. That commit goes to main in the project's first pull
#    request, with the stack the first build sets up.
#
# Exit status: 0 done (or done before), 1 refused or failed, 2 bad arguments.
set -euo pipefail

usage() {
  cat <<'EOF'
usage: scripts/scaffold.sh --name NAME

  --name NAME     the project's name, as its repo is called: letters,
                  digits, '.', '_' and '-', starting and ending with a letter
                  or digit. It heads CLAUDE.md and README.md.

Run it at the top of a clone of the new repo, on a branch (not main) that
holds the template's files. It replaces everything but .git with
recipes/base/ and stages it. There are no stacks to pick: the project's
first build chooses what it's made with and writes its check
(docs/GATE.md), in the same pull request.
EOF
}

# Built from two strings so this file doesn't read as holding a blank.
marker='TODO''(newproject)'
marker_re='TODO''\(newproject\)'

# The files where blanks may wait for planning (A2); the same list as the
# phase rule in recipes/base/scripts/check.sh.
planning_files='CLAUDE.md README.md docs/SPEC.md docs/PLAN.md'

note=.scaffolded

die() {
  echo "scaffold: $*" >&2
  exit 1
}

bad_usage() {
  echo "scaffold: $*" >&2
  echo "scripts/scaffold.sh --help lists the flags." >&2
  exit 2
}

# The value of "KEY: value" in the .scaffolded note.
note_field() {
  sed -n "s/^$1: //p" "$note" | head -n 1
}

# fill_blank FIELD TEXT: every line of the new tree that is exactly the
# blank for FIELD becomes TEXT; after "# " it stays a heading. Fails when
# nothing matched, because then base and the scaffold disagree on the
# blank's name.
fill_blank() {
  local field=$1 text=$2 file n count=0
  while IFS= read -r file; do
    n=$(grep -cxE "(# )?$marker_re: $field" "$file" || true)
    [ "$n" -gt 0 ] || continue
    count=$((count + n))
    BLANK="$marker: $field" TEXT=$text awk '
      $0 == ENVIRON["BLANK"] { print ENVIRON["TEXT"]; next }
      substr($0, 3) == ENVIRON["BLANK"] && substr($0, 1, 2) == "# " { print "# " ENVIRON["TEXT"]; next }
      { print }
    ' "$file" >"$work/fill.tmp"
    cat "$work/fill.tmp" >"$file"
  done < <(grep -rlIF -e "$marker: $field" "$new" || true)
  if [ "$count" -eq 0 ]; then
    die "the new tree has no '$marker: $field' line to fill. The blank's line in recipes/base/ and this script must match exactly; renaming one means changing the other."
  fi
  echo "filled $field ($count blank(s))"
}

main() {
  local name='' hits outside

  while [ "$#" -gt 0 ]; do
    case $1 in
      -h | --help)
        usage
        exit 0
        ;;
      --name)
        [ "$#" -ge 2 ] || bad_usage "--name needs a value"
        name=$2
        shift 2
        ;;
      --name=*)
        name=${1#*=}
        shift
        ;;
      --stack | --stack=* | --service | --deploy | --deploy=*)
        bad_usage "${1%%=*} is gone: a new project gets the base only (spec A27). Its first build picks the stack and writes the deploy path."
        ;;
      *) bad_usage "unknown argument: $1" ;;
    esac
  done

  [ -n "$name" ] || bad_usage "--name is required"
  if ! [[ $name =~ ^[A-Za-z0-9]([A-Za-z0-9._-]*[A-Za-z0-9])?$ ]] || [ "${#name}" -gt 100 ]; then
    bad_usage "--name '$name': use letters, digits, '.', '_' and '-', starting and ending with a letter or digit (a GitHub repo name, at most 100 characters)"
  fi

  # 1. Where, and whether it's done already.
  local root
  if ! root=$(git rev-parse --show-toplevel 2>/dev/null); then
    die "not inside a git checkout. Run it at the top of a clone of the new repo, on a branch (not main) that holds the template's files: it needs git to tell what it would lose."
  fi
  cd "$root"
  if [ -f "$note" ]; then
    local was_name
    was_name=$(note_field name)
    if [ "$was_name" = "$name" ]; then
      echo "scaffold: already scaffolded ($name; see $note). Nothing to do."
      exit 0
    fi
    die "this tree was already scaffolded as $was_name (see $note). A project is scaffolded once; it won't be redone as $name."
  fi
  if ! [ -d recipes/base ]; then
    die "no recipes/base/ and no $note here: this isn't the template or a project made from it"
  fi

  # 2. Not main, and nothing to lose.
  if [ "$(git symbolic-ref --quiet --short HEAD || true)" = main ]; then
    {
      echo "scaffold: refused: this is main. In the org, main takes nothing but a merged pull"
      echo "request, so the new project goes in on a branch: git switch -c scaffold, then"
      echo "run this again; commit there, push the branch and open a pull request into main."
    } >&2
    exit 1
  fi
  local dirt
  dirt=$(git status --porcelain --ignored --untracked-files=all)
  if [ -n "$dirt" ]; then
    {
      echo "scaffold: refused: the tree has uncommitted changes or files git doesn't track,"
      echo "and the scaffold replaces everything but .git. Commit, stash or delete these first:"
      printf '%s\n' "$dirt" | head -n 20
    } >&2
    exit 1
  fi

  # 3. Build the new tree in a temp directory, and fill the name.
  work=$(mktemp -d "${TMPDIR:-/tmp}/scaffold.XXXXXX")
  trap 'rm -rf "$work"' EXIT
  new=$work/tree
  mkdir -p "$new"
  cp -pR recipes/base/. "$new/"
  fill_blank name "$name"

  # Check the result before touching the tree: the name filled everywhere,
  # and every other blank only where planning may leave it.
  hits=$(cd "$new" && { grep -rnIE "$marker_re: name$" . || true; })
  if [ -n "$hits" ]; then
    die "the name blank is still there in another form:"$'\n'"$hits"
  fi
  hits=$(cd "$new" && { grep -rnIF -e "$marker" . || true; } | sed 's|^\./||')
  outside=$(printf '%s\n' "$hits" | awk -v files="$planning_files" '
    BEGIN { n = split(files, f, " ") }
    NF { for (i = 1; i <= n; i++) if (index($0, f[i] ":") == 1) next; print }')
  if [ -n "$outside" ]; then
    die "blanks outside $planning_files, which the new project's check would fail:"$'\n'"$outside"
  fi
  cat >"$new/$note" <<EOF
# Made by project-template's scripts/scaffold.sh. While this note is here,
# running the scaffold again changes nothing. Nothing else reads it.
name: $name
date: $(date -u +%Y-%m-%d)
EOF

  # 4. Replace everything but .git, and stage it.
  find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
  if ! cp -pR "$new/." .; then
    die "copying the new tree in failed halfway. git reset --hard puts the template back."
  fi
  chmod +x scripts/check.sh
  git add -A
  git update-index --chmod=+x scripts/check.sh

  echo
  echo "scaffold: $name is laid down from recipes/base/, staged for its commit on this branch."
  echo "Blanks left for planning: $(printf '%s\n' "$hits" | grep -c . || true), in $planning_files."
  echo "Its scripts/check.sh fails until the first build writes the recipe body"
  echo "(docs/GATE.md). Pick the stack, set it up with its check in this same branch,"
  echo "then commit, push and open the pull request into main."
  echo "To undo before that commit: git reset --hard"
  exit 0
}

main "$@"
