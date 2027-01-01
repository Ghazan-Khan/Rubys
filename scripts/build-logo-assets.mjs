// Builds the storefront logo and PWA icon files from the owner's uploaded logo.
// Usage: node scripts/build-logo-assets.mjs <source-image>
import sharp from 'sharp';
import { copyFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const src = process.argv[2] || '.cloud-attachments/ce363c7b4c20a3b783c7d5cab7518792bed92e442cac7678abb7e6a5d0afd56a.jpg';
const OUT = 'public/images';
const PUBLIC = 'public';

// 1. Keep the exact upload as the original (social images, structured data).
copyFileSync(src, path.join(OUT, 'logo-original.jpg'));

// 2. Make a transparent, tightly trimmed version. Only near-white pixels that
//    touch the outer border become transparent, so the white lettering and the
//    light details inside the plaque stay intact. Shape and proportions are kept.
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;
const alpha = new Uint8Array(width * height).fill(255);
const isBg = (i) => {
  const p = i * channels;
  return data[p] > 238 && data[p + 1] > 238 && data[p + 2] > 238;
};
const stack = [];
const push = (i) => {
  if (alpha[i] === 255 && isBg(i)) {
    alpha[i] = 0;
    stack.push(i);
  }
};
for (let x = 0; x < width; x++) {
  push(x);
  push((height - 1) * width + x);
}
for (let y = 0; y < height; y++) {
  push(y * width);
  push(y * width + width - 1);
}
while (stack.length) {
  const i = stack.pop();
  const x = i % width;
  const y = (i - x) / width;
  if (x > 0) push(i - 1);
  if (x < width - 1) push(i + 1);
  if (y > 0) push(i - width);
  if (y < height - 1) push(i + width);
}
for (let i = 0; i < width * height; i++) {
  if (alpha[i] === 0) data[i * channels + 3] = 0;
}
const transparent = await sharp(data, { raw: { width, height, channels } })
  .png()
  .toBuffer();

// Trim the empty space around the plaque, keeping a small margin.
const trimmed = await sharp(transparent).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
const pad = 24;
const trimmedPadded = await sharp(trimmed.data)
  .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer({ resolveWithObject: true });
const lw = trimmedPadded.info.width;
const lh = trimmedPadded.info.height;
const logoPng = trimmedPadded.data;

await sharp(logoPng).webp({ quality: 92 }).toFile(path.join(OUT, 'logo.webp'));
await sharp(logoPng).webp({ quality: 92 }).toFile(path.join(OUT, 'logo-dark.webp'));
await sharp(logoPng)
  .resize({ width: 800, withoutEnlargement: true })
  .png({ compressionLevel: 9 })
  .toFile(path.join(OUT, 'logo.png'));

// 3. Icons: the full logo, centred and uncropped, on a white square.
async function iconBuffer(size) {
  const margin = Math.round(size * 0.08);
  const maxW = size - margin * 2;
  const maxH = size - margin * 2;
  const scale = Math.min(maxW / lw, maxH / lh);
  const rw = Math.round(lw * scale);
  const rh = Math.round(lh * scale);
  const inner = await sharp(logoPng).resize(rw, rh, { fit: 'inside', withoutEnlargement: false }).png().toBuffer();
  return sharp({
    create: { width: size, height: size, channels: 4, background: '#FFFFFF' },
  })
    .composite([{ input: inner, gravity: 'centre' }])
    .flatten({ background: '#FFFFFF' })
    .png()
    .toBuffer();
}

async function icon(size, file) {
  await sharp(await iconBuffer(size)).toFile(path.join(PUBLIC, file));
}

await icon(192, 'icon-192.png');
await icon(512, 'icon-512.png');
await icon(180, 'apple-touch-icon.png');
await icon(32, 'favicon-32.png');
await icon(32, 'favicon-32x32.png');
await icon(16, 'favicon-16x16.png');

// favicon.ico holds 16x16 and 32x32 PNG images (supported by all modern browsers).
function icoFromPngs(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  const dir = Buffer.alloc(16 * entries.length);
  let offset = header.length + dir.length;
  entries.forEach((e, i) => {
    const at = i * 16;
    dir.writeUInt8(e.size >= 256 ? 0 : e.size, at);
    dir.writeUInt8(e.size >= 256 ? 0 : e.size, at + 1);
    dir.writeUInt8(0, at + 2);
    dir.writeUInt8(0, at + 3);
    dir.writeUInt16LE(1, at + 4);
    dir.writeUInt16LE(32, at + 6);
    dir.writeUInt32LE(e.data.length, at + 8);
    dir.writeUInt32LE(offset, at + 12);
    offset += e.data.length;
  });
  return Buffer.concat([header, dir, ...entries.map((e) => e.data)]);
}
const ico16 = await iconBuffer(16);
const ico32 = await iconBuffer(32);
writeFileSync(path.join(PUBLIC, 'favicon.ico'), icoFromPngs([
  { size: 16, data: ico16 },
  { size: 32, data: ico32 },
]));

// Next.js file-convention icons in src/app.
await icon(512, '../src/app/icon.png');
await icon(180, '../src/app/apple-icon.png');

console.log(JSON.stringify({ logoWidth: lw, logoHeight: lh, trimmedWidth: trimmed.info.width, trimmedHeight: trimmed.info.height }));
