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
  assert.doesNotMatch(fs.readFileSync('scripts/patch-android.mjs', 'utf8'), /RecognitionService/);
});

test('package.json and version.json agree', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const v = JSON.parse(fs.readFileSync('version.json', 'utf8'));
  assert.equal(pkg.version, v.version);
  assert.ok(Array.isArray(v.notes) && v.notes.length > 0);
});

test('the phone opens the tool in a full-screen browser tab, not an embedded WebView', () => {
  const js = fs.readFileSync('src/js/main.js', 'utf8');
  // 3.1.0's embedded WebView showed a blank page after signing in to Claude
  assert.doesNotMatch(js, /openInWebView\(/);
  assert.match(js, /openInSystemBrowser\(/);
  assert.match(js, /viewStyle: AndroidViewStyle\.FULL_SCREEN/);
  assert.match(js, /showTitle: true/);
  assert.match(js, /hideToolbarOnScroll: true/);
});

test('the Android build raises the minimum version the in-app browser needs', () => {
  const plugin = fs.readFileSync('node_modules/@capacitor/inappbrowser/README.md', 'utf8');
  const needed = Number(plugin.match(/minSdkVersion = (\d+)/)[1]);
  const script = fs.readFileSync('scripts/patch-android.mjs', 'utf8');
  const raised = Number(script.match(/const MIN_SDK = (\d+)/)[1]);
  assert.ok(raised >= needed, `patch-android sets ${raised}, the plugin needs ${needed}`);
});

test('the Android build removes every permission the browser library declares (internet only)', () => {
  const script = fs.readFileSync('scripts/patch-android.mjs', 'utf8');
  // what io.ionic.libs:ioninappbrowser-android declares, as seen in the 3.1.0 APK
  const declared = ['CAMERA', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS'];
  for (const p of declared) assert.match(script, new RegExp(`'${p}'`), `${p} is not removed`);
  assert.match(script, /tools:node="remove"/);
});
