// The YasMemora mark (the Yasora jasmine with an open book at its heart, see brand/) and its wordmark.

// Legacy epsilon path retained for any external callers importing EPSILON_PATH.
export const EPSILON_PATH =
  "M428 393Q428 378 416.0 367.0Q404 356 391 356Q382 356 369 365Q333 392 283 392Q198 392 149 359Q116 339 116 308Q116 289 133 272Q142 263 145.0 262.0Q148 261 157 264Q188 278 238 278Q256 278 265.5 277.5Q275 277 286.5 274.0Q298 271 303.0 264.5Q308 258 308 247Q308 225 287 215Q270 206 223.0 206.0Q176 206 142 219L132 212Q68 169 68 112Q68 39 201 39Q315 39 348 99Q351 105 362 105Q376 103 376 88Q376 81 372 73Q350 29 302.0 3.5Q254 -22 190 -22Q108 -22 63 23Q27 57 27 107Q27 150 59 194Q72 211 97 232L107 239L99 248Q76 273 76 304Q76 338 97 364Q123 399 171.0 423.0Q219 447 275 452H290Q359 452 405 421Q428 406 428 393Z";

// A public file, not inlined: it keeps the first download small. Node tests have no Vite env.
const MARK_URL = `${import.meta.env?.BASE_URL ?? "/"}logo.svg`;

/** The jasmine with the open book at its heart. An image, so its gradients never clash with another copy. */
export function Logo({ className }: { className?: string; tile?: boolean }) {
  return <img src={MARK_URL} className={className} alt="" aria-hidden="true" />;
}

export function Wordmark({ className, withMark = false, markClassName }: { className?: string; withMark?: boolean; markClassName?: string }) {
  const style = { fontFamily: "'Inter Tight', var(--font-sans, 'Inter', ui-sans-serif, system-ui, sans-serif)", fontWeight: 700, letterSpacing: "-0.025em" };
  if (!withMark) return <span className={className} style={style}>YasMemora</span>;
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <Logo className={markClassName ?? "size-[1.2em] shrink-0"} />
      <span style={style}>YasMemora</span>
    </span>
  );
}
