#!/bin/bash
# Run from a Git checkout with zip or bsdtar installed.
set -euo pipefail
unset CDPATH
cd "$(dirname "$0")/../.."
output=portfolio-project.zip
[[ -d .git || -f .git ]] || { echo 'Run this script in a Git checkout.' >&2; exit 1; }
[[ ! -d $output ]] || { echo "$output is a directory." >&2; exit 1; }

created_temp=false
if [[ ! -d .temp ]]; then
    mkdir .temp
    created_temp=true
fi
work=$(mktemp -d .temp/package.XXXXXXXX)
cleanup() {
    rm -f "$work/files" "$work/$output"
    rmdir "$work"
    if $created_temp; then rmdir .temp 2>/dev/null || true; fi
}
trap cleanup EXIT

# Read the working tree, including new files and excluding local-only content.
git ls-files --cached --others --exclude-standard -z |
    while IFS= read -r -d '' path; do
        case "${path##*/}" in
            .env|.env.*|*.[zZ][iI][pP]) continue ;;
        esac
        [[ -f $path ]] || continue
        # Flatten the repository's documentation link for Windows extraction.
        # Never follow arbitrary links into private files outside the project.
        if [[ -L $path ]]; then
            [[ $path == CLAUDE.md && $(readlink "$path") == AGENTS.md && ! -L AGENTS.md ]] || continue
        fi
        printf '%s\0' "$path"
    done > "$work/files"
[[ -s $work/files ]] || { echo 'No project files to package.' >&2; exit 1; }

if command -v zip >/dev/null; then
    xargs -0 zip -q "$work/$output" -- < "$work/files"
else
    # Git Bash ships GNU tar. Windows provides bsdtar with ZIP support.
    archiver=tar
    if [[ -n ${WINDIR:-} ]]; then
        archiver="$(cygpath -u "$WINDIR")/System32/tar.exe"
    elif command -v bsdtar >/dev/null; then
        archiver=bsdtar
    fi
    "$archiver" -cLf "$work/$output" --format zip --null -T "$work/files"
fi

mv -f "$work/$output" "$output"
echo "Created $PWD/$output"
