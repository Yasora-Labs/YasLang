// The cards that came with the app: all of them into an empty collection on the first start, and after
// an app update the installed levels again, newer.
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { newer } from "./newer";
import { manifest, unpack, APP_VERSION, RECORD } from "./packages";
import { useText } from "./strings";

const DONE = "yasmemora.seeded";
const BEGUN = "yasmemora.seeding";

async function install(progress: (done: number, total: number) => void): Promise<boolean> {
  const record: Record<string, { version: string }> = JSON.parse(localStorage.getItem(RECORD) ?? "{}");
  // A collection that already has cards is the learner's own: only the levels installed from here change.
  const own = !localStorage.getItem(BEGUN) && (await api.decks()).some((d) => d.cards > 0);
  const { packages } = await manifest(new URL(`${import.meta.env.BASE_URL}packs/manifest.json`, location.href).href);
  const wanted = own ? packages.filter((p) => record[p.id] && newer(p.version, record[p.id]!.version)) : packages;
  if (!wanted.length) return false;
  if (!own) localStorage.setItem(BEGUN, "1");
  for (const [at, p] of wanted.entries()) {
    progress(at, wanted.length);
    const res = await fetch(p.url);
    if (!res.ok) throw new Error(`${p.url}: HTTP ${res.status}`);
    await api.importPack(await unpack(new Uint8Array(await res.arrayBuffer())), false, true);
    record[p.id] = { version: p.version };
    localStorage.setItem(RECORD, JSON.stringify(record));
  }
  return true;
}

let running: Promise<boolean> | undefined;

export function Seed() {
  const { lang } = useText();
  const [at, setAt] = useState<[number, number] | null>(null);
  useEffect(() => {
    if (localStorage.getItem(DONE) === APP_VERSION) return;
    running ??= install((done, total) => setAt([done + 1, total]));
    running.then((installed) => {
      localStorage.setItem(DONE, APP_VERSION);
      localStorage.removeItem(BEGUN);
      if (installed) location.reload();
    }, (e: unknown) => {
      // The next start tries again.
      console.warn("cards not installed", e);
      setAt(null);
    });
  }, []);
  if (!at) return null;
  const text = lang === "fa" ? "در حال نصب کارت‌ها" : lang === "de" ? "Karten werden installiert" : "Installing the cards";
  return (
    <div role="status" aria-live="polite" className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-background p-6 text-center">
      <p className="text-lg font-semibold">{text} {at[0]}/{at[1]}</p>
      <progress className="mm-progress w-64" max={at[1]} value={at[0]} />
    </div>
  );
}
