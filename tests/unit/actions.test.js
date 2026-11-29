import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createJobs, createActions } from '../../src/js/actions.js';
import { createStore, memoryAdapter, currentText } from '../../src/js/store.js';
import { createEngine } from '../../src/js/engine/index.js';
import { ClaudeError } from '../../src/js/claude.js';

async function setup({ key = '', reply = null } = {}) {
  const store = createStore(memoryAdapter());
  await store.load();
  if (key) await store.setApiKey(key);
  const calls = [];
  const claude = {
    hasKey: () => Boolean(store.getApiKey()),
    async complete(args) {
      calls.push(args);
      if (reply instanceof Error) throw reply;
      return { text: typeof reply === 'function' ? reply(args) : reply, stopReason: 'end_turn' };
    },
  };
  const engine = createEngine({ claude, getSettings: () => store.settings });
  const jobs = createJobs();
  return { store, jobs, calls, actions: createActions({ store, engine, jobs }) };
}

test('the first generation fills in title, type, questions and ideas', async () => {
  const { store, jobs, actions } = await setup();
  const p = await store.createPrompt({ lazy: 'اكتب إيميل للبنك عن فرق التسوية', type: 'auto' });
  const run = actions.generate(p.id);
  assert.equal(jobs.busy(p.id), true);
  assert.equal(jobs.kind(p.id), 'generate');
  await run;
  assert.equal(jobs.busy(p.id), false);
  const got = store.getPrompt(p.id);
  assert.equal(got.type, 'writing');
  assert.equal(got.autoType, false);
  assert.equal(got.versions[0].kind, 'initial');
  assert.equal(got.questions.length, 3);
  assert.equal(got.next.length, 2);
  assert.ok(got.title);
});

test('answers, changes, type and mode switches each add a version', async () => {
  const { store, actions } = await setup();
  const p = await store.createPrompt({ lazy: 'اكتب إيميل للبنك', type: 'writing' });
  await actions.generate(p.id);
  const q = store.getPrompt(p.id).questions[0];
  await actions.applyAnswers(p.id, [{ q: q.q, a: 'مديري', id: q.id }]);
  let got = store.getPrompt(p.id);
  assert.equal(got.versions.at(-1).kind, 'answers');
  assert.deepEqual(got.answers, [{ q: q.q, a: 'مديري', id: q.id }]);
  assert.deepEqual(got.questions, []);
  assert.match(currentText(got), /- القارئ: مديري/);

  await actions.refine(p.id, 'خليه أقصر');
  assert.match(currentText(store.getPrompt(p.id)), /## تعديلات إضافية\n- خليه أقصر/);

  await actions.change(p.id, { type: 'planning' });
  got = store.getPrompt(p.id);
  assert.equal(got.type, 'planning');
  assert.equal(got.versions.at(-1).kind, 'type');
  assert.equal(got.questions.length, 3, 'a new type brings its own questions');

  await actions.change(p.id, { mode: 'template' });
  got = store.getPrompt(p.id);
  assert.equal(got.mode, 'template');
  assert.equal(got.versions.at(-1).kind, 'mode');

  await actions.editText(p.id, '## يدوي');
  got = store.getPrompt(p.id);
  assert.equal(got.versions.at(-1).engine, 'manual');
  assert.deepEqual(got.versions.map((v) => v.kind), ['initial', 'answers', 'refine', 'type', 'mode', 'edit']);
});

test('a failed job is kept with a retry that can run offline', async () => {
  const { store, jobs, actions } = await setup({ key: 'sk-ant-k', reply: new ClaudeError('overloaded') });
  const p = await store.createPrompt({ lazy: 'اكتب خطة', type: 'auto' });
  await assert.rejects(actions.generate(p.id), (e) => e.code === 'overloaded');
  const f = jobs.error(p.id);
  assert.equal(f.err.code, 'overloaded');
  assert.equal(f.kind, 'generate');
  await f.retry({ offline: true });
  assert.equal(jobs.error(p.id), null);
  assert.equal(store.getPrompt(p.id).versions[0].engine, 'offline');
});

test('a second request while a job runs joins it instead of starting another', async () => {
  const { store, calls, actions } = await setup({ key: 'sk-ant-k', reply: () => '<prompt>p</prompt>' });
  const p = await store.createPrompt({ lazy: 'x' });
  const a = actions.generate(p.id);
  const b = actions.refine(p.id, 'shorter');
  assert.equal(a, b);
  await a;
  assert.equal(calls.length, 1);
});

test('rerun replaces the request; follow-up makes a new prompt', async () => {
  const { store, actions } = await setup({ key: 'sk-ant-k', reply: (args) => (args.maxTokens === 1500 ? '<title>راجع الرد</title><prompt>راجع ردك</prompt>' : '<title>t</title><type>code</type><prompt>## Goal\nx</prompt>') });
  const p = await store.createPrompt({ lazy: 'old', type: 'code' });
  await actions.generate(p.id);
  await actions.rerun(p.id, 'new request');
  const got = store.getPrompt(p.id);
  assert.equal(got.lazy, 'new request');
  assert.equal(got.versions.at(-1).kind, 'regen');
  const f = await actions.followUp(p.id, 'برومبت متابعة');
  assert.notEqual(f.id, p.id);
  assert.equal(f.title, 'راجع الرد');
  assert.equal(currentText(f), 'راجع ردك');
  assert.equal(f.versions[0].kind, 'followup');
  assert.match(f.lazy, /^برومبت متابعة: t/);
});

test('suggested questions replace the empty list', async () => {
  const { store, actions } = await setup();
  const p = await store.createPrompt({ lazy: 'اكتب كود', type: 'code' });
  await actions.generate(p.id);
  await store.updatePrompt(p.id, { questions: [] });
  const qs = await actions.suggestQuestions(p.id);
  assert.equal(qs.length, 3);
  assert.equal(store.getPrompt(p.id).questions.length, 3);
});
