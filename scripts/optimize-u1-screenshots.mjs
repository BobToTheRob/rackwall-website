#!/usr/bin/env node
// Converts the U1 pictures into the WebP files and the social image that
// u1/index.html uses.
//
// Usage: node scripts/optimize-u1-screenshots.mjs <input-dir>
// Only the generated output is committed. <input-dir> holds:
//   u1-printer-page-1440.png, u1-printer-page-390.png   the demo's U1 page
//   filament-wide.png, filament-phone.webp             "On printers now", cropped
//   ledger-wide.png, ledger-phone.png                  the Ledger's panel, cropped
//   hero-photo.jpg   optional: the photo of the printer (HERO = "photo")

import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const inputDir = process.argv[2];
if (!inputDir) {
  console.error("Usage: node scripts/optimize-u1-screenshots.mjs <input-dir>");
  process.exit(1);
}

const outDir = path.resolve("public/u1");
await mkdir(outDir, { recursive: true });
const input = (file) => path.join(inputDir, file);

// "While it prints" shows part of the printer page: the job and the four heads.
// Check these when a new picture moves things.
const JOB_AND_HEADS = {
  wide: { left: 288, top: 229, width: 643, height: 493 },
  phone: { left: 16, top: 253, width: 358, height: 734 },
};

async function write(image, name) {
  const info = await image.webp({ quality: 82 }).toFile(path.join(outDir, name));
  console.log(`  ${name}  ${info.width}x${info.height}`);
}

/** One file per width, never scaled up; without widths, the source's own. */
async function make(file, name, widths, crop) {
  const source = () => (crop ? sharp(input(file)).extract(crop) : sharp(input(file)));
  if (!widths) return write(source(), `${name}.webp`);
  for (const width of widths) {
    await write(source().resize({ width, withoutEnlargement: true }), `${name}-${width}.webp`);
  }
}

await make("u1-printer-page-1440.png", "hero-screen", [720, 1440]);
await make("u1-printer-page-390.png", "hero-phone");
await make("u1-printer-page-1440.png", "while", undefined, JOB_AND_HEADS.wide);
await make("u1-printer-page-390.png", "while-phone", undefined, JOB_AND_HEADS.phone);
await make("filament-wide.png", "on-printers", [960, 1952]);
await make("filament-phone.webp", "on-printers-phone", [480, 1029]);
await make("ledger-wide.png", "ledger", [960, 1624]);
await make("ledger-phone.png", "ledger-phone", [480, 1074]);
if (existsSync(input("hero-photo.jpg"))) await make("hero-photo.jpg", "hero-photo", [720, 1440]);

// Social preview, 1200x630: the headline above the top of the hero picture.
// JPEG, because not every link previewer reads WebP.
const HEADLINE = "Your whole workshop in view.\nNow with all four U1 heads.";
const social = existsSync(input("hero-photo.jpg")) ? "hero-photo.jpg" : "u1-printer-page-1440.png";
const headline = await sharp({
  text: {
    text: `<span foreground="#f7f7fb">${HEADLINE}</span>`,
    font: "Inter Semi-Bold 40",
    fontfile: path.resolve("node_modules/@fontsource/inter/files/inter-latin-600-normal.woff"),
    dpi: 96,
    rgba: true,
  },
})
  .png()
  .toBuffer();
const picture = await sharp(input(social))
  .resize({ width: 1088 })
  .extract({ left: 0, top: 0, width: 1088, height: 438 })
  .toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#0b0d12" } })
  .composite([
    { input: headline, left: 56, top: 40 },
    { input: picture, left: 56, top: 192 },
  ])
  .jpeg({ quality: 88 })
  .toFile(path.join(outDir, "og.jpg"));
console.log("  og.jpg  1200x630");
