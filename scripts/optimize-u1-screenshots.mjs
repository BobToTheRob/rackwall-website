#!/usr/bin/env node
// Converts the U1 pictures into the WebP files and the social image that
// u1/index.html uses.
//
// Usage: node scripts/optimize-u1-screenshots.mjs <input-dir>
// Only the generated output is committed. <input-dir> holds:
//   hero-screen.png       the demo's U1 page, desktop, 2x
//   hero-phone.png        the same page on a phone
//   while.png             the U1's card on a phone
//   ledger.png            the Ledger, 1440x900
//   on-printers.png       the filament page, 1440x900
//   ledger-phone.png, on-printers-phone.png   390 wide
//   hero-photo.jpg        optional: the photo of the printer (HERO = "photo")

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

// The part of each desktop page that sits beside the text: no sidebar. Check
// these when a new picture moves things.
const CROPS = {
  ledger: { left: 289, top: 454, width: 611, height: 402 },
  "on-printers": { left: 285, top: 480, width: 1094, height: 354 },
};

async function write(image, name) {
  const info = await image.webp({ quality: 82 }).toFile(path.join(outDir, name));
  console.log(`  ${name}  ${info.width}x${info.height}`);
}

/** Two widths of one picture, never scaled up. */
async function tiers(file, name, widths, crop) {
  for (const width of widths) {
    let image = sharp(input(file));
    if (crop) image = image.extract(crop);
    // The file keeps its tier's name even when the source is narrower.
    await write(image.resize({ width, withoutEnlargement: true }), `${name}-${width}.webp`);
  }
}

await tiers("hero-screen.png", "hero-screen", [720, 1440]);
await tiers("hero-phone.png", "hero-phone", [480, 960]);
await tiers("while.png", "while", [480, 960]);
for (const [name, crop] of Object.entries(CROPS)) {
  await tiers(`${name}.png`, name, [720, 1440], crop);
  await write(sharp(input(`${name}-phone.png`)), `${name}-phone.webp`);
}
if (existsSync(input("hero-photo.jpg"))) await tiers("hero-photo.jpg", "hero-photo", [720, 1440]);

// Social preview, 1200x630. JPEG, because not every link previewer reads WebP.
const social = existsSync(input("hero-photo.jpg")) ? "hero-photo.jpg" : "hero-screen.png";
await sharp(input(social))
  .resize({ width: 1200, height: 630, fit: "cover", position: "top" })
  .jpeg({ quality: 86 })
  .toFile(path.join(outDir, "og.jpg"));
console.log("  og.jpg  1200x630");
