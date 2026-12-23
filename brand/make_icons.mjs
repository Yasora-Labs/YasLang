// Writes every YasMemora icon the builds use, from the shared mark in brand/family.
// Run from the repository root: node brand/make_icons.mjs
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { execFileSync } from "node:child_process";
import { PRODUCTS, svg as mark } from "./family/mark.mjs";
import { globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const PRODUCT = PRODUCTS.find((p) => p.id === "yasmemora");
const NAVY = PRODUCT.tile;
const VARIANTS = ["dark", "mono"];
const svg = (v, { tile } = {}) => mark(PRODUCT, { boxed: Boolean(tile), flat: v === "mono" });
const raster = async (text, px) => loadImage(Buffer.from(text.replace("<svg ", `<svg width="${px}" height="${px}" `)));
const APP = mark(PRODUCT);
const FLOWER = {};
for (const v of VARIANTS) FLOWER[v] = await raster(svg(v).replaceAll("currentColor", "#000"), 1024);

/** shape: "none" | "square" (full bleed) | "rounded" | "circle". inset leaves a transparent margin. */
async function png(size, { shape = "rounded", scale = 1, inset = 0, variant = "dark", color } = {}) {
  const canvas = createCanvas(size, size), ctx = canvas.getContext("2d"), a = size * inset, w = size - 2 * a;
  if (shape === "none") {
    const d = scale * w;
    ctx.drawImage(FLOWER[variant], (size - d) / 2, (size - d) / 2, d, d);
    if (variant === "mono" && color) { ctx.globalCompositeOperation = "source-in"; ctx.fillStyle = color; ctx.fillRect(0, 0, size, size); }
  } else {
    // The app icon is the mark itself; only the tile's corners differ by platform.
    if (shape === "circle") { ctx.beginPath(); ctx.arc(size / 2, size / 2, w / 2, 0, 7); ctx.clip(); }
    const art = shape === "rounded" ? APP : APP.replaceAll(/ rx="1[67](\.5)?"/g, ' rx="0"');
    ctx.drawImage(await raster(art, Math.round(w)), a, a, w, w);
  }
  return canvas.toBuffer("image/png");
}

/** Windows .ico holding PNG entries. */
async function ico(sizes) {
  const images = await Promise.all(sizes.map((s) => png(s)));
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
for (const v of VARIANTS) writeFileSync(`brand/out/yasmemora-${v}.svg`, svg(v));
writeFileSync("brand/out/yasmemora-app.svg", svg("dark", { tile: NAVY }));
rmSync("brand/out/yasmemora-light.svg", { force: true });
writeFileSync("web/public/logo.svg", svg("dark", { tile: NAVY }));
writeFileSync("web/public/logo-mark.svg", svg("dark"));
// the desktop app's "Starting" and error pages
writeFileSync("desktop/pages/mark.svg", APP);
writeFileSync("web/public/favicon.svg", svg("dark", { tile: NAVY }));
writeFileSync("web/public/icon-192.png", await png(192));
writeFileSync("web/public/icon-512.png", await png(512));
writeFileSync("web/public/icon-maskable-512.png", await png(512, { shape: "square", scale: 0.6 }));
writeFileSync("web/public/apple-touch-icon.png", await png(180, { shape: "square", scale: 0.7 }));
writeFileSync("desktop/build/icon.png", await png(1024, { inset: 0.09 }));
writeFileSync("brand/out/yasmemora.ico", await ico([16, 24, 32, 48, 64, 128, 256]));
if (process.platform === "darwin") {
  const set = "brand/out/yasmemora.iconset";
  mkdirSync(set, { recursive: true });
  for (const s of [16, 32, 128, 256, 512]) {
    writeFileSync(`${set}/icon_${s}x${s}.png`, await png(s, { inset: 0.09 }));
    writeFileSync(`${set}/icon_${s}x${s}@2x.png`, await png(s * 2, { inset: 0.09 }));
  }
  execFileSync("iconutil", ["-c", "icns", set, "-o", "brand/out/yasmemora.icns"]);
  rmSync(set, { recursive: true });
}

const res = "android/app/src/main/res";
const sizeOf = async (path) => (await loadImage(readFileSync(path))).width;
for (const path of globSync(`${res}/mipmap-*/ic_launcher*.png`)) {
  const size = await sizeOf(path);
  if (path.endsWith("foreground.png")) writeFileSync(path, await png(size, { shape: "none", scale: 0.66 }));
  else writeFileSync(path, await png(size, { shape: path.endsWith("round.png") ? "circle" : "rounded" }));
}
for (const path of globSync(`${res}/mipmap-*/ic_launcher_foreground.png`)) {
  writeFileSync(path.replace("foreground", "monochrome"), await png(await sizeOf(path), { shape: "none", scale: 0.66, variant: "mono", color: "#000" }));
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
  ctx.drawImage(await loadImage(await png(s, { shape: "none", scale: 1 })), (width - s) / 2, (height - s) / 2);
  writeFileSync(path, canvas.toBuffer("image/png"));
}
console.log("icons written");
