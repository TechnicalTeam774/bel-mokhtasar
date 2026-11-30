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

test('the app ships only the plugins it uses (no speech plugin)', () => {
  const { dependencies } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.deepEqual(Object.keys(dependencies).sort(), ['@capacitor/android', '@capacitor/core', '@capacitor/inappbrowser']);
  assert.doesNotMatch(fs.readFileSync('scripts/patch-android.mjs', 'utf8'), /RecognitionService|RECORD_AUDIO/);
});

test('package.json and version.json agree', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const v = JSON.parse(fs.readFileSync('version.json', 'utf8'));
  assert.equal(pkg.version, v.version);
  assert.ok(Array.isArray(v.notes) && v.notes.length > 0);
});

test('the in-app view uses the sign-in steps that work inside an app', () => {
  const html = fs.readFileSync('src/index.html', 'utf8');
  assert.match(html, /Continue with email/);
  const js = fs.readFileSync('src/js/main.js', 'utf8');
  assert.match(js, /openInWebView/);
  assert.match(js, /openInSystemBrowser/);
  assert.match(js, /hardwareBack: true/);
  // the sign-in must survive closing the view
  assert.match(js, /clearCache: false/);
  assert.match(js, /clearSessionCache: false/);
  assert.match(js, /AndroidViewStyle\.FULL_SCREEN/);
});

test('the Android build raises the minimum version the in-app browser needs', () => {
  const plugin = fs.readFileSync('node_modules/@capacitor/inappbrowser/README.md', 'utf8');
  const needed = Number(plugin.match(/minSdkVersion = (\d+)/)[1]);
  const script = fs.readFileSync('scripts/patch-android.mjs', 'utf8');
  const raised = Number(script.match(/const MIN_SDK = (\d+)/)[1]);
  assert.ok(raised >= needed, `patch-android sets ${raised}, the plugin needs ${needed}`);
});

test('the Android build removes the camera and location permissions the browser library declares', () => {
  const script = fs.readFileSync('scripts/patch-android.mjs', 'utf8');
  for (const p of ['CAMERA', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION']) assert.match(script, new RegExp(`'${p}'`));
  assert.match(script, /tools:node="remove"/);
});
