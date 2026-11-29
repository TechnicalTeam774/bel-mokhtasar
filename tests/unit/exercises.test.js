import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANK, TYPES, TEMPLATES, ELEMENT_KEYS, buildSession, dailyPick, itemsOf, seeded, byId } from '../../src/js/exercises.js';
import { scoreStructure, scoreCorrection, scoreShorten, factsFor, wordCount } from '../../src/js/scoring.js';

const LANGS = ['ar', 'en'];

test('ids are unique and every type has items', () => {
  const ids = BANK.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const type of TYPES) assert.ok(itemsOf(type).length >= 4, type);
  assert.equal(byId('g1').type, 'gap');
  assert.equal(byId('nope'), null);
});

test('every item has both languages with the fields its type needs', () => {
  const fields = { gap: ['text', 'why'], structure: ['messy', 'model'], correct: ['scenario', 'model'], shorten: ['long', 'model'], speak: ['scenario', 'hint'] };
  for (const item of BANK) {
    for (const lang of LANGS) {
      for (const f of fields[item.type]) assert.ok(item[lang] && item[lang][f] && item[lang][f].trim(), `${item.id}.${lang}.${f}`);
    }
    if (item.type === 'gap') assert.ok(ELEMENT_KEYS.includes(item.answer), item.id);
    if (item.type === 'correct') assert.ok(item.must.length && item.must.every((g) => g.length), item.id);
    if (item.type === 'shorten') assert.ok(item.maxWords > 0, item.id);
    if (item.type === 'speak') assert.ok(item.seconds >= 30, item.id);
  }
});

test('gap answers are spread over the five elements', () => {
  const answers = new Set(itemsOf('gap').map((x) => x.answer));
  assert.deepEqual([...answers].sort(), [...ELEMENT_KEYS].sort());
});

test('every structure model answer keeps its facts and scores well', () => {
  for (const item of itemsOf('structure')) {
    for (const lang of LANGS) {
      const r = scoreStructure(item, item[lang].model, lang);
      assert.ok(r.score >= 80, `${item.id}.${lang} scored ${r.score}: ${JSON.stringify(r.parts)}`);
      assert.ok(r.parts.every((p) => p.ok), `${item.id}.${lang} ${JSON.stringify(r.parts)}`);
      const messy = scoreStructure(item, item[lang].messy, lang);
      assert.ok(messy.score < r.score, `${item.id}.${lang} messy ${messy.score} >= model ${r.score}`);
    }
  }
});

test('every correction model answer pinpoints the fix', () => {
  for (const item of itemsOf('correct')) {
    for (const lang of LANGS) {
      const r = scoreCorrection(item, item[lang].model);
      assert.ok(r.score >= 90, `${item.id}.${lang} scored ${r.score}`);
    }
  }
});

test('every shorten model answer fits the limit and keeps the facts', () => {
  for (const item of itemsOf('shorten')) {
    for (const lang of LANGS) {
      assert.ok(wordCount(item[lang].model) <= item.maxWords, `${item.id}.${lang} model has ${wordCount(item[lang].model)} words`);
      assert.ok(wordCount(item[lang].long) > item.maxWords, `${item.id}.${lang} long text is already short`);
      const r = scoreShorten(item, item[lang].model, lang);
      assert.ok(r.score >= 85, `${item.id}.${lang} scored ${r.score}`);
      for (const f of factsFor(item, lang)) assert.ok(r.parts[1].ok, `${item.id}.${lang} lost ${f}`);
    }
  }
});

test('buildSession returns distinct items and prefers ones not done recently', () => {
  const s = buildSession('gap', { size: 5, rand: seeded(7) });
  assert.equal(s.length, 5);
  assert.equal(new Set(s.map((x) => x.id)).size, 5);
  const recent = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'];
  const fresh = buildSession('gap', { size: 4, recentIds: recent, rand: seeded(3) });
  assert.ok(fresh.every((x) => !recent.includes(x.id)), fresh.map((x) => x.id).join());
  assert.equal(buildSession('correct', { size: 50 }).length, itemsOf('correct').length);
});

test('dailyPick is stable for a day and always valid', () => {
  assert.deepEqual(dailyPick('2026-11-29'), dailyPick('2026-11-29'));
  for (let d = 1; d <= 28; d += 1) {
    const p = dailyPick(`2026-12-${String(d).padStart(2, '0')}`);
    assert.ok(TYPES.includes(p.type));
    assert.equal(p.size, 3);
  }
});

test('templates exist for the same five request types in both languages', () => {
  assert.deepEqual(Object.keys(TEMPLATES.ar), Object.keys(TEMPLATES.en));
  assert.deepEqual(Object.keys(TEMPLATES.ar), ['email', 'diff', 'tool', 'explain', 'request']);
});
