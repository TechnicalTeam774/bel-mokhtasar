import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TOOL_URL } from '../../src/js/config.js';

test('the tool link is a claude.ai page over https', () => {
  assert.match(TOOL_URL, /^https:\/\/claude\.ai\/artifact\/[A-Za-z0-9]{10,40}$/);
});

test('the fallback link in the page is the same link', () => {
  const html = fs.readFileSync('src/index.html', 'utf8');
  assert.ok(html.includes(`href="${TOOL_URL}"`));
  assert.ok(html.includes(`>${TOOL_URL.replace('https://', '')}</a>`));
});

test('the app ships only the plugins it uses (no microphone permission)', () => {
  const { dependencies } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.deepEqual(Object.keys(dependencies).sort(), ['@capacitor/android', '@capacitor/browser', '@capacitor/core']);
  assert.doesNotMatch(fs.readFileSync('scripts/patch-android.mjs', 'utf8'), /RecognitionService|RECORD_AUDIO/);
});

test('package.json and version.json agree', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const v = JSON.parse(fs.readFileSync('version.json', 'utf8'));
  assert.equal(pkg.version, v.version);
  assert.ok(Array.isArray(v.notes) && v.notes.length > 0);
});
