import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRequest, errorFromResponse, parseMessage, createClaude, ClaudeError, API_URL, API_VERSION } from '../../src/js/claude.js';

test('requests carry the key, the API version and no sampling parameters', () => {
  const r = buildRequest({ apiKey: 'sk-ant-x', model: 'claude-haiku-5-5', system: 'sys', user: 'hi', maxTokens: 4000 });
  assert.equal(r.url, API_URL);
  assert.equal(r.headers['x-api-key'], 'sk-ant-x');
  assert.equal(r.headers['anthropic-version'], API_VERSION);
  assert.equal(API_VERSION, '2026-10-21');
  assert.equal(r.headers['content-type'], 'application/json');
  assert.equal(r.body.max_tokens, 4000);
  assert.equal(r.body.system, 'sys');
  assert.deepEqual(r.body.messages, [{ role: 'user', content: 'hi' }]);
  for (const k of ['temperature', 'top_p', 'top_k']) assert.equal(k in r.body, false, k);
  assert.throws(() => buildRequest({ apiKey: '', model: 'm', system: '', user: '' }), (e) => e.code === 'no_key');
});

test('HTTP errors map to codes the UI can explain', () => {
  const err = (status, message = '') => errorFromResponse(status, { type: 'error', error: { type: 'x', message } }).code;
  assert.equal(err(401), 'auth');
  assert.equal(err(401, 'CORS requests are not allowed for this Organization because of its settings'), 'cors');
  assert.equal(err(400, 'Your credit balance is too low to access the Anthropic API.'), 'billing');
  assert.equal(err(402), 'billing');
  assert.equal(err(403), 'permission');
  assert.equal(err(404), 'model');
  assert.equal(err(400, 'model: claude-x not found'), 'model');
  assert.equal(err(400, 'max_tokens too large'), 'bad_request');
  assert.equal(err(413), 'too_large');
  assert.equal(err(429), 'rate');
  assert.equal(err(500), 'server');
  assert.equal(err(503), 'server');
  assert.equal(err(504), 'timeout');
  assert.equal(err(529), 'overloaded');
  assert.equal(errorFromResponse(418, null).code, 'unknown');
});

test('parseMessage joins text blocks and rejects refusals and empty replies', () => {
  const ok = parseMessage({ type: 'message', content: [{ type: 'thinking', thinking: '…' }, { type: 'text', text: 'Hello' }, { type: 'text', text: 'there' }], stop_reason: 'end_turn', model: 'm' });
  assert.equal(ok.text, 'Hello\nthere');
  assert.equal(ok.stopReason, 'end_turn');
  assert.throws(() => parseMessage({ content: [], stop_reason: 'refusal' }), (e) => e.code === 'refusal');
  assert.throws(() => parseMessage({ content: [{ type: 'text', text: '  ' }] }), (e) => e.code === 'empty');
  assert.throws(() => parseMessage(null), (e) => e.code === 'bad_response');
});

test('complete sends through the transport and maps failures', async () => {
  const sent = [];
  const ok = createClaude({
    transport: { send: async (req) => { sent.push(req); return { status: 200, data: { content: [{ type: 'text', text: '<prompt>x</prompt>' }], stop_reason: 'end_turn' } }; } },
    getKey: () => 'sk-ant-k',
    getModel: () => 'claude-sonnet-5-5',
  });
  assert.equal(ok.hasKey(), true);
  const r = await ok.complete({ system: 's', user: 'u', maxTokens: 123 });
  assert.equal(r.text, '<prompt>x</prompt>');
  assert.equal(sent[0].body.model, 'claude-sonnet-5-5');
  assert.equal(sent[0].body.max_tokens, 123);
  assert.ok(sent[0].timeoutMs >= 60000);

  const make = (send, key = 'sk-ant-k') => createClaude({ transport: { send }, getKey: () => key, getModel: () => 'm' });
  await assert.rejects(make(async () => ({ status: 401, data: { error: { message: 'invalid x-api-key' } } })).complete({ system: '', user: '' }), (e) => e instanceof ClaudeError && e.code === 'auth');
  await assert.rejects(make(async () => { throw new TypeError('Failed to fetch'); }).complete({ system: '', user: '' }), (e) => e.code === 'network');
  await assert.rejects(make(async () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; }).complete({ system: '', user: '' }), (e) => e.code === 'timeout');
  await assert.rejects(make(async () => ({ status: 200, data: {} }), '').complete({ system: '', user: '' }), (e) => e.code === 'no_key');
  assert.equal(make(async () => ({ status: 200 }), '').hasKey(), false);
});

test('test() asks for a one-word reply with a short timeout', async () => {
  let req;
  const c = createClaude({ transport: { send: async (r) => { req = r; return { status: 200, data: { content: [{ type: 'text', text: 'OK' }] } }; } }, getKey: () => 'sk-ant-k', getModel: () => 'm' });
  assert.equal(await c.test(), 'OK');
  assert.equal(req.body.max_tokens, 5);
  assert.equal(req.timeoutMs, 30000);
});
