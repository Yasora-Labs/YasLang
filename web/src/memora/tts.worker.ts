// Piper in WebAssembly: text to phonemes (espeak-ng), phonemes to sound (the voice model).
import * as ort from "onnxruntime-web/wasm";
import ortMjs from "onnxruntime-web/ort-wasm-simd-threaded.mjs?url";
import ortWasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import createPhonemizer from "@diffusionstudio/piper-wasm/build/piper_phonemize.js";
import dataUrl from "@diffusionstudio/piper-wasm/build/piper_phonemize.data?url";
import wasmUrl from "@diffusionstudio/piper-wasm/build/piper_phonemize.wasm?url";
import { VOICE_CACHE, voiceKey, type Chosen } from "./tts";

ort.env.wasm.wasmPaths = { mjs: ortMjs, wasm: ortWasm };
ort.env.wasm.numThreads = 1;

interface Config { audio: { sample_rate: number }; espeak: { voice: string }; inference: { noise_scale: number; length_scale: number; noise_w: number }; num_speakers: number }
// One model per language stays loaded, so switching between German and English does not reload.
const loaded = new Map<string, ort.InferenceSession>();
let engine: Promise<[ArrayBuffer, ArrayBuffer]> | null = null;

async function stored(sha: string) {
  const hit = await (await caches.open(VOICE_CACHE)).match(voiceKey(sha));
  if (!hit) throw new Error("the voice is no longer on this device, download it again");
  return hit;
}

const program = () => (engine ??= Promise.all([wasmUrl, dataUrl].map(async (url) => (await fetch(url)).arrayBuffer())) as Promise<[ArrayBuffer, ArrayBuffer]>);

async function session(sha: string) {
  let found = loaded.get(sha);
  if (!found) {
    if (loaded.size >= 2) {
      const [oldest, stale] = loaded.entries().next().value!;
      loaded.delete(oldest);
      await stale.release();
    }
    found = await ort.InferenceSession.create(await (await stored(sha)).arrayBuffer());
  }
  loaded.delete(sha);
  loaded.set(sha, found);
  return found;
}

async function phonemes(text: string, voice: string): Promise<number[]> {
  const [wasmBinary, data] = await program();
  const ids: number[] = [];
  // The program runs once per instance.
  const module = await createPhonemizer({
    wasmBinary,
    getPreloadedPackage: () => data.slice(0),
    print: (line: string) => ids.push(...(JSON.parse(line) as { phoneme_ids: number[] }).phoneme_ids),
    printErr: (line: string) => console.warn(line),
  });
  module.callMain(["-l", voice, "--input", JSON.stringify([{ text }]), "--espeak_data", "/espeak-ng-data"]);
  return ids;
}

async function synthesize(text: string, voice: Chosen, rate: number) {
  const config = (await (await stored(voice.config)).json()) as Config;
  const model = await session(voice.model);
  const ids = await phonemes(text, config.espeak.voice);
  const { noise_scale, length_scale, noise_w } = config.inference;
  const feeds: Record<string, ort.Tensor> = {
    input: new ort.Tensor("int64", BigInt64Array.from(ids, BigInt), [1, ids.length]),
    input_lengths: new ort.Tensor("int64", BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor("float32", Float32Array.from([noise_scale, length_scale / rate, noise_w]), [3]),
  };
  if (config.num_speakers > 1) feeds.sid = new ort.Tensor("int64", BigInt64Array.from([BigInt(voice.speaker ?? 0)]), [1]);
  const { output } = await model.run(feeds);
  return { samples: new Float32Array(output.data as Float32Array), sampleRate: config.audio.sample_rate };
}

// One at a time, and only the newest request.
let latest = 0;
let queue = Promise.resolve();
// A message without text only loads the voice.
self.onmessage = (e: MessageEvent<{ id?: number; text?: string; voice: Chosen; rate?: number }>) => {
  const { id, text, voice, rate = 1 } = e.data;
  if (id !== undefined) latest = id;
  queue = queue.then(async () => {
    try {
      if (id === undefined) return void (await Promise.all([program(), session(voice.model)]));
      if (id !== latest) return;
      const result = await synthesize(text!, voice, rate);
      self.postMessage({ id, ...result }, { transfer: [result.samples.buffer] });
    } catch (error) {
      self.postMessage({ id, error: (error as Error).message });
    }
  });
};
