#!/usr/bin/env bash
# Runs every active test. Used before deployment; run locally with: bash tests/run-all.sh
# Needs: npm install, the playwright package with Chromium, and Python 3 for the local web server.
cd "$(dirname "$0")/.." || exit 1
python3 -m http.server 4173 >/dev/null 2>&1 &
server=$!
trap 'kill $server 2>/dev/null' EXIT
sleep 2
failed=()
run() {
  # One retry, so that a single slow page load does not block a release.
  timeout 180 node "$@" >test-output.log 2>&1 && return
  echo "RETRY $*"
  timeout 180 node "$@" >test-output.log 2>&1 && return
  echo "FAIL $*"; tail -n 30 test-output.log
  failed+=("$*")
}
count=0
while IFS= read -r test; do
  count=$((count+1))
  case "$test" in
    *.test.cjs) run --test "$test" ;;
    *) run "$test" ;;
  esac
done < <(find tests -type f \( -name '*.js' -o -name '*.cjs' \) ! -path 'tests/archived*' | sort)
rm -f test-output.log
echo "$((count-${#failed[@]})) of $count test files passed"
[ ${#failed[@]} -eq 0 ]
