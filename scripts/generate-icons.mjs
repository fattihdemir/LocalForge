/**
 * LocalForge Icon Generator
 * Generates all required icon formats from a source PNG.
 */
import sharp from 'sharp';
import pngToIco from 'png-to-ico';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_IMAGE = process.argv[2]; // pass source image path as arg

if (!SRC_IMAGE || !fs.existsSync(SRC_IMAGE)) {
  console.error('❌ Usage: node scripts/generate-icons.mjs <source-image.jpg|png>');
  process.exit(1);
}

const TAURI_ICONS_DIR = path.join(ROOT, 'src-tauri', 'icons');
const PUBLIC_DIR = path.join(ROOT, 'public');

// Ensure directories exist
fs.mkdirSync(TAURI_ICONS_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

async function resizePng(size, destPath) {
  await sharp(SRC_IMAGE)
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(destPath);
  console.log(`✅ ${path.basename(destPath)} (${size}x${size})`);
}

async function main() {
  console.log(`\n📂 Source: ${SRC_IMAGE}`);
  console.log('🔄 Generating icons...\n');

  // ── Tauri PNG icons ───────────────────────────────────────────────────────
  await resizePng(32,   path.join(TAURI_ICONS_DIR, '32x32.png'));
  await resizePng(64,   path.join(TAURI_ICONS_DIR, '64x64.png'));
  await resizePng(128,  path.join(TAURI_ICONS_DIR, '128x128.png'));
  await resizePng(256,  path.join(TAURI_ICONS_DIR, '128x128@2x.png'));
  await resizePng(512,  path.join(TAURI_ICONS_DIR, 'icon.png'));       // master

  // ── Windows Store / UWP logos ─────────────────────────────────────────────
  await resizePng(30,   path.join(TAURI_ICONS_DIR, 'Square30x30Logo.png'));
  await resizePng(44,   path.join(TAURI_ICONS_DIR, 'Square44x44Logo.png'));
  await resizePng(71,   path.join(TAURI_ICONS_DIR, 'Square71x71Logo.png'));
  await resizePng(89,   path.join(TAURI_ICONS_DIR, 'Square89x89Logo.png'));
  await resizePng(107,  path.join(TAURI_ICONS_DIR, 'Square107x107Logo.png'));
  await resizePng(142,  path.join(TAURI_ICONS_DIR, 'Square142x142Logo.png'));
  await resizePng(150,  path.join(TAURI_ICONS_DIR, 'Square150x150Logo.png'));
  await resizePng(284,  path.join(TAURI_ICONS_DIR, 'Square284x284Logo.png'));
  await resizePng(310,  path.join(TAURI_ICONS_DIR, 'Square310x310Logo.png'));
  await resizePng(50,   path.join(TAURI_ICONS_DIR, 'StoreLogo.png'));

  // ── Windows .ico (multi-resolution: 16,32,48,64,128,256) ─────────────────
  const icoSizes = [16, 32, 48, 64, 128, 256];
  const icoBufs = await Promise.all(
    icoSizes.map(s =>
      sharp(SRC_IMAGE)
        .resize(s, s, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer()
    )
  );
  const icoBuffer = await pngToIco(icoBufs);
  fs.writeFileSync(path.join(TAURI_ICONS_DIR, 'icon.ico'), icoBuffer);
  console.log('✅ icon.ico (16,32,48,64,128,256 multi-res)');

  // ── macOS .icns  (basic PNG → renamed, Tauri handles actual ICNS on mac) ──
  // Copy the 512px PNG as icns placeholder (proper ICNS requires Mac tooling)
  fs.copyFileSync(
    path.join(TAURI_ICONS_DIR, 'icon.png'),
    path.join(TAURI_ICONS_DIR, 'icon.icns')
  );
  console.log('✅ icon.icns (placeholder – build on macOS for full format)');

  // ── Web favicons (public/) ────────────────────────────────────────────────
  await resizePng(32, path.join(PUBLIC_DIR, 'favicon.png'));
  fs.copyFileSync(path.join(TAURI_ICONS_DIR, 'icon.ico'), path.join(PUBLIC_DIR, 'favicon.ico'));
  console.log('✅ public/favicon.ico');

  // ── SVG wrapper (embeds the PNG as data URI for web use) ─────────────────
  const pngBase64 = fs.readFileSync(path.join(TAURI_ICONS_DIR, 'icon.png')).toString('base64');
  const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
  <image width="512" height="512" xlink:href="data:image/png;base64,${pngBase64}"/>
</svg>`;
  fs.writeFileSync(path.join(PUBLIC_DIR, 'logo.svg'), svgContent);
  console.log('✅ public/logo.svg');

  console.log('\n🎉 All icons generated successfully!\n');
  console.log('📁 Tauri icons:', TAURI_ICONS_DIR);
  console.log('📁 Web icons:  ', PUBLIC_DIR);
}

main().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
