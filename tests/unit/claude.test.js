import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRequest, errorFromResponse, parseMessage, extractJson, normalizeFeedback, coachSystemPrompt,
  createClaude, ClaudeError, API_URL, API_VERSION,
} from '../../src/js/claude.js';

test('requests carry the key, the API version and no sampling parameters', () => {
  const r = buildRequest({ apiKey: 'sk-ant-x', model: 'claude-haiku-5-5', system: 'sys', user: 'hi' });
  assert.equal(r.url, API_URL);
  assert.equal(r.headers['x-api-key'], 'sk-ant-x');
  assert.equal(r.headers['anthropic-version'], API_VERSION);
  assert.equal(API_VERSION, '2026-10-21');
  assert.equal(r.headers['content-type'], 'application/json');
  assert.deepEqual(r.body.messages, [{ role: 'user', content: 'hi' }]);
  for (const k of ['temperature', 'top_p', 'top_k']) assert.equal(k in r.body, false, k);
  assert.throws(() => buildRequest({ apiKey: '', model: 'm', system: '', user: '' }), (e) => e.code === 'no_key');
});

test('HTTP errors map to codes the UI can explain', () => {
  const err = (status, message = '') => errorFromResponse(status, { type: 'error', error: { type: 'x', message } }).code;
  assert.equal(err(401), 'auth');
  assert.equal(err(401, 'CORS requests are not allowed for this Organization because of its settings'), 'cors');
  assert.equal(err(402), 'billing');
  assert.equal(err(403), 'permission');
  assert.equal(err(404), 'model');
  assert.equal(err(400, 'model: claude-x not found'), 'model');
  assert.equal(err(400, 'max_tokens too large'), 'bad_request');
  assert.equal(err(413), 'too_large');
  assert.equal(err(429), 'rate');
  assert.equal(err(500), 'server');
  assert.equal(err(503), 'server');
  assert.equal(err(529), 'overloaded');
  assert.equal(errorFromResponse(418, null).code, 'unknown');
});

test('parseMessage joins text blocks and rejects refusals and empty replies', () => {
  const ok = parseMessage({ type: 'message', content: [{ type: 'thinking', thinking: '…' }, { type: 'text', text: 'Hello' }, { type: 'text', text: 'there' }], stop_reason: 'end_turn' });
  assert.equal(ok.text, 'Hello\nthere');
  assert.throws(() => parseMessage({ content: [], stop_reason: 'refusal' }), (e) => e.code === 'refusal');
  assert.throws(() => parseMessage({ content: [{ type: 'text', text: '  ' }] }), (e) => e.code === 'empty');
  assert.throws(() => parseMessage(null), (e) => e.code === 'bad_response');
});

test('extractJson finds the JSON even inside a code fence', () => {
  assert.deepEqual(extractJson('```json\n{"score": 70}\n```'), { score: 70 });
  assert.deepEqual(extractJson('Here: {"a": {"b": 1}} done'), { a: { b: 1 } });
  assert.throws(() => extractJson('no json'), (e) => e.code === 'bad_json');
  assert.throws(() => extractJson('{broken'), (e) => e.code === 'bad_json');
});

test('normalizeFeedback clamps and trims', () => {
  const f = normalizeFeedback({ score: 140, strengths: ['a', '', 'b', 'c', 'd'], missing: 'x', improved: ' new ', tip: 7 });
  assert.equal(f.score, 100);
  assert.deepEqual(f.strengths, ['a', 'b', 'c']);
  assert.deepEqual(f.missing, []);
  assert.equal(f.improved, 'new');
  assert.equal(f.tip, '');
  assert.equal(normalizeFeedback({ score: 'n/a' }).score, null);
});

test('the coaching prompt asks for JSON in the chosen language', () => {
  assert.match(coachSystemPrompt('ar'), /Egyptian Arabic/);
  assert.match(coachSystemPrompt('en'), /plain English/);
  assert.match(coachSystemPrompt('en', 'Write an email'), /The exercise was: Write an email/);
  assert.match(coachSystemPrompt('ar'), /JSON only/);
});

function fakeClaude(respond, { key = 'sk-ant-k', lang = 'ar' } = {}) {
  const sent = [];
  const claude = createClaude({
    transport: { send: async (req) => { sent.push(req); return respond(req); } },
    getKey: () => key,
    getModel: () => 'claude-haiku-5-5',
    getLang: () => lang,
  });
  return { claude, sent };
}

test('coach returns normalised feedback and sends the request text', async () => {
  const reply = { score: 72, strengths: ['واضح'], missing: ['الطول'], improved: 'إيميل…', tip: 'قول الطول' };
  const { claude, sent } = fakeClaude(() => ({ status: 200, data: { content: [{ type: 'text', text: JSON.stringify(reply) }], stop_reason: 'end_turn' } }));
  const fb = await claude.coach({ text: 'عايز إيميل', context: 'تمرين' });
  assert.equal(fb.score, 72);
  assert.deepEqual(fb.missing, ['الطول']);
  assert.match(sent[0].body.messages[0].content, /<request>\nعايز إيميل\n<\/request>/);
  assert.match(sent[0].body.system, /Egyptian Arabic/);
  assert.equal(sent[0].timeoutMs, 30000);
});

test('coach keeps the raw text when the reply is not JSON', async () => {
  const { claude } = fakeClaude(() => ({ status: 200, data: { content: [{ type: 'text', text: 'Looks fine to me.' }] } }));
  const fb = await claude.coach({ text: 'x' });
  assert.equal(fb.raw, 'Looks fine to me.');
  assert.equal(fb.score, null);
});

test('transport failures become network or timeout errors', async () => {
  const net = fakeClaude(() => { throw new TypeError('Failed to fetch'); }).claude;
  await assert.rejects(net.test(), (e) => e instanceof ClaudeError && e.code === 'network');
  const slow = fakeClaude(() => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; }).claude;
  await assert.rejects(slow.test(), (e) => e.code === 'timeout');
  const limited = fakeClaude(() => ({ status: 429, data: { type: 'error', error: { type: 'rate_limit_error', message: 'slow down' } } })).claude;
  await assert.rejects(limited.coach({ text: 'x' }), (e) => e.code === 'rate' && e.status === 429);
});

test('nothing is sent without a key', async () => {
  const { claude, sent } = fakeClaude(() => ({ status: 200, data: {} }), { key: '' });
  assert.equal(claude.hasKey(), false);
  await assert.rejects(claude.test(), (e) => e.code === 'no_key');
  assert.equal(sent.length, 0);
});
