import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DICT, translate, makeT } from '../../src/js/i18n.js';
import { TYPES, TEMPLATES, ELEMENT_KEYS } from '../../src/js/exercises.js';
import { SKILLS, MODELS } from '../../src/js/store.js';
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
    for (const m of src.matchAll(/key:\s*'([a-z0-9_]+)'/g)) used.add(m[1]);
    for (const m of src.matchAll(/(?:title|body):\s*'(ob\d_[a-z]+)'/g)) used.add(m[1]);
  }
  // Keys built from data at run time.
  for (const type of [...TYPES, 'coach']) used.add(`type_${type}`);
  for (const type of TYPES) used.add(`type_${type}_desc`);
  for (const e of ELEMENT_KEYS) {
    used.add(`el_${e}`);
    used.add(`el_${e}_hint`);
  }
  for (const s of SKILLS) used.add(`skill_${s}`);
  for (const b of ['good', 'ok', 'low']) used.add(`verdict_${b}`);
  for (const k of Object.keys(TEMPLATES.ar)) used.add(`tpl_${k}`);
  for (const m of MODELS) used.add(`model_${m}`);
  for (const tab of TABS) used.add(`tab_${tab}`);
  for (const c of ['no_key', 'network', 'timeout', 'auth', 'cors', 'billing', 'permission', 'model', 'too_large', 'rate', 'server', 'overloaded', 'bad_request', 'bad_response', 'bad_json', 'refusal', 'empty', 'unknown']) used.add(`claude_err_${c}`);
  for (const c of ['denied', 'network', 'unavailable', 'silence', 'unknown']) used.add(`speech_err_${c}`);
  const missing = [...used].filter((k) => !(k in DICT.ar));
  assert.deepEqual(missing, []);
});

test('translate fills placeholders and falls back sensibly', () => {
  assert.equal(translate('en', 'item_of', { n: 2, total: 5 }), 'Question 2 of 5');
  assert.equal(translate('ar', 'item_of', { n: 2, total: 5 }), 'سؤال 2 من 5');
  assert.equal(translate('fr', 'tab_home'), DICT.ar.tab_home);
  assert.equal(translate('en', 'no_such_key'), 'no_such_key');
  assert.equal(translate('en', 'item_of', { n: 1 }), 'Question 1 of {total}');
  let lang = 'ar';
  const t = makeT(() => lang);
  assert.equal(t('tab_home'), 'الرئيسية');
  lang = 'en';
  assert.equal(t('tab_home'), 'Home');
});
