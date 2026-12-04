// Generates responsive WebP copies of every JPEG in public/images and writes
// src/imageManifest.json, which the <Photo> component reads to build srcset.
// The original JPEGs stay untouched: they are the licensed source files and
// the fallback for browsers without WebP support.
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join, parse } from 'node:path';
import sharp from 'sharp';

const SOURCE_DIR = 'public/images';
const OUTPUT_DIR = join(SOURCE_DIR, 'optimized');
const MANIFEST = 'src/imageManifest.json';
const TARGET_WIDTHS = [480, 960, 1440];
const QUALITY = 72;

await rm(OUTPUT_DIR, { recursive: true, force: true });
await mkdir(OUTPUT_DIR, { recursive: true });

const manifest = {};
const files = (await readdir(SOURCE_DIR)).filter((file) => /\.jpe?g$/i.test(file)).sort();

for (const file of files) {
  const input = join(SOURCE_DIR, file);
  const { width: original } = await sharp(input).metadata();
  if (!original) throw new Error('Could not read the width of ' + input);
  const widths = [...new Set(TARGET_WIDTHS.map((width) => Math.min(width, original)))];
  const variants = [];
  for (const width of widths) {
    const name = `${parse(file).name}-${width}.webp`;
    const info = await sharp(input).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: QUALITY }).toFile(join(OUTPUT_DIR, name));
    variants.push({ src: `/images/optimized/${name}`, width });
    console.log(`${name.padEnd(28)} ${(info.size / 1024).toFixed(0).padStart(4)} KB`);
  }
  manifest[`/images/${file}`] = variants;
}

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Wrote ${MANIFEST} for ${files.length} images.`);
