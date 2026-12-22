"""Copy a collection backup for public builds, keeping only what is named here.

Usage: python3 make_release_collection.py <backup.zip> <out.zip>
Item, card and deck ids and all referenced media are unchanged; the input is only read.
A table this script does not know stops the run, so new private data is never shipped by default.
"""
import json, os, re, sqlite3, sys, tempfile, zipfile

CONTENT = {"decks", "presets", "types", "schedulers", "type_folders", "type_placement", "type_assets", "tag_meta",
           "items", "item_tags", "cards"}
# Kept, but filtered row by row below.
FILTERED = {"meta", "settings", "plugins", "calendars", "sqlite_sequence", "sqlite_stat1", "sqlite_stat4"}
EMPTIED = {"reviews", "attempts", "notifications", "activity_log", "agent_conversations", "agent_messages", "agent_kv",
           "plugin_kv", "plugin_events", "local_folders", "local_marks", "local_order", "local_home_visits",
           "local_home_spread_undo", "calendar_events", "calendar_feed_events", "courses", "course_progress",
           "notes", "note_links"}
SETTINGS = {"dayStartHour", "learnAheadMinutes", "newPerDay", "reviewsPerDay", "desiredRetention", "learningSteps",
            "relearningSteps", "newOrder", "reviewOrder", "newMix", "burySiblings", "buryReviewSiblings",
            "newCardsIgnoreReviewLimit", "leechThreshold", "leechAction", "maxAnswerSeconds", "audioAutoplay",
            "showButtonIntervals", "showRemainingCount", "showCardTimer", "spaceAnswersCard", "audioInterruptOnAnswer",
            "minimalReviewChrome", "reduceMotion", "theme", "accent", "onboarding"}
META = re.compile(r"fresh_install|schema_version|item_index|default_plugin:.+")
PLUGINS = ("interface-studio", "reza-study-home-fixed")
CARD_STATE = ("state", "due", "stability", "difficulty", "elapsed_days", "scheduled_days", "reps", "lapses",
              "learning_steps", "last_review", "suspended", "buried_until", "sched_state", "sync_reset", "sync_due", "sync_due_at")


def check(ok, message):
    if not ok:
        raise SystemExit(f"refusing to build: {message}")


def highlight(db):
    """Mark the target in a first example that contains it word for word but was left unmarked."""
    done = 0
    for item_id, raw in db.execute("SELECT id, fields FROM items WHERE type IN ('anki-reza-rich-de-v2','anki-reza-rich-en-v2')").fetchall():
        fields = json.loads(raw)
        key = "Example1DE" if fields.get("ID", "").startswith("DE-") else "Example1EN"
        example, target = fields.get(key, ""), re.sub(r"<[^>]+>", "", fields.get("Target", "")).strip()
        if not target or "<" in example:
            continue
        marked, found = re.subn(rf"(?<!\w){re.escape(target)}(?!\w)", r'<span class="term">\g<0></span>', example, count=1, flags=re.I)
        if found:
            fields[key] = marked
            db.execute("UPDATE items SET fields=? WHERE id=?", (json.dumps(fields, ensure_ascii=False, separators=(",", ":")), item_id))
            done += 1
    print(f"highlighted {done} first examples")


def scrub(path):
    """Clean the database in place and return the text in which media may be named."""
    db = sqlite3.connect(path, isolation_level=None)
    db.execute("PRAGMA secure_delete=ON")
    tables = {r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    sync = {t for t in tables if t.startswith("sync_")}
    unknown = tables - CONTENT - FILTERED - EMPTIED - sync
    check(not unknown, f"unknown tables {sorted(unknown)}")
    ids = lambda: db.execute("SELECT id, item_id FROM cards ORDER BY id").fetchall()
    before = ids()
    # Stop the sync triggers from logging the cleanup, then drop every sync table: a new collection has none.
    for (name,) in db.execute("SELECT name FROM sqlite_master WHERE type='trigger' AND name LIKE 'sync!_%' ESCAPE '!'").fetchall():
        db.execute(f'DROP TRIGGER "{name}"')
    # Each reviewed card goes back to how it was before its first review.
    for card_id, saved in db.execute("SELECT card_id, card_before FROM reviews WHERE id IN (SELECT MIN(id) FROM reviews GROUP BY card_id)").fetchall():
        old = json.loads(saved)
        columns = [c for c in CARD_STATE if c in old]
        db.execute(f"UPDATE cards SET {','.join(c + '=?' for c in columns)} WHERE id=?", [old[c] for c in columns] + [card_id])
    for table in EMPTIED & tables:
        db.execute(f"DELETE FROM {table}")
    for table in sorted(sync):
        db.execute(f"DROP TABLE {table}")
    for (key,) in db.execute("SELECT key FROM meta").fetchall():
        if not META.fullmatch(key):
            db.execute("DELETE FROM meta WHERE key=?", (key,))
    for key, raw in db.execute("SELECT key, value FROM settings").fetchall():
        check(key == "settings", f"unknown settings row {key!r}")
        kept = {k: v for k, v in json.loads(raw).items() if k in SETTINGS}
        db.execute("UPDATE settings SET value=? WHERE key=?", (json.dumps(kept), key))
    db.execute(f"DELETE FROM plugins WHERE id NOT IN ({','.join('?' * len(PLUGINS))})", PLUGINS)
    db.execute("DELETE FROM calendars WHERE source<>'local' OR coalesce(source_url,'')<>''")
    highlight(db)
    db.execute("VACUUM")
    check(ids() == before, "card ids changed")
    check(db.execute("PRAGMA integrity_check").fetchone()[0] == "ok", "database damaged")
    check(not db.execute("SELECT 1 FROM cards WHERE state<>0 OR reps<>0 OR last_review IS NOT NULL").fetchone(), "study state left")
    for table in EMPTIED & tables:
        check(not db.execute(f"SELECT 1 FROM {table}").fetchone(), f"{table} not empty")
    named = "".join(str(v) for t in CONTENT & tables for row in db.execute(f"SELECT * FROM {t}") for v in row)
    db.close()
    return named


def main(source, target):
    check(not os.path.exists(target), f"{target} exists")
    with tempfile.TemporaryDirectory() as tmp:
        with zipfile.ZipFile(source) as z:
            names = z.namelist()
            z.extractall(tmp)
        named = scrub(os.path.join(tmp, "etude.db"))
        keep = []
        for name in names:
            if name in ("etude.db", "etude-backup.json") or name.endswith("/"):
                keep.append(name)
            elif name.startswith("media/") and os.path.basename(name) in named:
                keep.append(name)
        with zipfile.ZipFile(target, "w") as out:
            for name in keep:
                out.write(os.path.join(tmp, name), name, zipfile.ZIP_DEFLATED)
    print(f"{target}: {os.path.getsize(target)} bytes, {len(keep)} entries, {len(names) - len(keep)} left out")


if __name__ == "__main__":
    main(*sys.argv[1:])
