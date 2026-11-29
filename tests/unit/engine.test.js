import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from '../../src/js/engine/index.js';
import { ClaudeError } from '../../src/js/claude.js';

function fakeClaude(reply, { key = 'sk-ant-x' } = {}) {
  const calls = [];
  return {
    calls,
    hasKey: () => Boolean(key),
    async complete(args) {
      calls.push(args);
      if (reply instanceof Error) throw reply;
      return { text: typeof reply === 'function' ? reply(args) : reply, stopReason: 'end_turn' };
    },
  };
}

const settings = (patch = {}) => () => ({ lang: 'ar', model: 'claude-haiku-5-5', outLang: 'auto', ...patch });

test('without a key the offline writer is used', async () => {
  const claude = fakeClaude('', { key: '' });
  const e = createEngine({ claude, getSettings: settings() });
  const r = await e.generate({ lazy: 'اكتب إيميل للبنك عن الفرق' });
  assert.equal(r.engine, 'offline');
  assert.equal(r.type, 'writing');
  assert.equal(r.questions.length, 3);
  assert.equal(r.next.length, 2);
  assert.equal(claude.calls.length, 0);
});

test('choosing "offline" or passing offline:true skips Claude even with a key', async () => {
  const claude = fakeClaude('<prompt>x</prompt>');
  assert.equal((await createEngine({ claude, getSettings: settings({ model: 'offline' }) }).generate({ lazy: 'x' })).engine, 'offline');
  assert.equal((await createEngine({ claude, getSettings: settings() }).generate({ lazy: 'x', offline: true })).engine, 'offline');
  assert.equal(claude.calls.length, 0);
});

test('with a key Claude writes the prompt and its reply is used', async () => {
  const claude = fakeClaude('<title>عنوان</title><type>planning</type><prompt>\n## الهدف\nخطة\n</prompt><questions><q>إمتى؟<o>شهر</o></q></questions>');
  const e = createEngine({ claude, getSettings: settings() });
  const r = await e.generate({ lazy: 'عايز خطة', memories: ['مختصر'] });
  assert.equal(r.engine, 'claude-haiku-5-5');
  assert.equal(r.title, 'عنوان');
  assert.equal(r.type, 'planning');
  assert.equal(r.text, '## الهدف\nخطة');
  assert.deepEqual(r.questions, [{ q: 'إمتى؟', options: ['شهر'] }]);
  assert.equal(r.next.length, 2, 'falls back to offline ideas when Claude gives none');
  const call = claude.calls[0];
  assert.equal(call.maxTokens, 4000);
  assert.match(call.system, /Choose the task type/);
  assert.match(call.user, /<request>\nعايز خطة\n<\/request>/);
  assert.match(call.user, /<memory>\n- مختصر/);
});

test('a chosen type wins over the type Claude names', async () => {
  const e = createEngine({ claude: fakeClaude('<type>image</type><prompt>p</prompt>'), getSettings: settings() });
  assert.equal((await e.generate({ lazy: 'x', type: 'code' })).type, 'code');
});

test('a reply without a prompt is an error', async () => {
  const e = createEngine({ claude: fakeClaude('<title>only</title>'), getSettings: settings() });
  await assert.rejects(e.generate({ lazy: 'x' }), (err) => err instanceof ClaudeError && err.code === 'bad_response');
});

test('Claude errors pass through', async () => {
  const e = createEngine({ claude: fakeClaude(new ClaudeError('auth')), getSettings: settings() });
  await assert.rejects(e.generate({ lazy: 'x' }), (err) => err.code === 'auth');
});

test('offline answers are merged into the current text', async () => {
  const e = createEngine({ claude: fakeClaude('', { key: '' }), getSettings: settings() });
  const r = await e.generate({ lazy: 'اكتب كود', type: 'code', answers: [{ id: 'stack', q: 'x', a: 'Python' }], current: '## الهدف\nكود\n\n## ملاحظتي\nيدوي', questions: 0, withNext: false });
  assert.match(r.text, /- التقنية: Python/);
  assert.match(r.text, /يدوي/);
  assert.deepEqual(r.questions, []);
  assert.deepEqual(r.next, []);
});

test('refine, questions and follow-up work with Claude and offline', async () => {
  const online = createEngine({ claude: fakeClaude((a) => (a.maxTokens === 800 ? '<questions><q>مين؟<o>أنا</o></q></questions>' : a.maxTokens === 1500 ? '<title>راجع</title><prompt>راجع ردك</prompt>' : '<prompt>new text</prompt>')), getSettings: settings() });
  assert.equal((await online.refine({ text: 'old', change: 'shorter' })).text, 'new text');
  assert.deepEqual((await online.suggestQuestions({ lazy: 'x', text: 'y' })).questions, [{ q: 'مين؟', options: ['أنا'] }]);
  assert.deepEqual(await online.followUp({ lazy: 'x', text: 'y' }), { title: 'راجع', text: 'راجع ردك', engine: 'claude-haiku-5-5' });

  const offline = createEngine({ claude: fakeClaude('', { key: '' }), getSettings: settings() });
  assert.match((await offline.refine({ text: '## الهدف\nx', change: 'أقصر' })).text, /## تعديلات إضافية\n- أقصر/);
  assert.equal((await offline.suggestQuestions({ lazy: 'اكتب', text: 'x', type: 'writing', answers: [] })).questions.length, 3);
  assert.match((await offline.followUp({ lazy: 'اكتب', text: '## الهدف' })).text, /## المطلوب/);
});
