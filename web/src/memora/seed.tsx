// The first start: the cards that came with the app go into the empty collection.
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { manifest, unpack, RECORD } from "./packages";
import { useText } from "./strings";

const DONE = "yasmemora.seeded";
const BEGUN = "yasmemora.seeding";

async function install(progress: (done: number, total: number) => void): Promise<boolean> {
  // A collection that already has cards is the learner's own and stays as it is.
  if (!localStorage.getItem(BEGUN) && (await api.decks()).some((d) => d.cards > 0)) return false;
  const { packages } = await manifest(new URL(`${import.meta.env.BASE_URL}packs/manifest.json`, location.href).href);
  localStorage.setItem(BEGUN, "1");
  const record: Record<string, { version: string }> = {};
  for (const [at, p] of packages.entries()) {
    progress(at, packages.length);
    const res = await fetch(p.url);
    if (!res.ok) throw new Error(`${p.url}: HTTP ${res.status}`);
    await api.importPack(await unpack(new Uint8Array(await res.arrayBuffer())), false, true);
    record[p.id] = { version: p.version };
  }
  localStorage.setItem(RECORD, JSON.stringify(record));
  return true;
}

let running: Promise<boolean> | undefined;

export function Seed() {
  const { lang } = useText();
  const [at, setAt] = useState<[number, number] | null>(null);
  useEffect(() => {
    if (localStorage.getItem(DONE)) return;
    running ??= install((done, total) => setAt([done + 1, total]));
    running.then((installed) => {
      localStorage.setItem(DONE, "1");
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
