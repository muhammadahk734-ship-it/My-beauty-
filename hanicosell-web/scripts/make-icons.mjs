// Generates public/apple-touch-icon.png and public/og-image.jpg. Run: node scripts/make-icons.mjs
import sharp from 'sharp';
import { existsSync } from 'node:fs';

await sharp('public/favicon.svg', { density: 600 }).resize(180, 180).png().toFile('public/apple-touch-icon.png');

const hero = ['src/assets/hero-serum-cream.webp', 'src/assets/velvet-plum-peptide-serum.webp'].find(existsSync);
const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2E2E5"/><stop offset="1" stop-color="#E9D4D9"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/></svg>`);
const product = await sharp(hero).resize({ height: 630, width: 1200, fit: 'inside' }).toBuffer();
await sharp(bg).composite([{ input: product, gravity: 'center' }]).jpeg({ quality: 82 }).toFile('public/og-image.jpg');
console.log('icons written');
