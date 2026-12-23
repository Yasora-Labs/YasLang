// Downloads learning packages: in resumable parts that survive a restart, checked against the manifest before use.
/** localStorage key: which package versions are installed. */
export const RECORD = "yasmemora.packages";
export const APP_VERSION = "1.4.15";
export const PACKAGES_URL = "https://yasora-labs.github.io/YasMemora/packages/manifest.json";

import type { Part } from "./supertonic.ts";

export interface PackFile { url: string; size: number; sha256: string }
export interface Package extends PackFile {
  id: string; version: string; language: "de" | "en"; level: string; name: string; deck: string; units: number; cards: number;
  minAppVersion: string; credits?: string;
}
/** One speaker for a language; the learner downloads the one they like. */
export interface Voice { id: string; language: "de" | "en"; name: string; gender: "female" | "male"; version: string; minAppVersion: string; parts: Record<Part, PackFile> }

/** Everything a voice needs on the device. Voices share all but their style. */
export const voiceFiles = (v: Voice): PackFile[] => Object.values(v.parts);

/** Numeric version order: negative when a is older than b. */
export const compareVersions = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });

export async function manifest(url: string = PACKAGES_URL): Promise<{ packages: Package[]; voices: Voice[] }> {
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error(`package list: HTTP ${res.status}`);
  const data = (await res.json()) as { schema: number; packages: Package[]; voices?: Voice[] };
  if (data.schema !== 1) throw new Error("unknown package list format");
  const abs = <T extends PackFile>(f: T) => ({ ...f, url: new URL(f.url, res.url || url).href });
  // Lists for older apps also name voices of an engine this one no longer has.
  const voices = (data.voices ?? []).filter((v) => v.parts).map((v) => ({ ...v, parts: Object.fromEntries(Object.entries(v.parts).map(([k, f]) => [k, abs(f)])) as Voice["parts"] }));
  return { packages: data.packages.map(abs), voices };
}

export type PartStore = Pick<Cache, "match" | "put" | "delete">;
const PART = 1024 * 1024;
const partKey = (f: PackFile, i: number) => `https://parts.invalid/${f.sha256}/${i}`;

/** Removes the parts kept for a file: after it installed, or when the learner cancels. */
export async function discard(file: PackFile, store: PartStore) {
  for (let i = 0; i * PART < file.size; i++) await store.delete(partKey(file, i));
}

/** Returns the verified bytes of a file. Aborting keeps the parts, so calling again continues where it stopped. */
export async function download(file: PackFile, store: PartStore, opts: { signal?: AbortSignal; progress?(bytes: number): void } = {}): Promise<Uint8Array<ArrayBuffer>> {
  const out = new Uint8Array(file.size);
  for (let i = 0, at = 0; at < file.size; i++) {
    const length = Math.min(PART, file.size - at);
    let part = await store.match(partKey(file, i)).then((r) => r?.arrayBuffer());
    if (part?.byteLength !== length) {
      const res = await fetch(file.url, { signal: opts.signal, headers: { Range: `bytes=${at}-${at + length - 1}` } });
      if (!res.ok) throw new Error(`download: HTTP ${res.status}`);
      part = await res.arrayBuffer();
      // A server that ignores ranges sends the whole file.
      if (res.status === 200 && part.byteLength === file.size) part = part.slice(at, at + length);
      if (part.byteLength !== length) throw new Error("download: unexpected size");
      await store.put(partKey(file, i), new Response(part));
    }
    out.set(new Uint8Array(part), at);
    at += length;
    opts.progress?.(at);
  }
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", out))].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hash !== file.sha256) {
    await discard(file, store);
    throw new Error("download: the file is damaged, try again");
  }
  return out;
}

/** Package files are gzip-compressed pack JSON. */
export async function unpack(bytes: Uint8Array<ArrayBuffer>): Promise<unknown> {
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
}
