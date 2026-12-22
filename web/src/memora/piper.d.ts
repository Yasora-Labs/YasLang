declare module "@diffusionstudio/piper-wasm/build/piper_phonemize.js" {
  const create: (module: Record<string, unknown>) => Promise<{ callMain(args: string[]): void }>;
  export default create;
}
