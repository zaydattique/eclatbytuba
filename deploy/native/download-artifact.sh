#!/usr/bin/env bash
# Download one approved GitHub Actions artifact without logging credentials.
set -euo pipefail
[[ $# == 2 && $1 =~ ^[0-9]+$ ]] || { echo 'Usage: download-artifact.sh ARTIFACT_ID DESTINATION'; exit 1; }
mkdir -p "$2"
cd "$2"
TOKEN=$(printf 'protocol=https\nhost=github.com\npath=zaydattique/eclatbytuba.git\n\n' | GIT_TERMINAL_PROMPT=0 git credential fill | sed -n 's/^password=//p')
test -n "$TOKEN"
printf 'header = "Authorization: Bearer %s"\n' "$TOKEN" | curl -fsSL --retry 3 --config - "https://api.github.com/repos/zaydattique/eclatbytuba/actions/artifacts/$1/zip" -o release.zip
unset TOKEN
python3 -m zipfile -t release.zip
python3 -m zipfile -e release.zip .
if [[ -f SHA256SUMS ]]; then sha256sum -c SHA256SUMS; fi
rm -- release.zip
echo 'Artifact extracted.'
