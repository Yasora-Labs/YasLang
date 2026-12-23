// Learning Packages: what can be installed, what already is, and how much room it takes.
import { useEffect, useRef, useState } from "react";
import { Check, Download, FileUp, HardDrive, Pause, Play, RotateCw, ShieldCheck, Volume2, Trash2, X } from "lucide-react";
import { AnkiImportButton } from "@/components/anki-import-button";
import { api } from "@/lib/api";
import { navigate } from "@/lib/router";
import { APP_VERSION, compareVersions, discard, download, manifest, unpack, voiceFiles, PACKAGES_URL, type Package, type PackFile, type Voice } from "./packages";
import { useText } from "./strings";
import { choose, chosen, setDownloaded, speak, voiceKey, warm, VOICE_CACHE, type Chosen, type Lang } from "./tts";

// This screen's own words, kept with it so they load only when it opens.
const WORDS = {
  voices: ["Voices", "Stimmen", "صداها"],
  shared: ["The two Supertonic voices share one download: after the first, the other adds only 0.3 MB.", "Die beiden Supertonic-Stimmen teilen sich einen Download: Nach der ersten braucht die andere nur noch 0,3 MB.", "دو صدای Supertonic یک دانلود مشترک دارند: بعد از اولی، دومی فقط ۰٫۳ مگابایت است."],
  license: ["Supertonic by Supertone, OpenRAIL-M licence: do not use it to impersonate anyone or to cause harm.", "Supertonic von Supertone, Lizenz OpenRAIL-M: nicht zur Nachahmung von Personen oder zum Schaden anderer verwenden.", "Supertonic ساخت Supertone با مجوز OpenRAIL-M: برای جعل صدای دیگران یا آسیب رساندن استفاده نشود."],
  voicesHint: ["Download a voice once and it reads every card aloud, also the ones you write yourself.", "Lade eine Stimme einmal: Sie liest jede Karte vor, auch deine eigenen.", "یک صدا را یک بار دانلود کن؛ همه‌ی کارت‌ها را می‌خواند، حتی کارت‌هایی که خودت می‌نویسی."],
  female: ["Female", "Weiblich", "خانم"],
  male: ["Male", "Männlich", "آقا"],
  inUse: ["In use", "Wird verwendet", "در حال استفاده"],
  use: ["Use", "Verwenden", "انتخاب"],
  listen: ["Listen", "Anhören", "شنیدن"],
  preparing: ["Preparing…", "Wird vorbereitet…", "در حال آماده‌سازی…"],
  download: ["Download", "Herunterladen", "دانلود"],
  offline: ["No connection", "Keine Verbindung", "اتصال برقرار نیست"],
  units: ["learning units", "Lerneinheiten", "واحد آموزشی"],
  install: ["Install", "Installieren", "نصب"],
  update: ["Update", "Aktualisieren", "به‌روزرسانی"],
  installed: ["Installed", "Installiert", "نصب شده"],
  remove: ["Delete", "Löschen", "حذف"],
  removeAsk: ["Delete this level with every card in it, your own cards and their review history included?", "Diese Stufe mit allen Karten löschen, auch deinen eigenen Karten und ihrem Lernverlauf?", "این سطح با همه‌ی کارت‌هایش پاک شود؟ کارت‌های خودتان و سابقه‌ی مرورشان هم پاک می‌شود."],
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
type Record_ = { [id: string]: { version: string } };
const recorded = (): Record_ => JSON.parse(localStorage.getItem(RECORD) ?? "{}");

interface Job { done: number; total: number; state: "loading" | "paused" | "installing" | "failed"; error?: string }

export function MemoraPackages() {
  const { m: common, n, dir, lang } = useText();
  const m = (key: keyof typeof WORDS | Parameters<typeof common>[0]) => (key in WORDS ? WORDS[key as keyof typeof WORDS][lang === "de" ? 1 : lang === "fa" ? 2 : 0] : common(key as Parameters<typeof common>[0]));
  const [list, setList] = useState<Package[] | null>(null);
  const [decks, setDecks] = useState<{ name: string; cards: number }[]>([]);
  const [failed, setFailed] = useState(false);
  const [voices, setVoices] = useState<Voice[]>([]);
  // Models already on the device switch without downloading again.
  const [onDevice, setOnDevice] = useState<string[]>([]);
  // Downloads run side by side, one job per package or voice.
  const [preparing, setPreparing] = useState<Lang | null>(null);
  const [jobs, setJobs] = useState<Record<string, Job>>({});
  const [space, setSpace] = useState<{ used: number; free: number; kept: boolean } | null>(null);
  const aborts = useRef(new Map<string, AbortController>());
  // Installing writes to the collection, so finished downloads take turns there.
  const applying = useRef<Promise<unknown>>(Promise.resolve());
  const setJob = (id: string, job: Job | null) => setJobs(({ [id]: _, ...rest }) => (job ? { ...rest, [id]: job } : rest));
  const patch = (id: string, change: Partial<Job>) => setJobs((all) => (all[id] ? { ...all, [id]: { ...all[id], ...change } } : all));

  const refresh = async () => {
    setOnDevice((await (await caches.open(VOICE_CACHE)).keys()).map((r) => r.url));
    setDecks(await api.decks());
    const estimate = await navigator.storage?.estimate?.();
    if (estimate) setSpace({ used: estimate.usage ?? 0, free: (estimate.quota ?? 0) - (estimate.usage ?? 0), kept: (await navigator.storage.persisted?.()) ?? false });
  };
  /** Frees the room taken by voices that are no longer offered. */
  const forget = async (offered: Voice[]) => {
    if (!offered.length) return;
    const wanted = new Set(offered.flatMap(voiceFiles).map((f) => voiceKey(f.sha256)));
    const cache = await caches.open(VOICE_CACHE);
    for (const request of await cache.keys()) if (!wanted.has(request.url)) await cache.delete(request);
    await refresh();
  };
  const load = () => {
    setFailed(false);
    // A test build can point at another list; the page's security policy still limits where it may be.
    manifest(localStorage.getItem("yasmemora.packagesUrl") ?? PACKAGES_URL).then((data) => {
      setList(data.packages);
      setVoices(data.voices);
      void forget(data.voices);
    }, () => setFailed(true));
  };
  useEffect(() => {
    load();
    void refresh();
    (["de", "en"] as const).forEach(warm);
    const running = aborts.current;
    return () => running.forEach((c) => c.abort());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const size = (bytes: number) => `${n(Math.round(bytes / 104_857.6) / 10)} MB`;
  /** What is installed: our record, or for a collection that came with its cards, the deck itself. */
  const installed = (p: Package) => {
    const deck = decks.find((d) => d.name === p.deck);
    return deck ? (recorded()[p.id] ?? (deck.cards ? { version: "3.0.0" } : null)) : null;
  };
  const remove = async (p: Package) => {
    if (!confirm(`${p.name}: ${m("removeAsk")}`)) return;
    await api.deleteDeck(p.deck, true);
    const { [p.id]: _, ...rest } = recorded();
    localStorage.setItem(RECORD, JSON.stringify(rest));
    await refresh();
  };

  /** What the download would still cost; for a voice already here, its whole size. */
  const toFetch = (v: Voice) => {
    const total = (files: PackFile[]) => files.reduce((sum, f) => sum + f.size, 0);
    return total(voiceFiles(v).filter((f) => !onDevice.includes(voiceKey(f.sha256)))) || total(voiceFiles(v));
  };

  /** Downloads each file, hands it to `apply`, and reports progress under `id`. */
  async function run(id: string, files: PackFile[], apply: (bytes: Uint8Array<ArrayBuffer>, file: PackFile) => Promise<unknown>, finish: () => void) {
    const total = files.reduce((sum, f) => sum + f.size, 0);
    const controller = new AbortController();
    aborts.current.set(id, controller);
    setJob(id, { done: 0, total, state: "loading" });
    try {
      const parts = await caches.open("yasmemora-downloads");
      let before = 0;
      for (const file of files) {
        const bytes = await download(file, parts, { signal: controller.signal, progress: (b) => setJob(id, { done: before + b, total, state: "loading" }) });
        setJob(id, { done: before + bytes.length, total, state: "installing" });
        await (applying.current = applying.current.catch(() => {}).then(() => apply(bytes, file)));
        before += bytes.length;
      }
      for (const file of files) await discard(file, parts);
      finish();
      await navigator.storage?.persist?.();
      setJob(id, null);
    } catch (e) {
      if (!controller.signal.aborted) patch(id, { state: "failed", error: (e as Error).message });
    }
    await refresh();
  }
  // `keep`: progress, settings and anything already filled in stay as they are.
  const install = (p: Package) => run(p.id, [p], async (bytes) => api.importPack(await unpack(bytes), false, true), () => localStorage.setItem(RECORD, JSON.stringify({ ...recorded(), [p.id]: { version: p.version } })));
  useEffect(() => {
    if (!voices.length) return;
    const ready = voices.filter((v) => v.language === "de" && voiceFiles(v).every((f) => onDevice.includes(voiceKey(f.sha256))));
    setDownloaded(ready.map((v) => ({ female: v.gender === "female", voice: { id: v.id, version: v.version, parts: Object.fromEntries(Object.entries(v.parts).map(([k, f]) => [k, f.sha256])) as Chosen["parts"] } })));
  }, [voices, onDevice]);
  async function speakWith(v: Voice) {
    const cache = await caches.open(VOICE_CACHE);
    const missing: PackFile[] = [];
    // Every voice's small style file comes along, so switching voices needs no second download.
    for (const f of [...voiceFiles(v), ...voices.map((o) => o.parts.style)]) if (!missing.some((x) => x.sha256 === f.sha256) && !(await cache.match(voiceKey(f.sha256)))) missing.push(f);
    await run(v.id, missing, (bytes, f) => cache.put(voiceKey(f.sha256), new Response(bytes)), () => {
      const voice = { id: v.id, version: v.version, parts: Object.fromEntries(Object.entries(v.parts).map(([k, f]) => [k, f.sha256])) as Record<keyof typeof v.parts, string> };
      choose(v.language, voice);
      // A voice reads both languages, so it also fills the other one while that has none.
      const other: Lang = v.language === "de" ? "en" : "de";
      const twin = voices.find((o) => o.language === other && o.parts.style.sha256 === v.parts.style.sha256);
      if (twin && !chosen()[other]) choose(other, { ...voice, id: twin.id });
      warm(v.language);
    });
  }

  function pause(id: string) {
    aborts.current.get(id)?.abort();
    patch(id, { state: "paused" });
  }
  async function cancel(id: string, files: PackFile[]) {
    aborts.current.get(id)?.abort();
    const parts = await caches.open("yasmemora-downloads");
    for (const f of files) await discard(f, parts);
    setJob(id, null);
  }

  return (
    <div className="mm-page" dir={dir}>
      <header className="mm-head"><h1>{m("packages")}</h1></header>
      {failed && <button type="button" className="mm-quiet" onClick={load}><RotateCw size={18} strokeWidth={1.5} aria-hidden="true" />{m("failed")}</button>}
      {!list && !failed && <p className="mm-muted" role="status">{m("loading")}</p>}
      {voices.length > 0 && (
        <section className="mm-section mm-glass">
          <h2><Volume2 size={18} strokeWidth={1.5} aria-hidden="true" /> {m("voices")}</h2>
          <p className="mm-muted">{m("voicesHint")}</p>
          {voices.length > 0 && <p className="mm-muted">{m("shared")}</p>}
          {voices.length > 0 && <p className="mm-muted"><a href="https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE" target="_blank" rel="noreferrer">{m("license")}</a></p>}
          {(["de", "en"] as const).map((code) => (
            <div key={code}>
              <h3>{m(code === "de" ? "german" : "english")}</h3>
              {voices.filter((v) => v.language === code).map((v) => {
                const mine = jobs[v.id];
                const current = chosen()[code];
                const inUse = current?.id === v.id && current.version === v.version;
                return (
                  <div key={v.id} className="mm-voice">
                    <span><b dir="ltr">{v.name}</b> <span className="mm-muted">· {m(v.gender)} · {size(toFetch(v))}</span></span>
                    {mine ? (
                      <span className="mm-actions">
                        <span className="mm-muted" role="status">{mine.state === "failed" ? mine.error : mine.state === "installing" ? m("installing") : `${size(mine.done)} / ${size(mine.total)}`}</span>
                        {mine.state !== "loading" && mine.state !== "installing" && <button type="button" className="mm-primary" onClick={() => speakWith(v)}><RotateCw size={18} strokeWidth={1.5} aria-hidden="true" />{m("retry")}</button>}
                        {mine.state !== "installing" && <button type="button" className="mm-quiet" onClick={() => cancel(v.id, voiceFiles(v))}><X size={18} strokeWidth={1.5} aria-hidden="true" />{m("cancel")}</button>}
                      </span>
                    ) : inUse ? (
                      <span className="mm-actions">
                        <span className="mm-done"><Check size={18} strokeWidth={1.5} aria-hidden="true" />{m("inUse")}</span>
                        <button type="button" className="mm-quiet" disabled={preparing === code} onClick={() => { setPreparing(code); speak(code === "de" ? "Guten Tag! So klingt meine Stimme." : "Hello! This is how my voice sounds.", code, () => setPreparing(null)); }}><Play size={18} strokeWidth={1.5} aria-hidden="true" />{m(preparing === code ? "preparing" : "listen")}</button>
                      </span>
                    ) : (
                      <button type="button" className="mm-quiet" disabled={compareVersions(APP_VERSION, v.minAppVersion) < 0} onClick={() => speakWith(v)}>{voiceFiles(v).every((f) => onDevice.includes(voiceKey(f.sha256))) ? <><Check size={18} strokeWidth={1.5} aria-hidden="true" />{m("use")}</> : <><Download size={18} strokeWidth={1.5} aria-hidden="true" />{m("download")}</>}</button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </section>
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
          const mine = jobs[p.id];
          const tooOld = compareVersions(APP_VERSION, p.minAppVersion) < 0;
          const update = !!have && compareVersions(p.version, have.version) > 0;
          return (
            <article key={p.id} className="mm-queue mm-glass">
              <h3 dir="ltr">{level}</h3>
              <p className="mm-muted">
                {n(p.units)} {m("units")} · {n(p.cards)} {m("cards")} · {size(p.size)}
              </p>
              {mine ? (
                <>
                  <progress className="mm-progress" max={mine.total} value={mine.done} aria-label={p.name} />
                  <p className="mm-muted" role="status">
                    {mine.state === "installing" ? m("installing") : mine.state === "failed" ? (mine.error === "Failed to fetch" || mine.error === "Load failed" ? m("offline") : mine.error) : `${size(mine.done)} / ${size(mine.total)}`}
                  </p>
                  <div className="mm-actions">
                    {mine.state === "loading" && <button type="button" className="mm-quiet" onClick={() => pause(p.id)}><Pause size={18} strokeWidth={1.5} aria-hidden="true" />{m("pause")}</button>}
                    {mine.state === "paused" && <button type="button" className="mm-primary" onClick={() => install(p)}><Play size={18} strokeWidth={1.5} aria-hidden="true" />{m("resume")}</button>}
                    {mine.state === "failed" && <button type="button" className="mm-primary" onClick={() => install(p)}><RotateCw size={18} strokeWidth={1.5} aria-hidden="true" />{m("retry")}</button>}
                    {mine.state !== "installing" && <button type="button" className="mm-quiet" onClick={() => cancel(p.id, [p])}><X size={18} strokeWidth={1.5} aria-hidden="true" />{m("cancel")}</button>}
                  </div>
                </>
              ) : (
                <div className="mm-actions">
                  {have && !update ? (
                    <span className="mm-done"><Check size={18} strokeWidth={1.5} aria-hidden="true" />{m("installed")}</span>
                  ) : (
                    <button type="button" className="mm-primary" disabled={tooOld} onClick={() => install(p)}>
                      <Download size={18} strokeWidth={1.5} aria-hidden="true" />
                      {tooOld ? m("appTooOld") : update ? m("update") : m("install")}
                    </button>
                  )}
                  {have && <button type="button" className="mm-quiet" onClick={() => void remove(p)}><Trash2 size={18} strokeWidth={1.5} aria-hidden="true" />{m("remove")}</button>}
                </div>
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
