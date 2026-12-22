// Learning Packages: what can be installed, what already is, and how much room it takes.
import { useEffect, useRef, useState } from "react";
import { Check, Download, FileUp, HardDrive, Pause, Play, RotateCw, ShieldCheck, Volume2, X } from "lucide-react";
import { AnkiImportButton } from "@/components/anki-import-button";
import { api } from "@/lib/api";
import { navigate } from "@/lib/router";
import { APP_VERSION, compareVersions, discard, download, manifest, unpack, PACKAGES_URL, type Package, type PackFile } from "./packages";
import { useText } from "./strings";

// This screen's own words, kept with it so they load only when it opens.
const WORDS = {
  offline: ["No connection", "Keine Verbindung", "اتصال برقرار نیست"],
  units: ["learning units", "Lerneinheiten", "واحد آموزشی"],
  withAudio: ["Include German audio", "Deutsches Audio mitladen", "همراه با صدای آلمانی"],
  addAudio: ["Add audio", "Audio hinzufügen", "افزودن صدا"],
  install: ["Install", "Installieren", "نصب"],
  update: ["Update", "Aktualisieren", "به‌روزرسانی"],
  installed: ["Installed", "Installiert", "نصب شده"],
  installing: ["Installing", "Wird installiert", "در حال نصب"],
  pause: ["Pause", "Anhalten", "توقف"],
  resume: ["Resume", "Fortsetzen", "ادامه"],
  retry: ["Try again", "Erneut versuchen", "تلاش دوباره"],
  cancel: ["Cancel", "Abbrechen", "لغو"],
  appTooOld: ["Update the app first", "Erst die App aktualisieren", "اول برنامه را به‌روز کنید"],
  storage: ["Storage and backup", "Speicher und Sicherung", "فضا و پشتیبان"],
  used: ["used", "belegt", "استفاده شده"],
  free: ["free", "frei", "خالی"],
  keep: ["Keep downloads on this device", "Downloads auf diesem Gerät behalten", "نگه‌داشتن دانلودها روی این دستگاه"],
  kept: ["Protected from automatic cleanup", "Vor automatischem Löschen geschützt", "در برابر پاک‌سازی خودکار محافظت شده"],
  backup: ["Back up in Settings", "In den Einstellungen sichern", "پشتیبان‌گیری در تنظیمات"],
  importFile: ["Import an Anki file", "Anki-Datei importieren", "وارد کردن فایل Anki"],
  soon: ["Coming soon", "Demnächst", "به‌زودی"],
} as const;

const RECORD = "yasmemora.packages";
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
type Record_ = { [id: string]: { version: string; audio: boolean } };
const recorded = (): Record_ => JSON.parse(localStorage.getItem(RECORD) ?? "{}");

interface Job { id: string; done: number; total: number; state: "loading" | "paused" | "installing" | "failed"; error?: string }

export function MemoraPackages() {
  const { m: common, n, dir, lang } = useText();
  const m = (key: keyof typeof WORDS | Parameters<typeof common>[0]) => (key in WORDS ? WORDS[key as keyof typeof WORDS][lang === "de" ? 1 : lang === "fa" ? 2 : 0] : common(key as Parameters<typeof common>[0]));
  const [list, setList] = useState<Package[] | null>(null);
  const [decks, setDecks] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [audio, setAudio] = useState(true);
  const [job, setJob] = useState<Job | null>(null);
  const [space, setSpace] = useState<{ used: number; free: number; kept: boolean } | null>(null);
  const abort = useRef<AbortController | null>(null);

  const refresh = async () => {
    setDecks((await api.decks()).filter((d) => d.cards > 0).map((d) => d.name));
    const estimate = await navigator.storage?.estimate?.();
    if (estimate) setSpace({ used: estimate.usage ?? 0, free: (estimate.quota ?? 0) - (estimate.usage ?? 0), kept: (await navigator.storage.persisted?.()) ?? false });
  };
  const load = () => {
    setFailed(false);
    // A test build can point at another list; the page's security policy still limits where it may be.
    manifest(localStorage.getItem("yasmemora.packagesUrl") ?? PACKAGES_URL).then(setList, () => setFailed(true));
  };
  useEffect(() => {
    load();
    void refresh();
    return () => abort.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const size = (bytes: number) => `${n(Math.round(bytes / 104_857.6) / 10)} MB`;
  /** What is installed: our record, or for a collection that came with its cards, the deck itself. */
  const installed = (p: Package) => (decks.includes(p.deck) ? (recorded()[p.id] ?? { version: "3.0.0", audio: true }) : null);

  async function install(p: Package, withAudio: boolean) {
    const files: PackFile[] = [...(installed(p)?.version === p.version ? [] : [p]), ...(withAudio && p.audio ? [p.audio] : [])];
    const total = files.reduce((s, f) => s + f.size, 0);
    const controller = (abort.current = new AbortController());
    setJob({ id: p.id, done: 0, total, state: "loading" });
    try {
      const parts = await caches.open("yasmemora-downloads");
      let before = 0;
      for (const file of files) {
        const bytes = await download(file, parts, { signal: controller.signal, progress: (b) => setJob({ id: p.id, done: before + b, total, state: "loading" }) });
        setJob({ id: p.id, done: before + bytes.length, total, state: "installing" });
        // `keep`: progress, settings and anything already filled in stay as they are.
        await api.importPack(await unpack(bytes), false, true);
        await discard(file, parts);
        before += bytes.length;
        const record = recorded();
        record[p.id] = { version: p.version, audio: file === p.audio || (record[p.id]?.audio ?? false) };
        localStorage.setItem(RECORD, JSON.stringify(record));
      }
      await navigator.storage?.persist?.();
      setJob(null);
    } catch (e) {
      if (!controller.signal.aborted) setJob((j) => j && { ...j, state: "failed", error: (e as Error).message });
    }
    await refresh();
  }

  function pause() {
    abort.current?.abort();
    setJob((j) => j && { ...j, state: "paused" });
  }
  async function cancel(p: Package) {
    abort.current?.abort();
    const parts = await caches.open("yasmemora-downloads");
    for (const f of [p, p.audio]) if (f) await discard(f, parts);
    setJob(null);
  }

  return (
    <div className="mm-page" dir={dir}>
      <header className="mm-head"><h1>{m("packages")}</h1></header>
      {failed && <button type="button" className="mm-quiet" onClick={load}><RotateCw size={18} strokeWidth={1.5} aria-hidden="true" />{m("failed")}</button>}
      {!list && !failed && <p className="mm-muted" role="status">{m("loading")}</p>}
      {list && (
        <label className="mm-check">
          <input type="checkbox" checked={audio} onChange={(e) => setAudio(e.target.checked)} />
          <Volume2 size={18} strokeWidth={1.5} aria-hidden="true" />
          {m("withAudio")}
        </label>
      )}
      {list && (["de", "en"] as const).map((code) => (
        <section key={code} className="mm-section">
          <h2>{m(code === "de" ? "german" : "english")}</h2>
          <div className="mm-queues">
            {LEVELS.map((level) => {
          const p = list.find((x) => x.language === code && x.level === level);
          if (!p) return (
            <article key={level} className="mm-queue mm-glass">
              <h3 dir="ltr">{level}</h3>
              <p className="mm-muted">{m("soon")}</p>
            </article>
          );
          const have = installed(p);
          const mine = job?.id === p.id ? job : null;
          const tooOld = compareVersions(APP_VERSION, p.minAppVersion) < 0;
          const update = !!have && compareVersions(p.version, have.version) > 0;
          const needsAudio = !!have && !have.audio && !!p.audio;
          return (
            <article key={p.id} className="mm-queue mm-glass">
              <h3 dir="ltr">{level}</h3>
              <p className="mm-muted">
                {n(p.units)} {m("units")} · {n(p.cards)} {m("cards")} · {size(p.size + (audio && p.audio ? p.audio.size : 0))}
              </p>
              {mine ? (
                <>
                  <progress className="mm-progress" max={mine.total} value={mine.done} aria-label={p.name} />
                  <p className="mm-muted" role="status">
                    {mine.state === "installing" ? m("installing") : mine.state === "failed" ? (mine.error === "Failed to fetch" || mine.error === "Load failed" ? m("offline") : mine.error) : `${size(mine.done)} / ${size(mine.total)}`}
                  </p>
                  <div className="mm-actions">
                    {mine.state === "loading" && <button type="button" className="mm-quiet" onClick={pause}><Pause size={18} strokeWidth={1.5} aria-hidden="true" />{m("pause")}</button>}
                    {mine.state === "paused" && <button type="button" className="mm-primary" onClick={() => install(p, audio)}><Play size={18} strokeWidth={1.5} aria-hidden="true" />{m("resume")}</button>}
                    {mine.state === "failed" && <button type="button" className="mm-primary" onClick={() => install(p, audio)}><RotateCw size={18} strokeWidth={1.5} aria-hidden="true" />{m("retry")}</button>}
                    {mine.state !== "installing" && <button type="button" className="mm-quiet" onClick={() => cancel(p)}><X size={18} strokeWidth={1.5} aria-hidden="true" />{m("cancel")}</button>}
                  </div>
                </>
              ) : have && !update ? (
                <div className="mm-actions">
                  <span className="mm-done"><Check size={18} strokeWidth={1.5} aria-hidden="true" />{m("installed")}</span>
                  {needsAudio && <button type="button" className="mm-quiet" disabled={!!job} onClick={() => install(p, true)}><Volume2 size={18} strokeWidth={1.5} aria-hidden="true" />{m("addAudio")}</button>}
                </div>
              ) : (
                <button type="button" className="mm-primary" disabled={!!job || tooOld} onClick={() => install(p, audio)}>
                  <Download size={18} strokeWidth={1.5} aria-hidden="true" />
                  {tooOld ? m("appTooOld") : update ? m("update") : m("install")}
                </button>
              )}
            </article>
          );
            })}
          </div>
        </section>
      ))}
      {list && <p className="mm-muted mm-credits" dir="ltr">{[...new Set(list.map((p) => p.credits).filter(Boolean))].join(" ")}</p>}
      <section className="mm-section mm-glass">
        <h2>{m("storage")}</h2>
        {space && <p className="mm-muted"><HardDrive size={16} strokeWidth={1.5} aria-hidden="true" /> {size(space.used)} {m("used")} · {size(space.free)} {m("free")}</p>}
        <div className="mm-actions">
          {space && (space.kept
            ? <span className="mm-done"><ShieldCheck size={18} strokeWidth={1.5} aria-hidden="true" />{m("kept")}</span>
            : <button type="button" className="mm-quiet" onClick={() => void navigator.storage.persist().then(refresh)}><ShieldCheck size={18} strokeWidth={1.5} aria-hidden="true" />{m("keep")}</button>)}
          <button type="button" className="mm-quiet" onClick={() => navigate("/settings")}><HardDrive size={18} strokeWidth={1.5} aria-hidden="true" />{m("backup")}</button>
          <AnkiImportButton className="mm-quiet" onImported={() => void refresh()}><FileUp size={18} strokeWidth={1.5} aria-hidden="true" />{m("importFile")}</AnkiImportButton>
        </div>
      </section>
    </div>
  );
}
