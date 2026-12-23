// Reads any card text aloud with the voice the learner downloaded. Everything runs on the device.
import { rate } from "./rate";

export type Lang = "de" | "en";
import type { Part } from "./supertonic.ts";

/** A downloaded voice: the hash of each of its files. */
export interface Chosen { id: string; version: string; parts: Record<Part, string> }

const CHOICE = "yasmemora.voices";
export const VOICE_CACHE = "yasmemora-voices";
export const voiceKey = (sha256: string) => `https://voices.invalid/${sha256}`;
export const chosen = (): Partial<Record<Lang, Chosen>> => {
  const all = JSON.parse(localStorage.getItem(CHOICE) ?? "{}") as Partial<Record<Lang, Chosen>>;
  // Earlier Piper voices were withdrawn because they misread; a device that chose one has no voice again.
  for (const lang of ["de", "en"] as const) if (all[lang] && !all[lang].parts) delete all[lang];
  return all;
};
const HAVE = "yasmemora.voices.have";
/** The voices whose files are on this device, one per style, for switching without the downloads page. */
export const downloaded = (): { female: boolean; voice: Chosen }[] => JSON.parse(localStorage.getItem(HAVE) ?? "[]");
export const setDownloaded = (list: ReturnType<typeof downloaded>) => localStorage.setItem(HAVE, JSON.stringify(list));
export const choose = (lang: Lang, voice: Chosen) => localStorage.setItem(CHOICE, JSON.stringify({ ...chosen(), [lang]: voice }));

let worker: Worker | null = null;
let context: AudioContext | null = null;
let playing: AudioBufferSourceNode | null = null;
let latest = 0;
let started: (() => void) | undefined;

/** Loads a language's voice ahead of the first tap, which would otherwise wait for it. */
export function warm(lang: Lang) {
  const voice = chosen()[lang];
  if (voice) engine().postMessage({ voice, lang });
}

function engine(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL("./tts.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent<{ id: number; samples?: Float32Array<ArrayBuffer>; sampleRate?: number; error?: string }>) => {
    const { id, samples, sampleRate, error } = e.data;
    if (error) console.error("speech:", error);
    if (id !== latest) return;
    started?.();
    if (!samples || !context) return;
    const buffer = context.createBuffer(1, samples.length, sampleRate!);
    buffer.copyToChannel(samples, 0);
    playing = context.createBufferSource();
    playing.buffer = buffer;
    playing.connect(context.destination);
    playing.start();
  };
  return worker;
}

/** Silences what is playing and drops what is still being made. */
export function stop() {
  latest++;
  started?.();
  started = undefined;
  playing?.stop();
}

/** False when no voice for this language has been downloaded yet. `ready` runs when the sound starts. */
export function speak(text: string, lang: Lang, ready?: () => void): boolean {
  // The voices read German and English; a translation in the same field stays silent.
  text = text.replace(/[\u0600-\u06ff\u200c]+/g, " ").replace(/\s+/g, " ");
  const voice = chosen()[lang];
  if (!voice || !text.trim()) return !!voice;
  context ??= new AudioContext();
  void context.resume();
  playing?.stop();
  started?.();
  started = ready;
  engine().postMessage({ id: ++latest, text, lang, voice, rate: rate() });
  return true;
}
