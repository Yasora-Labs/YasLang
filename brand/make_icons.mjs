// Draws the YasMemora mark (the Yasora jasmine with an open book at its heart) and writes every icon the builds use.
// Run from the repository root: node brand/make_icons.mjs
import { createCanvas, loadImage, Path2D } from "@napi-rs/canvas";
import { execFileSync } from "node:child_process";
import { globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const NAVY = "#101828", LAVENDER = "#B6A6FA", WHITE = "#F8F9FF", GOLD = "#E9CA82";
// Five petals in a 108 unit square, shared with the YasNava jasmine.
export const PETALS = [
  "M54,44 C37,36 43,19 54,13 C65,19 71,36 54,44 Z",
  "M63.5,50.9 C65.9,32.3 83.9,32.7 93,41.3 C90.7,53.6 76.4,64.6 63.5,50.9 Z",
  "M59.9,62.1 C78.3,58.6 83.5,75.8 78.1,87.2 C65.7,88.8 50.8,78.6 59.9,62.1 Z",
  "M48.1,62.1 C57.2,78.6 42.3,88.8 29.9,87.2 C24.5,75.8 29.7,58.6 48.1,62.1 Z",
  "M44.5,50.9 C31.6,64.6 17.3,53.6 15,41.3 C24.1,32.7 42.1,32.3 44.5,50.9 Z",
];
export const HEART = "M54,42.5 a11.5,11.5 0 1,1 -0.01,0 Z";
export const BOOK = "M53.2,50.2 C51,48.4 48.4,48 46,48.6 L46,58 C48.4,57.5 51,57.9 53.2,59.6 Z M54.8,50.2 C57,48.4 59.6,48 62,48.6 L62,58 C59.6,57.5 57,57.9 54.8,59.6 Z";

const VARIANTS = {
  dark: { petal: WHITE, edge: LAVENDER, heart: GOLD, book: NAVY },
  light: { petal: LAVENDER, edge: "#4B3F99", heart: GOLD, book: NAVY },
  mono: { petal: "currentColor", edge: "none", heart: "currentColor", book: "cut" },
};

function svg(v, { tile } = {}) {
  const c = VARIANTS[v];
  const petals = PETALS.map((d) => `<path d="${d}" fill="${c.petal}" stroke="${c.edge}" stroke-width="1.6" stroke-linejoin="round"/>`).join("");
  // In one colour the heart is separated from the petals by a ring and the book is a hole.
  const heart = c.book === "cut"
    ? `<mask id="h"><rect width="108" height="108" fill="#fff"/><circle cx="54" cy="54" r="14" fill="#000"/></mask><g mask="url(#h)">${petals}</g><path fill="currentColor" fill-rule="evenodd" d="${HEART} ${BOOK}"/>`
    : `${petals}<path d="${HEART}" fill="${c.heart}"/><path d="${BOOK}" fill="${c.book}"/>`;
  const bg = tile ? `<rect width="108" height="108" rx="24" fill="${tile}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${tile ? "0 0 108 108" : "10 8 88 88"}">${bg}${heart}</svg>\n`;
}

/** Paints the mark so that its 80-unit flower spans `scale` of the canvas. */
function paint(ctx, size, scale, v = "dark", color = WHITE) {
  const c = VARIANTS[v];
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.scale((size * scale) / 80, (size * scale) / 80);
  ctx.translate(-54, -51.5);
  for (const d of PETALS) {
    const p = new Path2D(d);
    ctx.fillStyle = v === "mono" ? color : c.petal;
    ctx.fill(p);
    if (v !== "mono") { ctx.strokeStyle = c.edge; ctx.lineWidth = 1.6; ctx.lineJoin = "round"; ctx.stroke(p); }
  }
  if (v === "mono") { ctx.globalCompositeOperation = "destination-out"; ctx.beginPath(); ctx.arc(54, 54, 14, 0, 7); ctx.fill(); ctx.globalCompositeOperation = "source-over"; }
  ctx.fillStyle = v === "mono" ? color : c.heart;
  ctx.fill(new Path2D(HEART));
  if (v === "mono") ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = v === "mono" ? "#000" : c.book;
  ctx.fill(new Path2D(BOOK));
  ctx.restore();
}

/** shape: "none" | "square" (full bleed) | "rounded" | "circle". inset leaves a transparent margin. */
function png(size, { shape = "rounded", scale = 0.7, inset = 0, bg = NAVY, variant = "dark", color } = {}) {
  const canvas = createCanvas(size, size), ctx = canvas.getContext("2d"), a = size * inset, w = size - 2 * a;
  if (shape !== "none") {
    ctx.fillStyle = bg;
    ctx.beginPath();
    if (shape === "circle") ctx.arc(size / 2, size / 2, w / 2, 0, 7);
    else ctx.roundRect(a, a, w, w, shape === "rounded" ? w * 0.22 : 0);
    ctx.fill();
  }
  // Painted on its own layer so the one-colour cut-outs don't pierce the background.
  const layer = createCanvas(size, size);
  paint(layer.getContext("2d"), size, scale * (w / size), variant, color);
  ctx.drawImage(layer, 0, 0);
  return canvas.toBuffer("image/png");
}

/** Windows .ico holding PNG entries. */
function ico(sizes) {
  const images = sizes.map((s) => png(s, { scale: s < 48 ? 0.86 : 0.74 }));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    head[e] = head[e + 1] = s % 256;
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(images[i].length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += images[i].length;
  });
  return Buffer.concat([head, ...images]);
}

mkdirSync("brand/out", { recursive: true });
for (const v of Object.keys(VARIANTS)) writeFileSync(`brand/out/yasmemora-${v}.svg`, svg(v));
writeFileSync("brand/out/yasmemora-app.svg", svg("dark", { tile: NAVY }));
writeFileSync("web/public/logo.svg", svg("dark", { tile: NAVY }));
writeFileSync("web/public/favicon.svg", svg("dark", { tile: NAVY }));
writeFileSync("web/public/icon-192.png", png(192));
writeFileSync("web/public/icon-512.png", png(512));
writeFileSync("web/public/icon-maskable-512.png", png(512, { shape: "square", scale: 0.6 }));
writeFileSync("web/public/apple-touch-icon.png", png(180, { shape: "square", scale: 0.7 }));
writeFileSync("desktop/build/icon.png", png(1024, { inset: 0.09 }));
writeFileSync("brand/out/yasmemora.ico", ico([16, 24, 32, 48, 64, 128, 256]));
if (process.platform === "darwin") {
  const set = "brand/out/yasmemora.iconset";
  mkdirSync(set, { recursive: true });
  for (const s of [16, 32, 128, 256, 512]) {
    writeFileSync(`${set}/icon_${s}x${s}.png`, png(s, { inset: 0.09 }));
    writeFileSync(`${set}/icon_${s}x${s}@2x.png`, png(s * 2, { inset: 0.09 }));
  }
  execFileSync("iconutil", ["-c", "icns", set, "-o", "brand/out/yasmemora.icns"]);
  rmSync(set, { recursive: true });
}

const res = "android/app/src/main/res";
const sizeOf = async (path) => (await loadImage(readFileSync(path))).width;
for (const path of globSync(`${res}/mipmap-*/ic_launcher*.png`)) {
  const size = await sizeOf(path);
  if (path.endsWith("foreground.png")) writeFileSync(path, png(size, { shape: "none", scale: 0.56 }));
  else writeFileSync(path, png(size, { shape: path.endsWith("round.png") ? "circle" : "rounded" }));
}
for (const path of globSync(`${res}/mipmap-*/ic_launcher_foreground.png`)) {
  writeFileSync(path.replace("foreground", "monochrome"), png(await sizeOf(path), { shape: "none", scale: 0.56, variant: "mono", color: "#000" }));
}
for (const name of ["ic_launcher", "ic_launcher_round"]) {
  writeFileSync(`${res}/mipmap-anydpi-v26/${name}.xml`, `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
`);
}
writeFileSync(`${res}/values/ic_launcher_background.xml`, `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${NAVY}</color>
</resources>
`);
for (const path of globSync(`${res}/drawable*/splash.png`)) {
  const { width, height } = await loadImage(readFileSync(path));
  const canvas = createCanvas(width, height), ctx = canvas.getContext("2d"), s = Math.round(Math.min(width, height) / 3);
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(await loadImage(png(s, { shape: "none", scale: 1 })), (width - s) / 2, (height - s) / 2);
  writeFileSync(path, canvas.toBuffer("image/png"));
}
console.log("icons written");
