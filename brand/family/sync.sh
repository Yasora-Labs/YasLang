#!/bin/sh
# Run after changing a mark: copies each product's logo into its repository and commits it there. Never pushes.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
root="$HOME/Developer/YasoraLabs"
for pair in apps/YasForma:yasforma apps/YasGuard:yasguard apps/YasCareer:yascareer web/yasora-labs/website:yasora-labs web/yasora-labs/github-profile:yasora-labs; do
  repo="$root/${pair%%:*}"; id=${pair#*:}
  [ -d "$repo/.git" ] || continue
  mkdir -p "$repo/assets" && cp "$here/$id.svg" "$repo/assets/icon.svg"
  git -C "$repo" add assets/icon.svg
  git -C "$repo" diff --cached --quiet -- assets/icon.svg || git -C "$repo" commit -qm "Use the shared Yasora Labs logo" -- assets/icon.svg
done
# The "Web" project folder is not a repository, so its mark is only copied.
mkdir -p "$root/web/assets" && cp "$here/yasora-labs.svg" "$root/web/assets/icon.svg"
