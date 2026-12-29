#!/bin/bash
# Run with Bash and unzip from any directory in a project checkout.
set -euo pipefail
unset CDPATH
cd "$(dirname "$0")/../../.."
archive=portfolio-project.zip

git check-ignore -q "$archive"
git check-ignore -q nested/example.ZIP
for pass in 1 2; do
    bash scripts/package/package.sh
    unzip -tq "$archive"
    entries=$(unzip -Z1 "$archive")
    if grep -Ei '(^|/)(\.git|\.env(\.[^/]*)?|[^/]*\.zip)(/|$)|^(originals|\.temp|output|playwright)/' <<< "$entries"; then
        echo 'Unexpected private or generated content in ZIP.' >&2
        exit 1
    fi
    for path in README.md .gitignore .github/workflows/pages.yml site/index.html \
        scripts/setup/setup.sh scripts/setup/setup.ps1 scripts/package/package.sh \
        scripts/package/package.ps1 CLAUDE.md; do
        unzip -p "$archive" "$path" | cmp - "$path"
    done
done
