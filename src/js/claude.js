// Optional coaching by Claude through the Anthropic Messages API, with the
// person's own API key. The HTTP transport is injected: native HTTP on the phone
// (no browser CORS rules apply there), fetch on the web, a fake in tests.
// Nothing here runs unless a key has been saved in Settings.

export const API_URL = 'https://api.anthropic.com/v1/messages';
export const API_VERSION = '2026-10-21';
export const TIMEOUT_MS = 30000;

export class ClaudeError extends Error {
  constructor(code, message = '', status = 0) {
    super(message || code);
    this.name = 'ClaudeError';
    this.code = code;
    this.status = status;
  }
}

// API version 2026-10-21 rejects temperature, top_p and top_k, so none are sent.
export function buildRequest({ apiKey, model, system, user, maxTokens = 700 }) {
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
  if (status === 400 && /model/i.test(message)) return new ClaudeError('model', message, status);
  return new ClaudeError(STATUS_CODES[status] || (status >= 500 ? 'server' : 'unknown'), message, status);
}

export function parseMessage(data) {
  if (!data || !Array.isArray(data.content)) throw new ClaudeError('bad_response');
  if (data.stop_reason === 'refusal') throw new ClaudeError('refusal');
  const text = data.content.filter((b) => b && b.type === 'text').map((b) => b.text).join('\n').trim();
  if (!text) throw new ClaudeError('empty');
  return { text, stopReason: data.stop_reason || null, usage: data.usage || null };
}

export function extractJson(text) {
  const clean = String(text || '').replace(/```(?:json)?/gi, '');
  const start = clean.indexOf('{');
  const end = clean.lastIndexOf('}');
  if (start < 0 || end <= start) throw new ClaudeError('bad_json');
  try {
    return JSON.parse(clean.slice(start, end + 1));
  } catch {
    throw new ClaudeError('bad_json');
  }
}

const strList = (v, max) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()).slice(0, max) : []);

export function normalizeFeedback(obj) {
  const n = Number(obj && obj.score);
  return {
    score: Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null,
    strengths: strList(obj && obj.strengths, 3),
    missing: strList(obj && obj.missing, 3),
    improved: typeof (obj && obj.improved) === 'string' ? obj.improved.trim() : '',
    tip: typeof (obj && obj.tip) === 'string' ? obj.tip.trim() : '',
  };
}

export function coachSystemPrompt(lang, context = '') {
  const language = lang === 'en' ? 'plain English' : 'Egyptian Arabic (colloquial, simple words)';
  return [
    'You coach a person who is practising how to ask an AI assistant such as Claude for things clearly and briefly.',
    'Evaluate the request inside <request> tags. A good request states the goal, the needed context and facts, the source material, the output format and length, and any limits.',
    'Reply with JSON only, with no text before or after it, in exactly this shape:',
    '{"score": 0-100, "strengths": ["..."], "missing": ["..."], "improved": "...", "tip": "..."}',
    `Write every string in ${language}. Keep each item to one short sentence. At most 3 strengths and 3 missing points.`,
    '"improved" rewrites the same request more clearly. Keep every fact the person gave and invent none; where a needed fact is missing, put a short placeholder in square brackets.',
    '"tip" is one concrete habit to use next time.',
    context ? `The exercise was: ${context}` : '',
  ].filter(Boolean).join('\n');
}

export function createClaude({ transport, getKey, getModel, getLang }) {
  async function call({ system, user, maxTokens }) {
    const req = buildRequest({ apiKey: getKey(), model: getModel(), system, user, maxTokens });
    let res;
    try {
      res = await transport.send({ ...req, timeoutMs: TIMEOUT_MS });
    } catch (e) {
      if (e instanceof ClaudeError) throw e;
      throw new ClaudeError(e && e.name === 'AbortError' ? 'timeout' : 'network', e && e.message);
    }
    if (!res || res.status < 200 || res.status >= 300) throw errorFromResponse(res ? res.status : 0, res && res.data);
    return parseMessage(res.data);
  }

  return {
    hasKey: () => Boolean(getKey()),
    async test() {
      const r = await call({ system: 'Reply with the single word OK.', user: 'ping', maxTokens: 5 });
      return r.text;
    },
    async coach({ text, context = '' }) {
      const user = `<request>\n${String(text).slice(0, 4000)}\n</request>`;
      const r = await call({ system: coachSystemPrompt(getLang(), context), user, maxTokens: 800 });
      try {
        return { ...normalizeFeedback(extractJson(r.text)), raw: r.text };
      } catch {
        return { score: null, strengths: [], missing: [], improved: '', tip: '', raw: r.text };
      }
    },
  };
}
