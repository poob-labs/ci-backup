#!/usr/bin/env bash
# The test of the root scripts/check.sh --install's actionlint part. The
# org's shared check.yml sets up no Go, so --install has to get actionlint
# without it: the release's own binary, checked against the SHA-256 pinned
# in scripts/check.sh. Each case runs a copy of scripts/check.sh --install
# into an empty cache folder, with stand-ins for shellcheck and
# check-jsonschema (so it installs neither) and for go (which fails, and
# notes that it was called):
#
# - the pinned binary for this machine downloads, its checksum matches, it
#   runs and says its version, and go is never called; a second run says
#   it's already installed
# - with the pinned checksums changed, the download is refused: it says the
#   checksum doesn't match and leaves no actionlint and no download behind
# - on a platform with no pinned binary, it builds actionlint with Go (here
#   the stand-in, so it fails), and with no Go at all it says Go is needed
#
# The first two need the network (github.com's release downloads):
# SCAFFOLD_TEST_OFFLINE=1 leaves them out.
#
#   test/install_test.sh
set -euo pipefail

repo=$(cd "$(dirname "$0")/.." && pwd)
version=$(sed -n 's/^actionlint_version=//p' "$repo/scripts/check.sh")
cj_version=$(sed -n 's/^check_jsonschema_version=//p' "$repo/scripts/check.sh")

tmp=$(mktemp -d "${TMPDIR:-/tmp}/install-test.XXXXXX")
trap 'rm -rf "$tmp"' EXIT

passed=0
failed=0
out=''
status=0

ok() {
  passed=$((passed + 1))
  echo "ok    $*"
}

not_ok() {
  failed=$((failed + 1))
  echo "FAIL  $*"
}

indent() { sed 's/^/      /'; }

expect() {
  local what=$1
  shift
  if "$@"; then ok "$what"; else not_ok "$what"; fi
}

# expect_result WHAT CODE TEXT: the last install exited CODE and said TEXT.
expect_result() {
  local what=$1 code=$2 text=$3
  if [ "$status" -eq "$code" ] && grep -qF -e "$text" <<<"$out"; then
    ok "$what"
  else
    not_ok "$what: wanted exit $code and \"$text\", got exit $status:"
    printf '%s\n' "$out" | tail -n 15 | indent
  fi
}

# Stand-ins, first on PATH: shellcheck and go, and a uname that names a
# platform with no pinned binary when UNAME_S and UNAME_M say so.
stubs=$tmp/stubs
mkdir -p "$stubs"
printf '#!/bin/sh\necho "ShellCheck stand-in"\n' >"$stubs/shellcheck"
cat >"$stubs/go" <<EOF
#!/bin/sh
echo "go \$*" >>"$tmp/go.log"
echo "go stand-in: not building anything" >&2
exit 1
EOF
real_uname=$(command -v uname)
cat >"$stubs/uname" <<EOF
#!/bin/sh
case \$1 in
  -s) if [ -n "\${UNAME_S:-}" ]; then echo "\$UNAME_S"; exit 0; fi ;;
  -m) if [ -n "\${UNAME_M:-}" ]; then echo "\$UNAME_M"; exit 0; fi ;;
esac
exec "$real_uname" "\$@"
EOF
chmod +x "$stubs"/*

# A PATH with every command this one has, except go, and the stand-ins but
# go's.
nogo=$tmp/nogo
mkdir -p "$nogo" "$tmp/stubs-nogo"
cp -p "$stubs/shellcheck" "$stubs/uname" "$tmp/stubs-nogo/"
IFS=: read -r -a dirs <<<"$PATH"
for dir in "${dirs[@]}"; do
  [ -d "$dir" ] || continue
  for cmd in "$dir"/*; do
    name=${cmd##*/}
    if [ "$name" != go ] && [ -x "$cmd" ] && [ ! -e "$nogo/$name" ]; then
      ln -s "$cmd" "$nogo/$name"
    fi
  done
done

# setup NAME [EDIT]: a copy of scripts/check.sh (EDIT, a sed expression,
# applied to it) and an empty cache folder, but for a stand-in
# check-jsonschema that counts as installed. Sets $case_dir and $bin.
setup() {
  local cj
  case_dir=$tmp/$1
  mkdir -p "$case_dir/repo/scripts"
  if [ -n "${2:-}" ]; then
    sed "$2" "$repo/scripts/check.sh" >"$case_dir/repo/scripts/check.sh"
  else
    cp "$repo/scripts/check.sh" "$case_dir/repo/scripts/check.sh"
  fi
  cj=$case_dir/cache/project-template/check-jsonschema-$cj_version
  mkdir -p "$cj/bin"
  printf '#!/bin/sh\n' >"$cj/bin/check-jsonschema"
  chmod +x "$cj/bin/check-jsonschema"
  touch "$cj/.installed"
  bin=$case_dir/cache/project-template/actionlint-$version/actionlint
  rm -f "$tmp/go.log"
}

# install [ENV=VALUE...]: the copy's --install, with the stand-ins first on
# PATH; sets $out and $status.
install() {
  status=0
  out=$(env XDG_CACHE_HOME="$case_dir/cache" PATH="$stubs:$PATH" "$@" \
    bash "$case_dir/repo/scripts/check.sh" --install 2>&1) || status=$?
}

# No download left behind in the cache folder.
no_leftovers() {
  test -z "$(find "$case_dir/cache/project-template" -maxdepth 1 -name '.actionlint.*')"
}

echo "== actionlint $version without Go"
if [ "${SCAFFOLD_TEST_OFFLINE:-}" = 1 ]; then
  echo "--    SCAFFOLD_TEST_OFFLINE=1: the download cases didn't run (they need the network)"
else
  setup release
  install
  expect_result "--install gets the release binary and checks it" 0 "checksum matched"
  expect "... which runs and says $version" \
    test "$("$bin" -version 2>/dev/null | head -n 1)" = "$version"
  expect "... without calling go" test ! -e "$tmp/go.log"
  expect "... leaving no download behind" no_leftovers
  install
  expect_result "a second --install says it's already installed" 0 "actionlint $version is already installed"

  setup tampered 's/[0-9a-f]\{64\}/0000000000000000000000000000000000000000000000000000000000000000/'
  install
  expect_result "with the pinned checksums changed, --install refuses the download" 1 "checksum doesn't match"
  expect "... and installs no actionlint" test ! -e "$bin"
  expect "... leaving no download behind" no_leftovers
fi

setup other-platform
install UNAME_S=Plan9 UNAME_M=mips
expect_result "on a platform with no pinned binary, it builds with Go" 1 \
  "no pinned release binary for plan9_mips; building it with Go"
expect "... asking go for actionlint v$version" \
  grep -qxF "go install github.com/rhysd/actionlint/cmd/actionlint@v$version" "$tmp/go.log"

setup no-go
status=0
out=$(env XDG_CACHE_HOME="$case_dir/cache" PATH="$tmp/stubs-nogo:$nogo" UNAME_S=Plan9 UNAME_M=mips \
  bash "$case_dir/repo/scripts/check.sh" --install 2>&1) || status=$?
expect_result "... and with no Go at all, it says Go is needed" 1 "Go isn't installed"
expect "... and installs no actionlint" test ! -e "$bin"

echo
echo "install test: $passed passed, $failed failed"
[ "$failed" -eq 0 ]
