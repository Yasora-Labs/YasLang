// Supertonic 3 speech: text to sound in four models. Adapted for one sentence at a time from
// web/helper.js of https://github.com/supertone-inc/supertonic (MIT, Copyright (c) Supertone Inc.).
import type * as Ort from "onnxruntime-web/wasm";

export const PARTS = ["duration", "encoder", "estimator", "vocoder", "settings", "indexer", "style"] as const;
export type Part = (typeof PARTS)[number];

/** Abbreviations the model would spell out letter by letter. */
const SPOKEN: Record<string, [RegExp, string][]> = {
  de: [[/\bz\.\s?B\./g, "zum Beispiel"], [/\bd\.\s?h\./g, "das heißt"], [/\bu\.\s?a\./g, "unter anderem"], [/\busw\./g, "und so weiter"], [/\bbzw\./g, "beziehungsweise"]],
  en: [[/\be\.g\./g, "for example"], [/\bi\.e\./g, "that is"], [/\bp\.m\./g, "PM"], [/\ba\.m\./g, "AM"]],
};

/** The text as the model reads it: tidied, closed with punctuation and tagged with its language. */
export function prepare(text: string, lang: string): string {
  for (const [from, to] of SPOKEN[lang] ?? []) text = text.replace(from, to);
  text = text
    .normalize("NFKD")
    .replace(/[\p{Extended_Pictographic}♥☆♡©\\]/gu, "")
    .replace(/[–‑—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’´`]/g, "'")
    .replace(/[_[\]|/#→←]/g, " ")
    .replace(/\s+([,.!?;:'])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  if (!/[.!?;:,'")\]}…]$/.test(text)) text += ".";
  return `<${lang}>${text}</${lang}>`;
}

/** Sentences joined up to the length the model handles well. */
export function chunks(text: string, max = 300): string[] {
  const out: string[] = [];
  for (const sentence of text.trim().split(/(?<=[.!?])\s+/)) {
    const last = out.at(-1);
    if (last !== undefined && last.length + sentence.length < max) out[out.length - 1] = `${last} ${sentence}`;
    else out.push(sentence);
  }
  return out;
}

export interface Supertonic {
  sessions: Record<"duration" | "encoder" | "estimator" | "vocoder", Ort.InferenceSession>;
  settings: { ae: { sample_rate: number; base_chunk_size: number }; ttl: { chunk_compress_factor: number; latent_dim: number } };
  indexer: number[];
}
export interface Style { style_ttl: { data: unknown[]; dims: number[] }; style_dp: { data: unknown[]; dims: number[] } }

// Five refinement steps read sentences as accurately as the default eight, and are a third faster.
// A word or two is where this model slips, so those get all eight and are never rushed.
const SHORT = 30;

export async function supertonic(ort: typeof Ort, model: Supertonic, style: Style, text: string, lang: string, rate: number) {
  const { ae, ttl } = model.settings;
  const vector = (s: Style["style_ttl"]) => new ort.Tensor("float32", Float32Array.from((s.data as number[]).flat(Infinity) as number[]), s.dims);
  const [styleTtl, styleDp] = [vector(style.style_ttl), vector(style.style_dp)];
  const ones = (length: number) => new ort.Tensor("float32", new Float32Array(length).fill(1), [1, 1, length]);
  const scalar = (value: number) => new ort.Tensor("float32", Float32Array.of(value), [1]);
  const parts: Float32Array[] = [];
  for (const chunk of chunks(text)) {
    const prepared = prepare(chunk, lang);
    const short = chunk.length < SHORT;
    const steps = short ? 8 : 5;
    // Faster than this it drops words.
    const speed = Math.min(short ? 0.95 : 1.2, Math.max(0.6, 1.05 * rate));
    const ids = BigInt64Array.from({ length: prepared.length }, (_, i) => BigInt(model.indexer[prepared.codePointAt(i)!] ?? -1));
    const textIds = new ort.Tensor("int64", ids, [1, ids.length]);
    const textMask = ones(ids.length);
    const { duration } = await model.sessions.duration.run({ text_ids: textIds, style_dp: styleDp, text_mask: textMask });
    const samples = Math.floor((Number(duration.data[0]) / speed) * ae.sample_rate);
    const { text_emb } = await model.sessions.encoder.run({ text_ids: textIds, style_ttl: styleTtl, text_mask: textMask });
    const length = Math.ceil(samples / (ae.base_chunk_size * ttl.chunk_compress_factor));
    const shape = [1, ttl.latent_dim * ttl.chunk_compress_factor, length];
    // Gaussian noise (Box-Muller), refined step by step into the sound.
    let latent = Float32Array.from({ length: shape[1] * length }, () => Math.sqrt(-2 * Math.log(Math.max(0.0001, Math.random()))) * Math.cos(2 * Math.PI * Math.random()));
    const latentMask = ones(length);
    for (let step = 0; step < steps; step++) {
      const result = await model.sessions.estimator.run({
        noisy_latent: new ort.Tensor("float32", latent, shape),
        text_emb,
        style_ttl: styleTtl,
        latent_mask: latentMask,
        text_mask: textMask,
        current_step: scalar(step),
        total_step: scalar(steps),
      });
      latent = result.denoised_latent.data as Float32Array<ArrayBuffer>;
    }
    const { wav_tts } = await model.sessions.vocoder.run({ latent: new ort.Tensor("float32", latent, shape) });
    parts.push((wav_tts.data as Float32Array).subarray(0, samples));
  }
  // A short pause between chunks.
  const gap = Math.floor(0.3 * ae.sample_rate);
  const out = new Float32Array(parts.reduce((sum, p) => sum + p.length, gap * Math.max(0, parts.length - 1)));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length + gap;
  }
  return { samples: out, sampleRate: ae.sample_rate };
}
