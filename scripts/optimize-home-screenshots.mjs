#!/usr/bin/env node
// Converts the homepage's pictures of the live demo into the WebP files and the
// social image that index.html uses.
//
// Usage: node scripts/optimize-home-screenshots.mjs <input-dir>
// Only the generated output is committed. <input-dir> holds, all from
// demo.rackwall.org in the dark theme, desktop at 2x and phone at 3x:
//   hero-screen.png, hero-phone.png              the Overview
//   filament.png, printers.png, models.png       the page's list, no sidebar
//   prints.png                                   the Overview's Recent prints
//   filament-phone.png, printers-phone.png, models-phone.png, prints-phone.png

import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const inputDir = process.argv[2];
if (!inputDir) {
  console.error("Usage: node scripts/optimize-home-screenshots.mjs <input-dir>");
  process.exit(1);
}

const outDir = path.resolve("public/home");
await mkdir(outDir, { recursive: true });
const input = (name) => path.join(inputDir, `${name}.png`);

/** One file per width, never scaled up. */
async function make(name, widths) {
  for (const width of widths) {
    const info = await sharp(input(name))
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(path.join(outDir, `${name}-${width}.webp`));
    console.log(`  ${name}-${width}.webp  ${info.width}x${info.height}`);
  }
}

await make("hero-screen", [720, 1440]);
await make("hero-phone", [390, 780]);
for (const name of ["filament", "printers", "models"]) await make(name, [960, 2024]);
await make("prints", [976]);
for (const name of ["filament", "printers", "prints", "models"]) await make(`${name}-phone`, [480, 960]);

// Social preview, 1200x630: the headline above the top of the hero picture.
// JPEG, because not every link previewer reads WebP.
const headline = await sharp({
  text: {
    text: '<span foreground="#f7f7fb">Your whole 3D printing workshop,\nin view.</span>',
    font: "Inter Semi-Bold 40",
    fontfile: path.resolve("node_modules/@fontsource/inter/files/inter-latin-600-normal.woff"),
    dpi: 96,
    rgba: true,
  },
})
  .png()
  .toBuffer();
const picture = await sharp(input("hero-screen"))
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
