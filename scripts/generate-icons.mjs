// Renders the app icons (gold top-hat crest on black) into public/icons.
// Run with: npm run icons
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const OUT = fileURLToPath(new URL('../public/icons/', import.meta.url));

function sparkle(x, y, s) {
  const k = s * 0.22;
  return `M${x} ${y - s}L${x + k} ${y - k}L${x + s} ${y}L${x + k} ${y + k}L${x} ${y + s}L${x - k} ${y + k}L${x - s} ${y}L${x - k} ${y - k}Z`;
}

/** `scale` shrinks the crest so maskable icons keep it inside Android's safe zone. */
function svg(scale) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f6e7c1"/><stop offset="0.5" stop-color="#d4af6a"/><stop offset="1" stop-color="#9c7637"/>
    </linearGradient>
    <radialGradient id="bg" cx="0.5" cy="0.4" r="0.75">
      <stop offset="0" stop-color="#231f2a"/><stop offset="1" stop-color="#09080b"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <circle cx="256" cy="256" r="204" fill="none" stroke="url(#g)" stroke-width="5"/>
    <circle cx="256" cy="256" r="186" fill="none" stroke="url(#g)" stroke-width="2" opacity="0.5"/>
    <ellipse cx="256" cy="330" rx="118" ry="22" fill="#0d0c10" stroke="url(#g)" stroke-width="9"/>
    <path d="M190 330 L195 172 Q196.5 152 216 152 H296 Q315.5 152 317 172 L322 330 Z" fill="#0d0c10" stroke="url(#g)" stroke-width="9" stroke-linejoin="round"/>
    <path d="M193 262 H319 L320.4 294 H191.6 Z" fill="url(#g)"/>
    <path d="M138 330 A118 22 0 0 0 374 330" fill="none" stroke="url(#g)" stroke-width="9"/>
    <path d="M214 176 L210 250" stroke="#f6e7c1" stroke-width="7" stroke-linecap="round" opacity="0.3"/>
    <g fill="url(#g)">
      <path d="${sparkle(256, 108, 16)}"/>
      <path d="${sparkle(210, 122, 8)}"/>
      <path d="${sparkle(302, 122, 8)}"/>
    </g>
  </g>
</svg>`;
}

const ICONS = [
  { file: 'icon-192.png', size: 192, scale: 1 },
  { file: 'icon-512.png', size: 512, scale: 1 },
  { file: 'maskable-512.png', size: 512, scale: 0.8 },
  { file: 'apple-touch-icon.png', size: 180, scale: 0.9 },
];

mkdirSync(OUT, { recursive: true });
for (const { file, size, scale } of ICONS) {
  await sharp(Buffer.from(svg(scale))).resize(size, size).png().toFile(join(OUT, file));
  console.log(`wrote public/icons/${file}`);
}
