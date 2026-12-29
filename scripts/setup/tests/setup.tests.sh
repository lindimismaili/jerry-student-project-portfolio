#!/bin/bash
# Run with bash scripts/setup/tests/setup.tests.sh. All pushes stay local.
set -euo pipefail
cd "$(dirname "$0")/../../.."
[[ -z ${GIT_DIR:-}${GIT_WORK_TREE:-}${GIT_INDEX_FILE:-} ]]
export GIT_ALLOW_PROTOCOL=file GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
had_temp=false
if [[ -d .temp ]]; then had_temp=true; fi
mkdir -p .temp
scratch=$(mktemp -d "$PWD/.temp/setup.XXXXXXXX")
trap 'rm -rf "$scratch"; if ! $had_temp; then rmdir .temp 2>/dev/null || true; fi' EXIT
project="$scratch/My Portfolio"
mkdir -p "$project/site" "$project/scripts/setup"
cp scripts/setup/setup.sh "$project/scripts/setup/"
cp README.md "$project/"
touch "$project/site/index.html"
git init --bare -b main "$scratch/remote.git"

gh() {
    echo "$*" >> "$scratch/events"
    case "$1 ${2:-}" in
        --version*) echo 'test gh' ;;
        'auth status') return 1 ;;
        'auth login') return 0 ;;
        'api user') echo student ;;
        'repo create')
            [[ $* == 'repo create student/My-Art --public' ]] || return 1
            [[ ! -f $scratch/taken ]] || return 1
            git config --local "url.$scratch/remote.git.insteadOf" https://github.com/student/My-Art.git ;;
        'repo view') printf 'student/My-Art\nPUBLIC\n' ;;
        'api repos/student/My-Art/pages')
            git --git-dir="$scratch/remote.git" show-ref --quiet --verify refs/heads/main || return 1
            printf 'workflow\nhttps://student.github.io/My-Art/\n' ;;
        *) return 1 ;;
    esac
}
open() { echo "open $1" >> "$scratch/events"; }
curl() { echo 200; }
export -f gh open curl
export scratch

run_setup() {
    printf '%s' "$1" | bash "$project/scripts/setup/setup.sh" > "$scratch/output" 2>&1
}
run_setup $'Student Name\nbad\na@host..com\na@host.com\n../bad\nMy-Art\nn\n' || { cat "$scratch/output"; exit 1; }
[[ $(git -C "$project" config user.email) == a@host.com ]]
! grep -q 'repo create' "$scratch/events" || exit 1
touch "$scratch/taken"
if run_setup $'\n\nMy-Art\ny\n'; then exit 1; fi
[[ -z $(git -C "$project" ls-files) ]]
rm "$scratch/taken"
run_setup $'\n\nMy-Art\ny\n\n\n' || { cat "$scratch/output"; exit 1; }
[[ $(git --git-dir="$scratch/remote.git" rev-list --count main) == 2 ]]
[[ $(git -C "$project" diff --name-only HEAD~ HEAD) == README.md ]]
[[ -z $(git -C "$project" status --porcelain) ]]
grep -Fq 'https://student.github.io/My-Art/editor/' "$project/README.md"
[[ $(grep -c '^api repos/' "$scratch/events") == 2 ]]
grep -q '^open https://github.com/settings/personal-access-tokens/new?.*target_name=student.*contents=write' "$scratch/events"
grep -Fxq 'open https://student.github.io/My-Art/' "$scratch/events"
printf 'https://yourgithubusername.github.io/your-github-repo/\n' > "$project/README.md"
if run_setup ''; then exit 1; fi
grep -q 'already has Git work' "$scratch/output"
echo 'Setup tests passed.'
