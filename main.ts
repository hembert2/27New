// Entry for make.fun's "Sum up 27 November's world news in one image".
// The picture lives beside this file as entry.png; the program copies it to
// /output/entry.png. Node 22, standard library only, no network.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_BYTES = 1024 * 1024;
const MAX_SIDE = 1024;

const picture = new URL('./entry.png', import.meta.url);
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outputDir, 'entry.png');

mkdirSync(outputDir, { recursive: true });
copyFileSync(picture, target);

// The gate refuses a picture past its limits, so say so before submitting.
const bytes = readFileSync(picture);
const size = pictureSize(bytes);
const shape = size === null ? 'unknown' : `${size.width}x${size.height}`;
console.log(`entry.png: ${bytes.length} bytes, ${shape} -> ${target}`);

if (bytes.length > MAX_BYTES) {
  console.error(`entry.png is ${bytes.length} bytes, over the ${MAX_BYTES} limit`);
}

if (size === null) {
  console.error('entry.png is neither a PNG nor a JPEG');
} else if (size.width > MAX_SIDE || size.height > MAX_SIDE) {
  console.error(`entry.png is ${size.width}x${size.height}, over ${MAX_SIDE}x${MAX_SIDE}`);
}

/** Width and height from a PNG's IHDR or a JPEG's first frame header, or null. */
function pictureSize(b: Uint8Array): { width: number; height: number } | null {
  const u16 = (at: number): number => (b[at]! << 8) | b[at + 1]!;
  const u32 = (at: number): number =>
    ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length >= 24 && png.every((v, i) => b[i] === v)) {
    return { width: u32(16), height: u32(20) };
  }
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  // Walk the JPEG segments to the first frame header (SOF0 to SOF15, but DHT, JPG, DAC).
  let at = 2;
  while (at + 9 <= b.length && b[at] === 0xff) {
    const marker = b[at + 1]!;
    if (marker === 0xff) at += 1;
    else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) at += 2;
    else if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { width: u16(at + 7), height: u16(at + 5) };
    } else if (marker === 0xd9 || marker === 0xda) return null;
    else at += 2 + u16(at + 2);
  }
  return null;
}
