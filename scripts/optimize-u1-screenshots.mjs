#!/usr/bin/env node
// Converts the cropped U1 screenshots into the WebP tiers and the social image
// that u1/index.html uses.
//
// Usage: node scripts/optimize-u1-screenshots.mjs <input-dir>
// <input-dir> holds short-head.png, ledger.png and on-printers.png, plus a
// *-phone.png crop of each. Only the generated output is committed.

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

for (const name of ["short-head", "ledger", "on-printers"]) {
  for (const [suffix, widths] of [["", [720, 1280]], ["-phone", [480, 960]]]) {
    const src = path.join(inputDir, `${name}${suffix}.png`);
    for (const width of widths) {
      const out = `${name}${suffix}-${width}.webp`;
      const info = await sharp(src).resize({ width }).webp({ quality: 82 }).toFile(path.join(outDir, out));
      console.log(`  ${out}  ${info.width}x${info.height}`);
    }
  }
}

// Social preview, 1200x630. JPEG, because not every link previewer reads WebP.
await sharp(path.join(inputDir, "short-head.png"))
  .extract(await heads(path.join(inputDir, "short-head.png")))
  .resize({ width: 1200, height: 630, fit: "contain", background: "#0b0d12" })
  .jpeg({ quality: 86 })
  .toFile(path.join(outDir, "og.jpg"));
console.log("  og.jpg  1200x630");

// The hero crop's lower part: the four heads, without the job card above them.
async function heads(src) {
  const { width, height } = await sharp(src).metadata();
  const top = Math.round(height * 0.38);
  return { left: 0, top, width, height: height - top };
}
