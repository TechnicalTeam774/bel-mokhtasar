// What the screens ask for (make, improve, change, follow up), each run as a
// job keyed by prompt id. A screen can be left while Claude is writing: the
// result is still saved, and the screen picks it up when it is opened again.

import { currentText } from './store.js';
import { TYPES } from './engine/types.js';

export function createJobs() {
  const running = new Map();
  const failed = new Map();
  const listeners = new Set();
  const emit = (id) => listeners.forEach((fn) => fn(id));
  return {
    busy: (id) => running.has(id),
    kind: (id) => (running.get(id) || {}).kind || null,
    error: (id) => failed.get(id) || null,
    clearError(id) {
      if (failed.delete(id)) emit(id);
    },
    run(id, kind, fn, retry) {
      if (running.has(id)) return running.get(id).promise;
      failed.delete(id);
      const promise = (async () => {
        try {
          return await fn();
        } catch (err) {
          failed.set(id, { kind, err, retry });
          throw err;
        } finally {
          running.delete(id);
          emit(id);
        }
      })();
      running.set(id, { kind, promise });
      emit(id);
      // Failures are kept in `failed` for the screen to show; nothing else needs the rejection.
      promise.catch(() => {});
      return promise;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

const mergeAnswers = (old, add) => {
  const out = [...old];
  for (const a of add) {
    const i = out.findIndex((x) => x.q === a.q);
    if (i >= 0) out[i] = a;
    else out.push(a);
  }
  return out;
};

export function createActions({ store, engine, jobs }) {
  const get = (id) => {
    const p = store.getPrompt(id);
    if (!p) throw new Error('not_found');
    return p;
  };

  const actions = {
    generate(id, { offline = false } = {}) {
      return jobs.run(id, 'generate', async () => {
        const p = get(id);
        const r = await engine.generate({
          lazy: p.lazy,
          type: p.autoType ? 'auto' : p.type,
          mode: p.mode,
          outLang: p.outLang,
          answers: p.answers,
          memories: p.memories,
          questions: 3,
          withNext: true,
          offline,
        });
        return store.addVersion(id, { kind: p.versions.length ? 'regen' : 'initial', text: r.text, engine: r.engine }, {
          title: r.title || p.title,
          type: r.type,
          autoType: false,
          questions: r.questions,
          next: r.next,
        });
      }, (opts) => actions.generate(id, opts));
    },

    applyAnswers(id, answers, { offline = false } = {}) {
      return jobs.run(id, 'answers', async () => {
        const p = get(id);
        const all = mergeAnswers(p.answers, answers);
        const r = await engine.generate({
          lazy: p.lazy,
          type: p.type,
          mode: p.mode,
          outLang: p.outLang,
          answers: all,
          memories: p.memories,
          current: currentText(p),
          questions: 0,
          withNext: false,
          offline,
        });
        return store.addVersion(id, { kind: 'answers', text: r.text, engine: r.engine }, { answers: all, questions: [] });
      }, (opts) => actions.applyAnswers(id, answers, opts));
    },

    refine(id, change, { offline = false } = {}) {
      return jobs.run(id, 'refine', async () => {
        const p = get(id);
        const r = await engine.refine({ text: currentText(p), change, offline });
        return store.addVersion(id, { kind: 'refine', text: r.text, engine: r.engine });
      }, (opts) => actions.refine(id, change, opts));
    },

    // Type, form or language changed: write it again as a new version.
    change(id, patch, { offline = false } = {}) {
      const kind = 'type' in patch ? 'type' : 'mode' in patch ? 'mode' : 'lang';
      return jobs.run(id, kind, async () => {
        const p = { ...get(id), ...patch };
        const r = await engine.generate({
          lazy: p.lazy,
          type: TYPES.includes(p.type) ? p.type : 'standard',
          mode: p.mode,
          outLang: p.outLang,
          answers: p.answers,
          memories: p.memories,
          current: kind === 'type' ? '' : currentText(get(id)),
          questions: kind === 'type' ? 3 : 0,
          withNext: kind === 'type',
          offline,
        });
        const extra = kind === 'type' ? { questions: r.questions, next: r.next } : {};
        return store.addVersion(id, { kind, text: r.text, engine: r.engine }, { ...patch, ...extra });
      }, (opts) => actions.change(id, patch, opts));
    },

    rerun(id, lazy, { offline = false } = {}) {
      return jobs.run(id, 'generate', async () => {
        await store.updatePrompt(id, { lazy });
        const p = get(id);
        const r = await engine.generate({ lazy, type: p.type, mode: p.mode, outLang: p.outLang, answers: p.answers, memories: p.memories, questions: 3, withNext: true, offline });
        return store.addVersion(id, { kind: 'regen', text: r.text, engine: r.engine }, { title: r.title || p.title, questions: r.questions, next: r.next });
      }, (opts) => actions.rerun(id, lazy, opts));
    },

    suggestQuestions(id, { offline = false } = {}) {
      return jobs.run(id, 'questions', async () => {
        const p = get(id);
        const r = await engine.suggestQuestions({ lazy: p.lazy, text: currentText(p), type: p.type, answers: p.answers, offline });
        await store.updatePrompt(id, { questions: r.questions });
        return r.questions;
      }, (opts) => actions.suggestQuestions(id, opts));
    },

    // Writes the follow-up as a prompt of its own and returns it.
    followUp(id, lazyLabel, { offline = false } = {}) {
      return jobs.run(id, 'followup', async () => {
        const p = get(id);
        const r = await engine.followUp({ lazy: p.lazy, text: currentText(p), type: p.type, outLang: p.outLang, offline });
        const created = await store.createPrompt({ lazy: `${lazyLabel}: ${p.title || p.lazy}`.slice(0, 300), type: p.type, mode: 'prompt', outLang: p.outLang });
        return store.addVersion(created.id, { kind: 'followup', text: r.text, engine: r.engine }, { title: r.title, autoType: false, next: [] });
      }, (opts) => actions.followUp(id, lazyLabel, opts));
    },

    async editText(id, text) {
      return store.addVersion(id, { kind: 'edit', text, engine: 'manual' });
    },
  };
  return actions;
}
