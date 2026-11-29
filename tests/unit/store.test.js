import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryAdapter, migrate, defaults, sanitizePrompt, withVersion, currentText, DATA_KEY, API_KEY, LIMITS, MODELS } from '../../src/js/store.js';

const T0 = '2026-11-29T10:00:00.000Z';

test('defaults start dark, Arabic, with Haiku and memory on', () => {
  const d = defaults();
  assert.equal(d.v, 2);
  assert.deepEqual(d.settings, { lang: 'ar', speechLang: 'ar-EG', theme: 'dark', model: MODELS[0], outLang: 'auto', useMemory: true, onboarded: false });
  assert.deepEqual([d.prompts, d.ideas, d.memories], [[], [], []]);
});

test('data from the practice app (v1) keeps its settings and shows the new intro once', () => {
  const v1 = { v: 1, settings: { lang: 'en', speechLang: 'en-US', theme: 'system', dailyGoal: 3, model: 'claude-sonnet-5-5', onboarded: true }, attempts: [{ id: 'g1', score: 80 }], skills: { goal: 70 } };
  const m = migrate(v1, T0);
  assert.deepEqual(m.settings, { lang: 'en', speechLang: 'en-US', theme: 'dark', model: 'claude-sonnet-5-5', outLang: 'auto', useMemory: true, onboarded: false });
  assert.equal('attempts' in m, false);
  assert.equal('skills' in m, false);
  const again = migrate(m, T0);
  assert.equal(again.settings.theme, 'dark');
  assert.equal(migrate({ ...m, settings: { ...m.settings, theme: 'system', onboarded: true } }, T0).settings.theme, 'system');
});

test('broken data falls back to safe values', () => {
  assert.deepEqual(migrate(null), defaults());
  const m = migrate({ v: 2, settings: { lang: 'fr', theme: 'pink', model: 'gpt', outLang: 'de', useMemory: 'yes' }, prompts: [null, { lazy: '' }, { lazy: 'ok', type: 'weird', versions: [{ text: '' }, { text: 'v1', kind: 'nope' }] }], memories: [{ text: '' }, { text: 'm1' }], ideas: [{ title: 'x' }] }, T0);
  assert.equal(m.settings.lang, 'ar');
  assert.equal(m.settings.theme, 'dark');
  assert.equal(m.settings.model, MODELS[0]);
  assert.equal(m.settings.outLang, 'auto');
  assert.equal(m.settings.useMemory, true);
  assert.equal(m.prompts.length, 1);
  assert.equal(m.prompts[0].type, 'standard');
  assert.deepEqual(m.prompts[0].versions.map((v) => [v.text, v.kind]), [['v1', 'initial']]);
  assert.equal(m.prompts[0].current, 0);
  assert.equal(m.memories.length, 1);
  assert.equal(m.memories[0].on, true);
  assert.deepEqual(m.ideas, []);
});

test('sanitizePrompt keeps valid parts and limits sizes', () => {
  const p = sanitizePrompt({
    lazy: 'x'.repeat(LIMITS.lazyChars + 50),
    versions: Array.from({ length: 20 }, (_, i) => ({ text: `v${i}`, kind: 'refine', engine: 'offline' })),
    current: 99,
    questions: [{ q: 'q?', options: ['a', '', 'b', 'c', 'd', 'e'], id: 'k' }, { q: '' }],
    answers: [{ q: 'q', a: 'a' }, { q: 'q', a: '' }],
    next: [{ kind: 'wild', title: 't', request: 'r' }, { title: 'no request' }],
    fill: { name: 'v', bad: 3 },
    copies: -2,
  }, T0);
  assert.equal(p.lazy.length, LIMITS.lazyChars);
  assert.equal(p.versions.length, LIMITS.versions);
  assert.equal(p.versions.at(-1).text, 'v19');
  assert.equal(p.current, LIMITS.versions - 1);
  assert.deepEqual(p.questions, [{ q: 'q?', options: ['a', 'b', 'c', 'd'], id: 'k' }]);
  assert.deepEqual(p.answers, [{ q: 'q', a: 'a' }]);
  assert.deepEqual(p.next, [{ kind: 'wild', title: 't', desc: '', request: 'r' }]);
  assert.deepEqual(p.fill, { name: 'v' });
  assert.equal(p.copies, 0);
  assert.equal(sanitizePrompt({ lazy: '  ' }), null);
});

test('withVersion appends and makes it current', () => {
  const p = sanitizePrompt({ lazy: 'x' }, T0);
  const a = withVersion(p, { kind: 'initial', text: 'one', engine: 'offline' }, T0);
  const b = withVersion(a, { kind: 'refine', text: 'two', engine: 'claude-haiku-5-5' }, T0);
  assert.equal(currentText(b), 'two');
  assert.equal(b.current, 1);
  assert.equal(currentText({ ...b, current: 0 }), 'one');
  assert.equal(currentText(p), '');
});

test('prompts are created, versioned, copied, restored and deleted, and survive a reload', async () => {
  const adapter = memoryAdapter();
  const s = createStore(adapter);
  await s.load();
  const p = await s.createPrompt({ lazy: 'اكتب ايميل', type: 'auto', memories: ['m'] }, T0);
  assert.equal(p.autoType, true);
  assert.equal(p.type, 'standard');
  await s.addVersion(p.id, { kind: 'initial', text: 'v1', engine: 'offline' }, { title: 'عنوان', type: 'writing', autoType: false, questions: [{ q: 'q', options: ['a'] }] }, T0);
  await s.addVersion(p.id, { kind: 'refine', text: 'v2', engine: 'offline' });
  await s.countCopy(p.id);
  await s.setCurrent(p.id, 0);
  await s.setCurrent(p.id, 9);
  const s2 = createStore(adapter);
  await s2.load();
  const got = s2.getPrompt(p.id);
  assert.equal(got.title, 'عنوان');
  assert.equal(got.type, 'writing');
  assert.equal(got.autoType, false);
  assert.equal(got.versions.length, 2);
  assert.equal(got.current, 0);
  assert.equal(currentText(got), 'v1');
  assert.equal(got.copies, 1);
  assert.deepEqual(got.memories, ['m']);
  await s2.deletePrompt(p.id);
  assert.equal(s2.getPrompt(p.id), null);
  assert.equal(await s2.updatePrompt('missing', { title: 'x' }), null);
});

test('memories: add, no duplicates, switch off, edit, delete', async () => {
  const s = createStore(memoryAdapter());
  await s.load();
  const a = await s.addMemory('  رد بالعامية  ');
  assert.equal(a.text, 'رد بالعامية');
  assert.equal(await s.addMemory('رد بالعامية'), null);
  assert.equal(await s.addMemory('   '), null);
  const b = await s.addMemory('خليك مختصر');
  await s.updateMemory(a.id, { on: false });
  assert.deepEqual(s.activeMemories(), ['خليك مختصر']);
  await s.updateMemory(b.id, { text: 'مختصر جدًا' });
  assert.deepEqual(s.activeMemories(), ['مختصر جدًا']);
  await s.removeMemory(b.id);
  assert.deepEqual(s.memories.map((m) => m.text), ['رد بالعامية']);
});

test('ideas are saved once and removed', async () => {
  const s = createStore(memoryAdapter());
  await s.load();
  const idea = { kind: 'next', title: 't', desc: 'd', request: 'r' };
  const one = await s.saveIdea(idea, 'code');
  const two = await s.saveIdea(idea, 'code');
  assert.equal(s.ideas.length, 1);
  assert.equal(one.id, two.id);
  assert.equal(one.type, 'code');
  assert.equal(await s.saveIdea({ title: 'no request' }), null);
  await s.removeIdea(one.id);
  assert.equal(s.ideas.length, 0);
});

test('the API key is stored apart from the data and never exported', async () => {
  const adapter = memoryAdapter();
  const s = createStore(adapter);
  await s.load();
  await s.setApiKey(' sk-ant-secret ');
  await s.createPrompt({ lazy: 'x' });
  assert.equal(adapter.dump()[API_KEY], 'sk-ant-secret');
  assert.doesNotMatch(adapter.dump()[DATA_KEY], /sk-ant/);
  assert.doesNotMatch(s.exportJson(), /sk-ant/);
  await s.setApiKey('');
  assert.equal(API_KEY in adapter.dump(), false);
});

test('import adds what is new and leaves the rest alone', async () => {
  const src = createStore(memoryAdapter());
  await src.load();
  const p = await src.createPrompt({ lazy: 'shared' });
  await src.addVersion(p.id, { kind: 'initial', text: 'v', engine: 'offline' });
  await src.addMemory('m1');
  await src.saveIdea({ kind: 'wild', title: 't', request: 'r' });
  const file = src.exportJson();

  const dst = createStore(memoryAdapter());
  await dst.load();
  await dst.addMemory('m1');
  assert.deepEqual(await dst.importJson(file), { prompts: 1, memories: 0, ideas: 1 });
  assert.deepEqual(await dst.importJson(file), { prompts: 0, memories: 0, ideas: 0 });
  assert.equal(currentText(dst.getPrompt(p.id)), 'v');
  await assert.rejects(dst.importJson('{"app":"other"}'), /bad_file/);
  await assert.rejects(dst.importJson('not json'), /bad_file/);
});

test('clearAll keeps settings and the key', async () => {
  const s = createStore(memoryAdapter());
  await s.load();
  await s.setSettings({ lang: 'en' });
  await s.setApiKey('sk-ant-k');
  await s.createPrompt({ lazy: 'x' });
  await s.addMemory('m');
  await s.clearAll();
  assert.equal(s.prompts.length + s.memories.length + s.ideas.length, 0);
  assert.equal(s.settings.lang, 'en');
  assert.equal(s.getApiKey(), 'sk-ant-k');
});

test('subscribers hear every change', async () => {
  const s = createStore(memoryAdapter());
  await s.load();
  let n = 0;
  const off = s.subscribe(() => { n += 1; });
  await s.setSettings({ theme: 'light' });
  await s.addMemory('x');
  off();
  await s.addMemory('y');
  assert.equal(n, 2);
});
