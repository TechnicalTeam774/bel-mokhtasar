// Everything the app keeps on the device: settings, the prompt library, saved
// ideas and memories, in one JSON document; the Claude API key on its own key so
// it never ends up in an export. The storage adapter is injected (Capacitor
// Preferences on the phone, localStorage on the web, memory in tests).

import { TYPES } from './engine/types.js';

export const DATA_KEY = 'bm.data';
export const API_KEY = 'bm.apiKey';
export const SCHEMA = 2;
export const MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'];
export const ENGINES = ['offline', ...MODELS];
export const OUT_LANGS = ['auto', 'ar', 'en'];
export const MODES = ['prompt', 'template'];
export const THEMES = ['dark', 'light', 'system'];
export const LIMITS = { prompts: 150, versions: 15, ideas: 30, memories: 40, memoryChars: 400, lazyChars: 6000, textChars: 20000 };
export const VERSION_KINDS = ['initial', 'answers', 'refine', 'type', 'lang', 'mode', 'edit', 'regen', 'followup'];

export function newId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function defaults() {
  return {
    v: SCHEMA,
    settings: { lang: 'ar', speechLang: 'ar-EG', theme: 'dark', model: MODELS[0], outLang: 'auto', useMemory: true, onboarded: false },
    prompts: [],
    ideas: [],
    memories: [],
  };
}

const str = (v, max = 400) => (typeof v === 'string' ? v.slice(0, max) : '');
const isoOr = (v, fallback) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : fallback);

function cleanQuestion(x) {
  if (!x || typeof x !== 'object' || !str(x.q).trim()) return null;
  const out = { q: str(x.q, 300), options: Array.isArray(x.options) ? x.options.filter((o) => typeof o === 'string' && o.trim()).map((o) => o.slice(0, 120)).slice(0, 4) : [] };
  if (str(x.id)) out.id = str(x.id, 40);
  if (str(x.label)) out.label = str(x.label, 80);
  return out;
}

function cleanAnswer(x) {
  if (!x || typeof x !== 'object' || !str(x.q).trim() || !str(x.a).trim()) return null;
  const out = { q: str(x.q, 300), a: str(x.a, 600) };
  if (str(x.id)) out.id = str(x.id, 40);
  return out;
}

function cleanIdea(x) {
  if (!x || typeof x !== 'object' || !str(x.title).trim() || !str(x.request).trim()) return null;
  return { kind: x.kind === 'wild' ? 'wild' : 'next', title: str(x.title, 120), desc: str(x.desc, 300), request: str(x.request, 1000) };
}

// Keeps whatever is valid in a stored or imported prompt and drops the rest.
export function sanitizePrompt(p, now = new Date().toISOString()) {
  if (!p || typeof p !== 'object' || !str(p.lazy, LIMITS.lazyChars).trim()) return null;
  const versions = (Array.isArray(p.versions) ? p.versions : [])
    .filter((v) => v && typeof v.text === 'string' && v.text.trim())
    .slice(-LIMITS.versions)
    .map((v) => ({
      id: str(v.id, 40) || newId(),
      t: isoOr(v.t, now),
      kind: VERSION_KINDS.includes(v.kind) ? v.kind : 'initial',
      text: v.text.slice(0, LIMITS.textChars),
      engine: str(v.engine, 40) || 'offline',
    }));
  const current = Number.isInteger(p.current) && p.current >= 0 && p.current < versions.length ? p.current : versions.length - 1;
  const fill = {};
  if (p.fill && typeof p.fill === 'object') for (const [k, v] of Object.entries(p.fill)) if (typeof v === 'string') fill[k.slice(0, 40)] = v.slice(0, 600);
  return {
    id: str(p.id, 40) || newId(),
    created: isoOr(p.created, now),
    updated: isoOr(p.updated, isoOr(p.created, now)),
    title: str(p.title, 120),
    type: TYPES.includes(p.type) ? p.type : 'standard',
    autoType: p.autoType === true,
    mode: MODES.includes(p.mode) ? p.mode : 'prompt',
    outLang: OUT_LANGS.includes(p.outLang) ? p.outLang : 'auto',
    lazy: str(p.lazy, LIMITS.lazyChars),
    versions,
    current,
    questions: (Array.isArray(p.questions) ? p.questions : []).map(cleanQuestion).filter(Boolean).slice(0, 5),
    answers: (Array.isArray(p.answers) ? p.answers : []).map(cleanAnswer).filter(Boolean).slice(0, 20),
    next: (Array.isArray(p.next) ? p.next : []).map(cleanIdea).filter(Boolean).slice(0, 2),
    memories: (Array.isArray(p.memories) ? p.memories : []).filter((m) => typeof m === 'string').map((m) => m.slice(0, LIMITS.memoryChars)).slice(0, LIMITS.memories),
    copies: Number.isInteger(p.copies) && p.copies > 0 ? p.copies : 0,
    fill,
  };
}

function sanitizeMemory(m) {
  if (!m || typeof m !== 'object' || !str(m.text, LIMITS.memoryChars).trim()) return null;
  return { id: str(m.id, 40) || newId(), text: str(m.text, LIMITS.memoryChars).trim(), on: m.on !== false };
}

function sanitizeSavedIdea(x, now) {
  const idea = cleanIdea(x);
  if (!idea) return null;
  return { ...idea, id: str(x.id, 40) || newId(), t: isoOr(x.t, now), type: TYPES.includes(x.type) ? x.type : 'standard' };
}

// Keeps whatever is valid in stored data and fills the rest from defaults, so an
// older or damaged document never breaks the app. Version 1 was the practice app:
// its settings carry over, its practice history does not, and the new intro shows once.
export function migrate(input, now = new Date().toISOString()) {
  const base = defaults();
  if (!input || typeof input !== 'object') return base;
  const s = { ...base.settings, ...(input.settings || {}) };
  if (!['ar', 'en'].includes(s.lang)) s.lang = 'ar';
  if (!['ar-EG', 'en-US'].includes(s.speechLang)) s.speechLang = 'ar-EG';
  if (!THEMES.includes(s.theme)) s.theme = 'dark';
  if (!ENGINES.includes(s.model)) s.model = MODELS[0];
  if (!OUT_LANGS.includes(s.outLang)) s.outLang = 'auto';
  s.useMemory = s.useMemory !== false;
  s.onboarded = s.onboarded === true;
  if (!Number.isInteger(input.v) || input.v < 2) {
    if (input.settings && input.settings.theme === 'system') s.theme = 'dark';
    s.onboarded = false;
    s.useMemory = true;
    s.outLang = 'auto';
    delete s.dailyGoal;
  }
  for (const k of Object.keys(s)) if (!(k in base.settings)) delete s[k];
  return {
    v: SCHEMA,
    settings: s,
    prompts: (Array.isArray(input.prompts) ? input.prompts : []).map((p) => sanitizePrompt(p, now)).filter(Boolean).slice(0, LIMITS.prompts),
    ideas: (Array.isArray(input.ideas) ? input.ideas : []).map((x) => sanitizeSavedIdea(x, now)).filter(Boolean).slice(0, LIMITS.ideas),
    memories: (Array.isArray(input.memories) ? input.memories : []).map(sanitizeMemory).filter(Boolean).slice(0, LIMITS.memories),
  };
}

export const currentText = (p) => (p && p.versions.length ? p.versions[Math.min(p.current, p.versions.length - 1)].text : '');

// Pure: the prompt with one more version, which becomes the current one.
export function withVersion(p, { kind = 'initial', text, engine = 'offline' }, now = new Date().toISOString()) {
  const versions = [...p.versions, { id: newId(), t: now, kind: VERSION_KINDS.includes(kind) ? kind : 'edit', text: String(text).slice(0, LIMITS.textChars), engine }].slice(-LIMITS.versions);
  return { ...p, versions, current: versions.length - 1, updated: now };
}

export function createStore(adapter) {
  let data = defaults();
  let apiKey = '';
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => fn(data));

  async function commit(next) {
    data = next;
    await adapter.set(DATA_KEY, JSON.stringify(data));
    emit();
  }

  const find = (id) => data.prompts.find((p) => p.id === id) || null;

  async function patchPrompt(id, fn) {
    const p = find(id);
    if (!p) return null;
    const updated = fn(p);
    await commit({ ...data, prompts: data.prompts.map((x) => (x.id === id ? updated : x)) });
    return updated;
  }

  return {
    async load() {
      try {
        const raw = await adapter.get(DATA_KEY);
        data = migrate(raw ? JSON.parse(raw) : null);
      } catch {
        data = defaults();
      }
      try {
        apiKey = (await adapter.get(API_KEY)) || '';
      } catch {
        apiKey = '';
      }
      return data;
    },
    get data() {
      return data;
    },
    get settings() {
      return data.settings;
    },
    get prompts() {
      return data.prompts;
    },
    get ideas() {
      return data.ideas;
    },
    get memories() {
      return data.memories;
    },
    async setSettings(patch) {
      await commit(migrate({ ...data, settings: { ...data.settings, ...patch } }));
      return data.settings;
    },

    getPrompt: find,
    async createPrompt({ lazy, type = 'auto', mode = 'prompt', outLang = 'auto', memories = [] }, now = new Date().toISOString()) {
      const p = sanitizePrompt({ id: newId(), created: now, updated: now, lazy, type: TYPES.includes(type) ? type : 'standard', autoType: !TYPES.includes(type), mode, outLang, memories }, now);
      await commit({ ...data, prompts: [p, ...data.prompts].slice(0, LIMITS.prompts) });
      return p;
    },
    async updatePrompt(id, patch, now = new Date().toISOString()) {
      return patchPrompt(id, (p) => sanitizePrompt({ ...p, ...patch, updated: now }, now));
    },
    async addVersion(id, version, patch = {}, now = new Date().toISOString()) {
      return patchPrompt(id, (p) => sanitizePrompt(withVersion({ ...p, ...patch }, version, now), now));
    },
    async setCurrent(id, index) {
      return patchPrompt(id, (p) => (index >= 0 && index < p.versions.length ? { ...p, current: index, updated: new Date().toISOString() } : p));
    },
    async countCopy(id) {
      return patchPrompt(id, (p) => ({ ...p, copies: p.copies + 1 }));
    },
    async deletePrompt(id) {
      await commit({ ...data, prompts: data.prompts.filter((p) => p.id !== id) });
    },

    async saveIdea(idea, type = 'standard', now = new Date().toISOString()) {
      const clean = sanitizeSavedIdea({ ...idea, id: newId(), t: now, type }, now);
      if (!clean) return null;
      if (data.ideas.some((x) => x.request === clean.request)) return data.ideas.find((x) => x.request === clean.request);
      await commit({ ...data, ideas: [clean, ...data.ideas].slice(0, LIMITS.ideas) });
      return clean;
    },
    async removeIdea(id) {
      await commit({ ...data, ideas: data.ideas.filter((x) => x.id !== id) });
    },

    activeMemories() {
      return data.memories.filter((m) => m.on).map((m) => m.text);
    },
    async addMemory(text) {
      const m = sanitizeMemory({ text, on: true });
      if (!m) return null;
      if (data.memories.some((x) => x.text === m.text)) return null;
      await commit({ ...data, memories: [...data.memories, m].slice(0, LIMITS.memories) });
      return m;
    },
    async updateMemory(id, patch) {
      await commit({ ...data, memories: data.memories.map((m) => (m.id === id ? sanitizeMemory({ ...m, ...patch }) || m : m)) });
    },
    async removeMemory(id) {
      await commit({ ...data, memories: data.memories.filter((m) => m.id !== id) });
    },

    getApiKey() {
      return apiKey;
    },
    async setApiKey(key) {
      apiKey = String(key || '').trim();
      if (apiKey) await adapter.set(API_KEY, apiKey);
      else await adapter.remove(API_KEY);
      emit();
    },

    exportJson() {
      const { prompts, ideas, memories } = data;
      return JSON.stringify({ app: 'bel-mokhtasar', v: SCHEMA, exported: new Date().toISOString(), prompts, ideas, memories }, null, 2);
    },
    // Adds what is not already here; never overwrites or deletes.
    async importJson(text) {
      let input;
      try {
        input = JSON.parse(text);
      } catch {
        throw new Error('bad_file');
      }
      if (!input || typeof input !== 'object' || input.app !== 'bel-mokhtasar') throw new Error('bad_file');
      const incoming = migrate({ v: SCHEMA, settings: data.settings, prompts: input.prompts, ideas: input.ideas, memories: input.memories });
      const ids = new Set(data.prompts.map((p) => p.id));
      const newPrompts = incoming.prompts.filter((p) => !ids.has(p.id));
      const texts = new Set(data.memories.map((m) => m.text));
      const newMemories = incoming.memories.filter((m) => !texts.has(m.text)).map((m) => ({ ...m, id: newId() }));
      const reqs = new Set(data.ideas.map((x) => x.request));
      const newIdeas = incoming.ideas.filter((x) => !reqs.has(x.request));
      const prompts = [...data.prompts, ...newPrompts].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, LIMITS.prompts);
      await commit({
        ...data,
        prompts,
        memories: [...data.memories, ...newMemories].slice(0, LIMITS.memories),
        ideas: [...data.ideas, ...newIdeas].slice(0, LIMITS.ideas),
      });
      return { prompts: newPrompts.length, memories: newMemories.length, ideas: newIdeas.length };
    },
    async clearAll() {
      await commit({ ...data, prompts: [], ideas: [], memories: [] });
    },

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export function memoryAdapter(seed = {}) {
  const m = new Map(Object.entries(seed));
  return {
    async get(k) {
      return m.has(k) ? m.get(k) : null;
    },
    async set(k, v) {
      m.set(k, String(v));
    },
    async remove(k) {
      m.delete(k);
    },
    dump: () => Object.fromEntries(m),
  };
}
