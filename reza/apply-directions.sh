#!/bin/sh
# Keep "Recognition" (t0) only: German deck = DE front/EN back, English deck = EN front/DE back.
# Suspends the duplicate reverse cards (t1). Nothing is deleted; undo with `etude card unsuspend`.
# Usage: ETUDE_HOME=<collection dir> sh apply-directions.sh
set -e
: "${ETUDE_HOME:?set ETUDE_HOME to the collection to change}"
export ETUDE_DB="$ETUDE_HOME/etude.db"
CLI="${ETUDE_SRC:-$HOME/Downloads/Reza-Etude-TtLQTm}/src/cli/main.ts"
sqlite3 -readonly "$ETUDE_DB" "select c.id from cards c join items i on i.id=c.item_id where i.type like 'anki-reza-rich-%' and c.face='t1' and c.suspended=0" | node "$CLI" card suspend -
