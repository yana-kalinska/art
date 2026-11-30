#!/usr/bin/env bash
set -euo pipefail

repo=$(git rev-parse --show-toplevel)
destination=${1:-"$repo/site-preview"}
cocktail_ref=${2:-sillage-cocktail-bar}
floral_ref=${3:-still-and-stem}
staging=$(mktemp -d)
trap 'rm -rf -- "$staging"' EXIT

if [[ -e "$destination" || -L "$destination" ]]; then
  printf 'Choose a new output directory. This path already exists: %s\n' "$destination" >&2
  exit 1
fi

cp "$repo/index.html" "$repo/projects.css" "$staging/"
git -C "$repo" archive "$cocktail_ref" projects/sillage | tar -x -C "$staging"
git -C "$repo" archive "$floral_ref" projects/still-and-stem | tar -x -C "$staging"
mkdir "$destination"
cp -R "$staging/." "$destination/"
printf 'Open %s/index.html\n' "$destination"
