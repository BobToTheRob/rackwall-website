#!/usr/bin/env node
// Converts the U1 pictures into the WebP tiers and the social image that
// u1/index.html uses.
//
// Usage: node scripts/optimize-u1-screenshots.mjs <input-dir>
// <input-dir> holds short-head.png, ledger.png and on-printers.png (1440 wide
// or more), and ledger-phone.png and on-printers-phone.png (390 wide). Only the
// generated output is committed.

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
  for (const width of [720, 1440]) {
    const out = `${name}-${width}.webp`;
    const info = await sharp(path.join(inputDir, `${name}.png`))
      .resize({ width })
      .webp({ quality: 82 })
      .toFile(path.join(outDir, out));
    console.log(`  ${out}  ${info.width}x${info.height}`);
  }
}

// Phone pictures are kept at their own width: scaling them up adds nothing.
for (const name of ["ledger", "on-printers"]) {
  const out = `${name}-phone.webp`;
  const info = await sharp(path.join(inputDir, `${name}-phone.png`))
    .webp({ quality: 82 })
    .toFile(path.join(outDir, out));
  console.log(`  ${out}  ${info.width}x${info.height}`);
}

// Social preview, 1200x630, trimming the hero's top and bottom margins. JPEG,
// because not every link previewer reads WebP.
await sharp(path.join(inputDir, "short-head.png"))
  .resize({ width: 1200, height: 630, fit: "cover" })
  .jpeg({ quality: 86 })
  .toFile(path.join(outDir, "og.jpg"));
console.log("  og.jpg  1200x630");
