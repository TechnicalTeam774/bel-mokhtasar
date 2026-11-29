// Builds the www/ folder that Capacitor packs into the Android app:
// bundles src/js into one script, adds the Arabic font files so the app works
// offline, and stamps the version from version.json. Fails loudly if anything
// expected is missing, so a broken build never reaches the APK.
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const OUT = 'www';
const FONT_PKG = 'node_modules/@fontsource/ibm-plex-sans-arabic';
const WEIGHTS = [400, 500, 600, 700];
const SUBSETS = ['arabic', 'latin'];

const { version } = JSON.parse(fs.readFileSync('version.json', 'utf8'));
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`version.json has an invalid version: "${version}"`);
  process.exit(1);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(`${OUT}/fonts`, { recursive: true });

// Fonts: only woff2, only the Arabic and Latin subsets the app needs.
let fontCss = '';
for (const subset of SUBSETS) {
  for (const w of WEIGHTS) {
    const css = fs.readFileSync(path.join(FONT_PKG, `${subset}-${w}.css`), 'utf8');
    const file = `ibm-plex-sans-arabic-${subset}-${w}-normal.woff2`;
    fs.copyFileSync(path.join(FONT_PKG, 'files', file), path.join(OUT, 'fonts', file));
    fontCss += css
      .replace(/src:[^;]+;/, `src: url(fonts/${file}) format('woff2');`)
      .replace(/\/\*[^*]*\*\//g, '')
      .trim() + '\n';
  }
}
fs.writeFileSync(`${OUT}/app.css`, `${fontCss}\n${fs.readFileSync('src/styles/app.css', 'utf8')}`);

fs.copyFileSync('src/index.html', `${OUT}/index.html`);

// Web version: manifest and home-screen icons (harmless inside the Android app).
fs.cpSync('web', OUT, { recursive: true });

await build({
  entryPoints: ['src/js/main.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020', 'chrome89'],
  outfile: `${OUT}/app.js`,
  define: { __APP_VERSION__: JSON.stringify(version) },
  legalComments: 'none',
  logLevel: 'warning',
});

// The service worker caches every file of this build under a cache named after the version.
const files = [];
(function walk(dir) {
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, d.name);
    if (d.isDirectory()) walk(full);
    else files.push(path.relative(OUT, full).split(path.sep).join('/'));
  }
})(OUT);
const sw = fs.readFileSync('src/sw.js', 'utf8')
  .replace("'__APP_VERSION__'", JSON.stringify(version))
  .replace('__APP_FILES__', JSON.stringify(files.sort()));
if (sw.includes('__APP_')) {
  console.error('sw.js placeholders were not filled');
  process.exit(1);
}
fs.writeFileSync(`${OUT}/sw.js`, sw);

for (const f of ['index.html', 'app.js', 'app.css', 'sw.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png']) {
  if (!fs.existsSync(path.join(OUT, f)) || fs.statSync(path.join(OUT, f)).size === 0) {
    console.error(`www/${f} was not produced`);
    process.exit(1);
  }
}
const fonts = fs.readdirSync(`${OUT}/fonts`).length;
if (fonts !== WEIGHTS.length * SUBSETS.length) {
  console.error(`expected ${WEIGHTS.length * SUBSETS.length} font files, found ${fonts}`);
  process.exit(1);
}
console.log(`www ready (v${version}, app.js ${(fs.statSync(`${OUT}/app.js`).size / 1024).toFixed(0)} KB)`);
