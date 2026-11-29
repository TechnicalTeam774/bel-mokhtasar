import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

function pngSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('ascii', 1, 4), 'PNG', `${file} is not a PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

test('the web manifest is valid and its icons exist at the stated sizes', () => {
  const m = JSON.parse(fs.readFileSync('web/manifest.webmanifest', 'utf8'));
  assert.equal(m.name, 'بالمختصر');
  assert.equal(m.start_url, './');
  assert.equal(m.scope, './');
  assert.equal(m.display, 'standalone');
  assert.equal(m.dir, 'rtl');
  assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
  for (const icon of m.icons) {
    const [w, h] = icon.sizes.split('x').map(Number);
    assert.deepEqual(pngSize(`web/${icon.src}`), [w, h], icon.src);
  }
  assert.deepEqual(pngSize('web/icons/apple-touch-icon.png'), [180, 180]);
});

test('the page links the manifest and icons', () => {
  const html = fs.readFileSync('src/index.html', 'utf8');
  assert.match(html, /<link rel="manifest" href="manifest.webmanifest">/);
  assert.match(html, /apple-touch-icon\.png/);
});

test('the service worker template has its placeholders and leaves other hosts alone', () => {
  const sw = fs.readFileSync('src/sw.js', 'utf8');
  assert.match(sw, /'__APP_VERSION__'/);
  assert.match(sw, /__APP_FILES__/);
  assert.match(sw, /origin !== self\.location\.origin\) return/);
  assert.match(sw, /req\.method !== 'GET'/);
});
