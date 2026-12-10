// Converts every PNG/JPG in ./assets-src into an optimised WebP in ./src/assets.
// Usage: put your images in assets-src/ (named like the `image` fields in src/data/content.js), then run `npm run images`.
import { readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'assets-src';
const OUT = 'src/assets';
const MAX_WIDTH = 1600;

await mkdir(OUT, { recursive: true });
const files = (await readdir(SRC)).filter((f) => /\.(png|jpe?g|webp|avif)$/i.test(f));
if (!files.length) console.log(`No images found in ${SRC}/`);
for (const file of files) {
  const name = path.parse(file).name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const out = path.join(OUT, `${name}.webp`);
  const info = await sharp(path.join(SRC, file))
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 82, effort: 5 })
    .toFile(out);
  console.log(`${file} -> ${out} (${info.width}x${info.height}, ${Math.round(info.size / 1024)} KB)`);
  // Smaller copies for phones (used automatically through srcset).
  for (const w of [480, 960]) {
    if (info.width <= w) continue;
    await sharp(path.join(SRC, file)).resize({ width: w }).webp({ quality: 80, effort: 5 }).toFile(path.join(OUT, `${name}-${w}w.webp`));
  }
}
