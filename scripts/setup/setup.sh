#!/bin/bash
# From the extracted portfolio folder, run bash scripts/setup/setup.sh.
set -euo pipefail
export GH_HOST=github.com
export LC_ALL=C
unset CDPATH
cd "$(dirname "$0")/../.."

fail() {
    printf '%s\n' "$*" >&2
    exit 1
}

ask() {
    printf '%s ' "$1"
    IFS= read -r reply || fail 'Setup stopped because input ended.'
}

confirm() {
    while true; do
        ask "$1 (Y/n, Enter = yes)"
        case "$reply" in
            ''|y|Y) return 0 ;;
            n|N) return 1 ;;
        esac
    done
}

check_tool() {
    if ! command -v "$1" >/dev/null || ! "$1" --version; then
        if [[ $1 == git ]]; then
            fail 'Install Apple Command Line Tools with xcode-select --install, then restart setup.'
        fi
        command -v brew >/dev/null || fail 'Install GitHub CLI as described in docs/SETUP.md under macOS Terminal, then restart setup.'
        confirm 'Install GitHub CLI (gh) on this Mac with Homebrew?' || exit 0
        brew install gh
        gh --version
    fi
}

read_identity() {
    local field=$1 label=$2 pattern=$3 current prompt="Author $2"
    current=$(git config --get "user.$field") || [[ $? == 1 ]] || fail "Cannot read Git user.$field."
    if [[ -n $current ]]; then
        printf 'Current %s: %s\n' "$label" "$current"
        if [[ $current =~ $pattern ]]; then
            prompt="$prompt (press Enter to keep)"
        else
            echo 'Please replace the invalid saved value.'
            current=''
        fi
    fi
    while true; do
        ask "$prompt"
        if [[ -z $reply && -n $current ]]; then
            reply=$current
            return
        fi
        if [[ $reply =~ $pattern && $reply =~ [^[:space:]] ]]; then
            git config --local "user.$field" "$reply"
            return
        fi
        echo "Enter a valid author $field."
    done
}

connect_github() {
    local status
    if ! status=$(gh auth status --active --hostname github.com); then
        echo 'Follow the GitHub browser sign-in instructions, then return here.'
        gh auth login --hostname github.com --git-protocol https --web --scopes workflow
    elif [[ $status == *'Token scopes:'* && $status != *workflow* ]]; then
        gh auth refresh --hostname github.com --scopes workflow
    fi
    login=$(gh api user --jq .login)
    [[ $login =~ ^[a-zA-Z0-9-]+$ ]] || fail 'Could not verify your GitHub account.'
    echo "Signed in to GitHub as $login."
}

enable_pages() {
    local result
    result=$(gh api "repos/$repo/pages" --method POST -f build_type=workflow --jq '.build_type, .html_url') || return 1
    [[ $result == workflow$'\n'https://* ]] || return 1
    pages_url=${result#*$'\n'}
}

open_token_form() {
    local form="https://github.com/settings/personal-access-tokens/new?name=portfolio-editor-token&target_name=$login&expires_in=none&contents=write"
    echo "Under Repository access, choose 'Only select repositories' and select only $name."
    echo "Click 'Generate token' and confirm. Save the token in a password manager."
    echo 'You need it each time you publish in the editor. Never paste it here or save it in the project.'
    while true; do
        ask 'Press Enter to generate the token link.'
        [[ -z $reply ]] && break
    done
    echo "$form"
    open "$form" || echo 'Open the link above in your browser.'
}

visit_pages() {
    local deadline code
    echo "$pages_url"
    confirm 'Visit your GitHub Pages site?' || return 0
    echo 'Waiting up to two minutes for the portfolio to go live...'
    deadline=$((SECONDS + 120))
    while (( SECONDS < deadline )); do
        if code=$(curl -sIL --max-time 5 -o /dev/null -w '%{http_code}' "$pages_url") && [[ $code == 200 ]]; then
            open "$pages_url" || echo "Open $pages_url in your browser."
            return
        fi
        sleep 5
    done
    echo "Check the deployment and try $pages_url later."
}

[[ -f README.md && ! -L README.md && -f site/index.html ]] || fail 'Use a fresh portfolio ZIP.'
[[ -z ${GIT_DIR:-}${GIT_WORK_TREE:-}${GIT_INDEX_FILE:-} ]] || fail 'Open a terminal without Git directory or index overrides.'
check_tool git
original=$(git hash-object README.md)
# ZIPs may contain either the template links or the published portfolio links.
source_path='yourgithubusername.github.io/your-github-repo/'
if ! grep -Fq "$source_path" README.md; then
    source_path=$(sed -nE 's@^\| \*\*Main Portfolio\*\*.*\(https://([a-zA-Z0-9-]+\.github\.io/[a-zA-Z0-9_.-]+/)\).*@\1@p' README.md)
    [[ -n $source_path ]] && grep -Fq "https://${source_path}editor/" README.md || fail 'Use a fresh portfolio ZIP with the original README links.'
fi

existing='This folder already has Git work. Use a fresh ZIP to avoid changing it.'
if [[ -e .git || -L .git ]]; then
    [[ -d .git && ! -L .git ]] || fail "$existing"
    history=$(git rev-list --all --max-count=1)
    remotes=$(git remote)
    tracked=$(git ls-files)
    branch=$(git symbolic-ref HEAD)
    [[ -z $history$remotes$tracked && $branch == refs/heads/main ]] || fail "$existing"
else
    git init -b main
fi

echo 'Your commit name and email will be public. For privacy, use the no-reply address from https://github.com/settings/emails'
read_identity name Name '^[^<>"]+$'
author=$reply
read_identity email Email '^[^@.[:space:]<>"]+(\.[^@.[:space:]<>"]+)*@([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]+$'
email=$reply
check_tool gh
connect_github
while true; do
    ask 'New repository name (1-100 letters, numbers, dots, hyphens or underscores)'
    if [[ $reply =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,99}$ && ! $reply =~ \.[gG][iI][tT]$ ]]; then
        name=$reply
        break
    fi
done
repo="$login/$name"
url="https://github.com/$repo"
echo 'Review every file below, including contact details in site/catalog.js, uploads and your resume.'
git status --short --untracked-files=all
echo "These files and both commits will be PUBLIC at $url."
confirm "Create this public repository, upload as $author <$email> and publish on GitHub Pages?" || exit 0

# Reserve and verify the repository before staging anything.
gh repo create "$repo" --public
created=$(gh repo view "$repo" --json nameWithOwner,visibility --jq '.nameWithOwner, .visibility')
[[ $created == "$repo"$'\n'PUBLIC ]] || fail 'Could not verify the new public repository. No files uploaded.'
git add --all
git commit -m 'init: Initialize repository.'
git remote add origin "$url.git"

[[ $(git hash-object README.md) == "$original" ]] || fail 'README changed during setup. Review it before continuing.'
escaped=${source_path//./\\.}
sed -E -e "s@$escaped@$login.github.io/$name/@g" -e '/^Hosting your own copy\? Replace /d' README.md > .git/README.tmp
mv .git/README.tmp README.md
git add -- README.md
git commit -m 'setup-script: Update README.md to latest username and repository names'

# Try before the first push, then retry if Pages needed a default branch.
pages_url=''
enable_pages || true
git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push -u origin main
if [[ -n $pages_url ]] || enable_pages; then
    echo "Uploaded both commits. Check the deployment at $url/actions"
else
    echo "Both commits uploaded. Check $url/settings/pages and follow step 4 in docs/SETUP.md."
fi
open_token_form
if [[ -n $pages_url ]]; then visit_pages; fi
