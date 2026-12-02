// Build-time check for partner logos that are white (or near-white) on a transparent
// background. Those vanish on the light trust strip, so TrustStrip inverts them.
// Opaque logos (e.g. JPEGs on a white box) and coloured badges are left alone.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { memo } from './memo';

const MIN_TRANSPARENT = 0.2; // share of fully/mostly transparent pixels
const MIN_NEAR_WHITE = 0.9; // share of the visible pixels that are near-white

async function load(src: string): Promise<Buffer> {
  if (/^https?:\/\//.test(src)) {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }
  // Site-relative path (demo fixtures) -> file in public/ (builds run from the project root).
  return readFile(join(process.cwd(), 'public', src));
}

/** True when the logo is mostly white on transparency. Never throws (false on error). */
export const isLightLogo = (src: string): Promise<boolean> =>
  !src
    ? Promise.resolve(false)
    : memo(`logo-tone:${src}`, async () => {
        try {
          const { data } = await sharp(await load(src))
            .resize({ width: 96, height: 96, fit: 'inside' })
            .ensureAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true });
          let total = 0;
          let transparent = 0;
          let nearWhite = 0;
          for (let i = 0; i < data.length; i += 4) {
            total++;
            if (data[i + 3] < 32) transparent++;
            else if (data[i] > 225 && data[i + 1] > 225 && data[i + 2] > 225) nearWhite++;
          }
          const visible = total - transparent;
          return visible > 0 && transparent / total >= MIN_TRANSPARENT && nearWhite / visible >= MIN_NEAR_WHITE;
        } catch (err) {
          console.warn(`[cms] Could not analyse logo ${src}:`, err);
          return false;
        }
      });
