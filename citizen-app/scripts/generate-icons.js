const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function render(size, output, maskable = false) {
  const padding = maskable ? size * 0.14 : size * 0.08;
  const cx = size / 2;
  const cy = size / 2;
  const scale = size / 512;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect x="${padding}" y="${padding}" width="${size - padding * 2}" height="${size - padding * 2}" rx="${92 * scale}" fill="#FF6B1A"/><path d="M ${155 * scale} ${260 * scale} L ${230 * scale} ${335 * scale} L ${375 * scale} ${175 * scale}" fill="none" stroke="#FFFFFF" stroke-width="${54 * scale}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  await sharp(Buffer.from(svg)).png().toFile(output);
}

(async () => {
  const icons = path.join(__dirname, '..', 'public', 'icons');
  fs.mkdirSync(icons, { recursive: true });
  await render(192, path.join(icons, 'icon-192.png'));
  await render(512, path.join(icons, 'icon-512.png'));
  await render(512, path.join(icons, 'maskable-512.png'), true);
  await render(180, path.join(__dirname, '..', 'public', 'apple-touch-icon.png'));
  console.log('Samadhan PWA icons generated');
})();
