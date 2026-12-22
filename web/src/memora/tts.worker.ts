// Supertonic speech in WebAssembly, off the main thread.
import * as ort from "onnxruntime-web/wasm";
import ortMjs from "onnxruntime-web/ort-wasm-simd-threaded.mjs?url";
import ortWasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import { supertonic, type Part, type Style, type Supertonic } from "./supertonic";
import { VOICE_CACHE, voiceKey, type Chosen } from "./tts";

ort.env.wasm.wasmPaths = { mjs: ortMjs, wasm: ortWasm };
ort.env.wasm.numThreads = 1;

async function stored(sha: string) {
  const hit = await (await caches.open(VOICE_CACHE)).match(voiceKey(sha));
  if (!hit) throw new Error("the voice is no longer on this device, download it again");
  return hit;
}

// Its four models serve every voice and both languages; only the small style file differs.
let shared: Promise<Supertonic> | null = null;
function load(parts: Record<Part, string>) {
  return (shared ??= (async () => {
    const create = async (part: Part) => ort.InferenceSession.create(await (await stored(parts[part])).arrayBuffer());
    // One after another: all four at once would hold every file in memory twice.
    const duration = await create("duration");
    const encoder = await create("encoder");
    const estimator = await create("estimator");
    const vocoder = await create("vocoder");
    return { sessions: { duration, encoder, estimator, vocoder }, settings: await (await stored(parts.settings)).json(), indexer: await (await stored(parts.indexer)).json() };
  })().catch((error) => {
    shared = null;
    throw error;
  }));
}

async function synthesize(text: string, lang: string, voice: Chosen, rate: number) {
  const style = (await (await stored(voice.parts.style)).json()) as Style;
  return supertonic(ort, await load(voice.parts), style, text, lang, rate);
}

// One at a time, and only the newest request.
let latest = 0;
let queue = Promise.resolve();
// A message without text only loads the voice.
self.onmessage = (e: MessageEvent<{ id?: number; text?: string; lang: string; voice: Chosen; rate?: number }>) => {
  const { id, text, lang, voice, rate = 1 } = e.data;
  if (id !== undefined) latest = id;
  queue = queue.then(async () => {
    try {
      if (id === undefined) return void (await load(voice.parts));
      if (id !== latest) return;
      const result = await synthesize(text!, lang, voice, rate);
      self.postMessage({ id, ...result }, { transfer: [result.samples.buffer] });
    } catch (error) {
      self.postMessage({ id, error: (error as Error).message });
    }
  });
};
