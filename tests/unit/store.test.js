import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  defaults, migrate, applyAttempt, liveStreak, lastDays, levelOf, xpFor, dayKey, recentIds,
  createStore, memoryAdapter, DATA_KEY, API_KEY, HISTORY_LIMIT,
} from '../../src/js/store.js';

const at = (s) => new Date(`${s}T10:00:00`);

test('migrate repairs bad or missing data', () => {
  assert.deepEqual(migrate(null), defaults());
  assert.deepEqual(migrate('junk'), defaults());
  const m = migrate({ settings: { lang: 'fr', theme: 'pink', model: 'gpt', dailyGoal: 7 }, progress: { xp: -5, history: 'x' } });
  assert.equal(m.settings.lang, 'ar');
  assert.equal(m.settings.theme, 'system');
  assert.equal(m.settings.model, 'claude-haiku-5-5');
  assert.equal(m.settings.dailyGoal, 3);
  assert.equal(m.progress.xp, 0);
  assert.deepEqual(m.progress.history, []);
  const kept = migrate({ settings: { lang: 'en', theme: 'dark', dailyGoal: 5 }, progress: { xp: 40, streak: 2, lastDay: '2026-11-28' } });
  assert.equal(kept.settings.lang, 'en');
  assert.equal(kept.settings.dailyGoal, 5);
  assert.equal(kept.progress.xp, 40);
});

test('xp and levels', () => {
  assert.equal(xpFor(0), 2);
  assert.equal(xpFor(100), 12);
  assert.equal(xpFor(250), 12);
  assert.deepEqual(levelOf(0), { level: 1, into: 0, need: 100 });
  assert.deepEqual(levelOf(230), { level: 3, into: 30, need: 100 });
});

test('streak grows on consecutive days, holds within a day, resets after a gap', () => {
  let p = defaults().progress;
  p = applyAttempt(p, { type: 'gap', itemId: 'g1', score: 100 }, at('2026-11-27')).progress;
  assert.equal(p.streak, 1);
  p = applyAttempt(p, { type: 'gap', itemId: 'g2', score: 0 }, at('2026-11-27')).progress;
  assert.equal(p.streak, 1);
  assert.equal(p.days['2026-11-27'], 2);
  p = applyAttempt(p, { type: 'gap', score: 50 }, at('2026-11-28')).progress;
  assert.equal(p.streak, 2);
  assert.equal(liveStreak(p, at('2026-11-29')), 2);
  assert.equal(liveStreak(p, at('2026-11-30')), 0);
  p = applyAttempt(p, { type: 'gap', score: 50 }, at('2026-12-02')).progress;
  assert.equal(p.streak, 1);
});

test('skills, per-type stats and history are updated', () => {
  let p = defaults().progress;
  const r1 = applyAttempt(p, { type: 'structure', itemId: 's1', score: 80, title: 'x' }, at('2026-11-29'));
  assert.equal(r1.gained, 10);
  p = r1.progress;
  assert.equal(p.skills.structure.avg, 80);
  assert.equal(p.skills.precision.avg, 80);
  assert.equal(p.skills.speaking.n, 0);
  p = applyAttempt(p, { type: 'structure', itemId: 's2', score: 40 }, at('2026-11-29')).progress;
  assert.equal(p.skills.structure.avg, 60);
  assert.deepEqual(p.byType.structure, { done: 2, best: 80, total: 120 });
  assert.equal(p.history[0].itemId, 's2');
  assert.deepEqual(recentIds(p, 'structure'), ['s2', 's1']);
  for (let i = 0; i < HISTORY_LIMIT + 5; i += 1) p = applyAttempt(p, { type: 'gap', score: 50 }, at('2026-11-29')).progress;
  assert.equal(p.history.length, HISTORY_LIMIT);
});

test('applyAttempt does not mutate its input', () => {
  const p = defaults().progress;
  applyAttempt(p, { type: 'gap', score: 100 }, at('2026-11-29'));
  assert.equal(p.xp, 0);
  assert.deepEqual(p.history, []);
});

test('lastDays lists a week ending today', () => {
  const p = { ...defaults().progress, days: { '2026-11-29': 3, '2026-11-23': 1 } };
  const w = lastDays(p, 7, at('2026-11-29'));
  assert.equal(w.length, 7);
  assert.equal(w[6].key, '2026-11-29');
  assert.equal(w[6].count, 3);
  assert.equal(w[0].key, '2026-11-23');
  assert.equal(w[0].count, 1);
  assert.equal(dayKey(at('2026-01-05')), '2026-01-05');
});

test('the store saves, reloads, keeps the key separate and exports without it', async () => {
  const adapter = memoryAdapter();
  const store = createStore(adapter);
  await store.load();
  await store.setSettings({ lang: 'en', dailyGoal: 5 });
  await store.recordAttempt({ type: 'gap', itemId: 'g1', score: 100 });
  await store.setApiKey('sk-ant-test-123');
  const dump = adapter.dump();
  assert.ok(dump[DATA_KEY].includes('"lang":"en"'));
  assert.equal(dump[API_KEY], 'sk-ant-test-123');
  assert.ok(!dump[DATA_KEY].includes('sk-ant'));
  assert.ok(!store.exportJson().includes('sk-ant'));

  const again = createStore(adapter);
  await again.load();
  assert.equal(again.settings.lang, 'en');
  assert.equal(again.progress.history.length, 1);
  assert.equal(again.getApiKey(), 'sk-ant-test-123');

  await again.resetProgress();
  assert.equal(again.progress.xp, 0);
  assert.equal(again.settings.dailyGoal, 5);
  await again.setApiKey('');
  assert.equal(adapter.dump()[API_KEY], undefined);
});

test('a corrupt saved document falls back to defaults', async () => {
  const store = createStore(memoryAdapter({ [DATA_KEY]: '{not json' }));
  const data = await store.load();
  assert.deepEqual(data, defaults());
});

test('subscribers hear about changes', async () => {
  const store = createStore(memoryAdapter());
  await store.load();
  let calls = 0;
  const off = store.subscribe(() => { calls += 1; });
  await store.setSettings({ theme: 'dark' });
  off();
  await store.setSettings({ theme: 'light' });
  assert.equal(calls, 1);
});
