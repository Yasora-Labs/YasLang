"""Copy a collection backup without study history or device state, for public builds.

Usage: python3 make_release_collection.py <backup.zip> <out.zip>
Item, card and deck ids and all media are unchanged; the input is only read.
"""
import json, os, re, sqlite3, sys, tempfile, zipfile

CARD_STATE = ("state", "due", "stability", "difficulty", "elapsed_days", "scheduled_days", "reps", "lapses",
              "learning_steps", "last_review", "suspended", "buried_until", "sched_state", "sync_reset", "sync_due", "sync_due_at")
PRIVATE_TABLES = ("reviews", "attempts", "notifications", "activity_log", "agent_conversations", "agent_messages", "agent_kv",
                  "plugin_kv", "plugin_events", "local_folders", "local_marks", "local_order", "local_home_visits",
                  "local_home_spread_undo")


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
    db = sqlite3.connect(path, isolation_level=None)
    db.execute("PRAGMA secure_delete=ON")
    tables = {r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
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
    for table in PRIVATE_TABLES:
        if table in tables:
            db.execute(f"DELETE FROM {table}")
    for table in sorted(t for t in tables if t.startswith("sync_")):
        db.execute(f"DROP TABLE {table}")
    highlight(db)
    db.execute("VACUUM")
    assert ids() == before, "card ids changed"
    assert db.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
    assert not db.execute("SELECT 1 FROM cards WHERE state<>0 OR reps<>0 OR last_review IS NOT NULL").fetchone(), "study state left"
    db.close()


def main(source, target):
    assert not os.path.exists(target), f"{target} exists"
    with tempfile.TemporaryDirectory() as tmp:
        with zipfile.ZipFile(source) as z:
            names = z.namelist()
            z.extractall(tmp)
        scrub(os.path.join(tmp, "etude.db"))
        with zipfile.ZipFile(target, "w") as out:
            for name in names:
                out.write(os.path.join(tmp, name), name, zipfile.ZIP_DEFLATED)
    print(f"{target}: {os.path.getsize(target)} bytes, {len(names)} entries")


if __name__ == "__main__":
    main(*sys.argv[1:])
