// Calls to Claude through the Anthropic Messages API, with the person's own API
// key. The HTTP transport is injected: native HTTP on the phone (no browser CORS
// rules apply there), fetch on the web, a fake in tests.
// Nothing here runs unless a key has been saved in Settings.

export const API_URL = 'https://api.anthropic.com/v1/messages';
export const API_VERSION = '2026-10-21';
export const TIMEOUT_MS = 120000;

export class ClaudeError extends Error {
  constructor(code, message = '', status = 0) {
    super(message || code);
    this.name = 'ClaudeError';
    this.code = code;
    this.status = status;
  }
}

// API version 2026-10-21 rejects temperature, top_p and top_k, so none are sent.
export function buildRequest({ apiKey, model, system, user, maxTokens = 1000 }) {
  if (!apiKey) throw new ClaudeError('no_key');
  return {
    url: API_URL,
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': API_VERSION,
    },
    body: {
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    },
  };
}

const STATUS_CODES = { 400: 'bad_request', 401: 'auth', 402: 'billing', 403: 'permission', 404: 'model', 413: 'too_large', 429: 'rate', 500: 'server', 504: 'timeout', 529: 'overloaded' };

export function errorFromResponse(status, data) {
  const message = (data && data.error && data.error.message) || '';
  if (status === 401 && /cors requests are not allowed/i.test(message)) return new ClaudeError('cors', message, status);
  if (status === 400 && /credit balance/i.test(message)) return new ClaudeError('billing', message, status);
  if (status === 400 && /model/i.test(message)) return new ClaudeError('model', message, status);
  return new ClaudeError(STATUS_CODES[status] || (status >= 500 ? 'server' : 'unknown'), message, status);
}

export function parseMessage(data) {
  if (!data || !Array.isArray(data.content)) throw new ClaudeError('bad_response');
  if (data.stop_reason === 'refusal') throw new ClaudeError('refusal');
  const text = data.content.filter((b) => b && b.type === 'text').map((b) => b.text).join('\n').trim();
  if (!text) throw new ClaudeError('empty');
  return { text, stopReason: data.stop_reason || null, usage: data.usage || null, model: data.model || null };
}

export function createClaude({ transport, getKey, getModel }) {
  async function complete({ system, user, maxTokens = 1000, timeoutMs = TIMEOUT_MS, model }) {
    const req = buildRequest({ apiKey: getKey(), model: model || getModel(), system, user, maxTokens });
    let res;
    try {
      res = await transport.send({ ...req, timeoutMs });
    } catch (e) {
      if (e instanceof ClaudeError) throw e;
      throw new ClaudeError(e && e.name === 'AbortError' ? 'timeout' : 'network', e && e.message);
    }
    if (!res || res.status < 200 || res.status >= 300) throw errorFromResponse(res ? res.status : 0, res && res.data);
    return parseMessage(res.data);
  }

  return {
    hasKey: () => Boolean(getKey()),
    model: () => getModel(),
    complete,
    async test() {
      const r = await complete({ system: 'Reply with the single word OK.', user: 'ping', maxTokens: 5, timeoutMs: 30000 });
      return r.text;
    },
  };
}
