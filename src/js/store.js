// App state kept on the device: settings and progress in one JSON document,
// the Claude API key on its own key so it never ends up in an export.
// The storage adapter is injected (Capacitor Preferences on the phone,
// localStorage on the web, memory in tests), so this module has no platform code.

import { SKILLS_BY_TYPE } from './scoring.js';

export const DATA_KEY = 'bm.data';
export const API_KEY = 'bm.apiKey';
export const SCHEMA = 1;
export const HISTORY_LIMIT = 60;
export const XP_PER_LEVEL = 100;
export const SKILLS = ['clarity', 'structure', 'precision', 'brevity', 'speaking'];

export const MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5'];

export function defaults() {
  return {
    v: SCHEMA,
    settings: { lang: 'ar', speechLang: 'ar-EG', theme: 'system', dailyGoal: 3, model: MODELS[0], onboarded: false },
    progress: {
      xp: 0,
      streak: 0,
      lastDay: null,
      days: {},
      skills: Object.fromEntries(SKILLS.map((s) => [s, { avg: 0, n: 0 }])),
      byType: {},
      history: [],
    },
  };
}

// Keeps whatever is valid in stored data and fills the rest from defaults,
// so an older or damaged document never breaks the app.
export function migrate(input) {
  const base = defaults();
  if (!input || typeof input !== 'object') return base;
  const s = { ...base.settings, ...(input.settings || {}) };
  if (!['ar', 'en'].includes(s.lang)) s.lang = 'ar';
  if (!['system', 'light', 'dark'].includes(s.theme)) s.theme = 'system';
  if (!MODELS.includes(s.model)) s.model = MODELS[0];
  s.dailyGoal = [1, 3, 5, 10].includes(Number(s.dailyGoal)) ? Number(s.dailyGoal) : 3;
  const p = input.progress || {};
  const skills = { ...base.progress.skills };
  for (const k of SKILLS) {
    const v = p.skills && p.skills[k];
    if (v && Number.isFinite(v.avg) && Number.isFinite(v.n)) skills[k] = { avg: v.avg, n: v.n };
  }
  return {
    v: SCHEMA,
    settings: s,
    progress: {
      xp: Number.isFinite(p.xp) ? Math.max(0, p.xp) : 0,
      streak: Number.isFinite(p.streak) ? Math.max(0, p.streak) : 0,
      lastDay: typeof p.lastDay === 'string' ? p.lastDay : null,
      days: p.days && typeof p.days === 'object' ? p.days : {},
      skills,
      byType: p.byType && typeof p.byType === 'object' ? p.byType : {},
      history: Array.isArray(p.history) ? p.history.slice(0, HISTORY_LIMIT) : [],
    },
  };
}

export function dayKey(date = new Date()) {
  const d = new Date(date);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function daysBetween(a, b) {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86400000);
}

export function xpFor(score) {
  return 2 + Math.round(Math.max(0, Math.min(100, score)) / 10);
}

export function levelOf(xp) {
  return { level: Math.floor(xp / XP_PER_LEVEL) + 1, into: xp % XP_PER_LEVEL, need: XP_PER_LEVEL };
}

// Pure update: returns the new progress and the XP the attempt earned.
export function applyAttempt(progress, { type, itemId = null, score, title = '' }, now = new Date()) {
  const p = JSON.parse(JSON.stringify(progress));
  const today = dayKey(now);
  const gained = xpFor(score);
  p.xp += gained;
  if (p.lastDay !== today) {
    const gap = p.lastDay ? daysBetween(p.lastDay, today) : null;
    p.streak = gap === 1 ? p.streak + 1 : 1;
    p.lastDay = today;
  } else if (p.streak === 0) {
    p.streak = 1;
  }
  p.days[today] = (p.days[today] || 0) + 1;
  const keep = Object.keys(p.days).sort().slice(-60);
  p.days = Object.fromEntries(keep.map((k) => [k, p.days[k]]));
  for (const skill of SKILLS_BY_TYPE[type] || []) {
    const cur = p.skills[skill] || { avg: 0, n: 0 };
    const n = cur.n + 1;
    // Running mean for the first 10 attempts, then a moving average that favours recent work.
    const w = n <= 10 ? 1 / n : 0.1;
    p.skills[skill] = { avg: Math.round((cur.avg + (score - cur.avg) * w) * 10) / 10, n };
  }
  const t = p.byType[type] || { done: 0, best: 0, total: 0 };
  p.byType[type] = { done: t.done + 1, best: Math.max(t.best, score), total: (t.total || 0) + score };
  p.history.unshift({ t: now.toISOString(), type, itemId, score: Math.round(score), xp: gained, title: String(title).slice(0, 80) });
  p.history = p.history.slice(0, HISTORY_LIMIT);
  return { progress: p, gained };
}

// A streak counts only while the last active day is today or yesterday.
export function liveStreak(progress, now = new Date()) {
  if (!progress.lastDay) return 0;
  const gap = daysBetween(progress.lastDay, dayKey(now));
  return gap <= 1 ? progress.streak : 0;
}

export function lastDays(progress, count = 7, now = new Date()) {
  const out = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const k = dayKey(d);
    out.push({ key: k, count: progress.days[k] || 0, weekday: d.getDay() });
  }
  return out;
}

export function recentIds(progress, type, count = 6) {
  return progress.history.filter((h) => h.type === type && h.itemId).slice(0, count).map((h) => h.itemId);
}

export function createStore(adapter) {
  let data = defaults();
  let apiKey = '';
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => fn(data));

  async function persist() {
    await adapter.set(DATA_KEY, JSON.stringify(data));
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
    get progress() {
      return data.progress;
    },
    async setSettings(patch) {
      data = migrate({ ...data, settings: { ...data.settings, ...patch } });
      await persist();
      emit();
      return data.settings;
    },
    async recordAttempt(attempt, now = new Date()) {
      const { progress, gained } = applyAttempt(data.progress, attempt, now);
      data = { ...data, progress };
      await persist();
      emit();
      return gained;
    },
    async resetProgress() {
      data = { ...data, progress: defaults().progress };
      await persist();
      emit();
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
      return JSON.stringify({ app: 'bel-mokhtasar', exported: new Date().toISOString(), ...data }, null, 2);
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
