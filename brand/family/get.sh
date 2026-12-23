#!/bin/sh
# Puts a product's newest mark where a build needs it: sh get.sh <id> <destination.svg> [mark]
# Reads the shared folder on this Mac, else the public repository (CI and other computers).
set -eu
file="$1${3:+-mark}.svg"
local_copy="$HOME/Developer/YasoraLabs/shared/brand/$file"
if [ -f "$local_copy" ]; then cp "$local_copy" "$2"
else curl -fsSL "https://raw.githubusercontent.com/Yasora-Labs/YasMemora/main/brand/family/$file" -o "$2.tmp" && grep -q "<svg" "$2.tmp" && mv "$2.tmp" "$2"
fi
