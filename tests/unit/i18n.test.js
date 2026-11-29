import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DICT, translate, makeT } from '../../src/js/i18n.js';
import { TYPE_CHOICES } from '../../src/js/engine/types.js';
import { ENGINES, OUT_LANGS, MODES, THEMES, VERSION_KINDS } from '../../src/js/store.js';
import { CATEGORIES } from '../../src/js/discover.js';
import { TABS } from '../../src/js/router.js';

test('Arabic and English have exactly the same keys, none empty', () => {
  const ar = Object.keys(DICT.ar).sort();
  const en = Object.keys(DICT.en).sort();
  assert.deepEqual(ar.filter((k) => !en.includes(k)), [], 'missing in en');
  assert.deepEqual(en.filter((k) => !ar.includes(k)), [], 'missing in ar');
  for (const lang of ['ar', 'en']) for (const [k, v] of Object.entries(DICT[lang])) assert.ok(v.trim(), `${lang}.${k} is empty`);
});

test('placeholders match between languages', () => {
  const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k of Object.keys(DICT.ar)) assert.equal(ph(DICT.ar[k]), ph(DICT.en[k]), k);
});

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
}

test('every key the code uses exists', () => {
  const used = new Set();
  for (const file of walk('src/js').filter((f) => f.endsWith('.js'))) {
    const src = fs.readFileSync(file, 'utf8');
    for (const m of src.matchAll(/\bt\(\s*'([a-z0-9_-]+)'/g)) used.add(m[1]);
    for (const m of src.matchAll(/(?:title|body):\s*'(ob\d_[a-z]+)'/g)) used.add(m[1]);
    for (const m of src.matchAll(/'(preset_\d)'/g)) used.add(m[1]);
  }
  // Keys built from data at run time.
  for (const k of TYPE_CHOICES) {
    used.add(`type_${k}`);
    used.add(`type_${k}_desc`);
  }
  for (const e of ENGINES) {
    used.add(`engine_${e}`);
    used.add(`engine_${e}_desc`);
  }
  for (const tab of TABS) used.add(`tab_${tab}`);
  for (const c of CATEGORIES) used.add(`cat_${c}`);
  for (const l of OUT_LANGS) used.add(`out_${l}`);
  for (const m of MODES) used.add(`mode_${m}`);
  for (const th of THEMES) used.add(`theme_${th}`);
  for (const k of VERSION_KINDS) used.add(`version_kind_${k}`);
  for (const k of ['improve', 'context', 'versions', 'settings']) used.add(`p_tab_${k}`);
  for (const k of ['next', 'wild']) used.add(`next_kind_${k}`);
  for (const n of [1, 2, 3, 4]) used.add(`ph_${n}`);
  for (const n of [1, 2, 3]) used.add(`writing_${n}`);
  for (const c of ['no_key', 'network', 'timeout', 'auth', 'cors', 'billing', 'permission', 'model', 'too_large', 'rate', 'server', 'overloaded', 'bad_request', 'bad_response', 'refusal', 'empty', 'unknown']) used.add(`claude_err_${c}`);
  for (const c of ['denied', 'network', 'unavailable', 'silence', 'unknown']) used.add(`speech_err_${c}`);
  const missing = [...used].filter((k) => !(k in DICT.ar));
  assert.deepEqual(missing, []);
});

test('translate fills placeholders and falls back sensibly', () => {
  assert.equal(translate('en', 'copied_n', { n: 3 }), 'Copied 3 times');
  assert.equal(translate('ar', 'copied_n', { n: 3 }), 'اتنسخ 3 مرة');
  assert.equal(translate('fr', 'tab_home'), DICT.ar.tab_home);
  assert.equal(translate('en', 'no_such_key'), 'no_such_key');
  assert.equal(translate('en', 'import_done', { p: 1 }), 'Added 1 prompts and {m} instructions.');
  let lang = 'ar';
  const t = makeT(() => lang);
  assert.equal(t('tab_home'), 'جديد');
  lang = 'en';
  assert.equal(t('tab_home'), 'New');
});
