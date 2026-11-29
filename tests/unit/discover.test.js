import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DISCOVER, CATEGORIES, PICKS, discoverIn } from '../../src/js/discover.js';
import { TYPES } from '../../src/js/engine/types.js';

test('every ready-made prompt is complete in both languages', () => {
  const ids = new Set();
  for (const d of DISCOVER) {
    assert.ok(!ids.has(d.id), `duplicate ${d.id}`);
    ids.add(d.id);
    assert.ok(CATEGORIES.includes(d.cat) && d.cat !== 'picks', d.id);
    assert.ok(TYPES.includes(d.type), d.id);
    for (const lang of ['ar', 'en']) {
      for (const k of ['title', 'desc', 'lazy']) assert.ok(d[lang][k] && d[lang][k].trim(), `${d.id}/${lang}/${k}`);
      assert.ok(d[lang].title.length <= 40, `${d.id}/${lang} title too long`);
    }
  }
});

test('every category has items and the picks exist', () => {
  for (const c of CATEGORIES) assert.ok(discoverIn(c).length >= 3, c);
  assert.equal(discoverIn('picks').length, PICKS.length);
});
