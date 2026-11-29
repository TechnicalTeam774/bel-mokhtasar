// One entry point for writing prompts. With an API key (and a Claude model
// chosen) Claude writes them; otherwise, or when asked to with { offline: true },
// the offline writer does. Every result says which engine produced it.

import { ClaudeError } from '../claude.js';
import { TYPES } from './types.js';
import { buildOffline, mergeAnswers, offlineQuestions, offlineNext, offlineRefine, offlineFollowUp, detectLang, detectType, makeTitle } from './offline.js';
import { generateSystem, generateUser, parseGenerated, REFINE_SYSTEM, refineUser, questionsSystem, questionsUser, parseQuestions, followUpSystem, followUpUser, tag, promptLanguage } from './prompts.js';

export const OFFLINE_ENGINE = 'offline';

export function createEngine({ claude, getSettings }) {
  const usesClaude = (opts = {}) => !opts.offline && getSettings().model !== OFFLINE_ENGINE && claude.hasKey();

  function languages(lazy, type, outLang) {
    const s = getSettings();
    const userLang = detectLang(lazy, s.lang);
    const out = outLang || s.outLang || 'auto';
    const guess = TYPES.includes(type) ? type : detectType(lazy);
    return { userLang, out, promptLang: promptLanguage(out, guess, userLang) };
  }

  return {
    usesClaude,
    engineName: (opts) => (usesClaude(opts) ? getSettings().model : OFFLINE_ENGINE),

    // A new prompt from the rough request, or a rewrite of it after answers,
    // a type change or a language change (pass the current text as `current`).
    async generate({ lazy, type = 'auto', mode = 'prompt', outLang, answers = [], memories = [], current = '', questions = 3, withNext = true, offline = false }) {
      const { userLang, out, promptLang } = languages(lazy, type, outLang);
      if (usesClaude({ offline })) {
        const system = generateSystem({ type, mode, promptLang, userLang, questions, withNext, mediaInEnglish: out === 'auto' && !TYPES.includes(type) });
        const r = await claude.complete({ system, user: generateUser({ lazy, type, answers, memories, current }), maxTokens: 4000 });
        const p = parseGenerated(r.text);
        if (!p.prompt) throw new ClaudeError('bad_response');
        const finalType = TYPES.includes(type) ? type : p.type || detectType(lazy);
        return {
          title: p.title || makeTitle(lazy),
          type: finalType,
          text: p.prompt,
          questions: p.questions.slice(0, questions),
          next: withNext ? (p.next.length ? p.next : offlineNext(finalType, userLang)) : [],
          engine: getSettings().model,
          truncated: r.stopReason === 'max_tokens',
        };
      }
      const offLang = out === 'ar' || out === 'en' ? out : userLang;
      if (current && String(current).trim() && answers.length) {
        const kind = TYPES.includes(type) ? type : detectType(lazy);
        return {
          title: makeTitle(lazy),
          type: kind,
          text: mergeAnswers(current, answers, { type: kind, lang: detectLang(current, offLang) }),
          questions: questions > 0 ? offlineQuestions(kind, userLang, answers).slice(0, questions) : [],
          next: withNext ? offlineNext(kind, userLang) : [],
          engine: OFFLINE_ENGINE,
        };
      }
      const o = buildOffline({ lazy, type, mode, promptLang: offLang, userLang, answers, memories });
      return {
        ...o,
        questions: questions > 0 ? o.questions.slice(0, questions) : [],
        next: withNext ? offlineNext(o.type, userLang) : [],
        engine: OFFLINE_ENGINE,
      };
    },

    async refine({ text, change, offline = false }) {
      if (usesClaude({ offline })) {
        const r = await claude.complete({ system: REFINE_SYSTEM, user: refineUser({ text, change }), maxTokens: 4000 });
        const updated = tag(r.text, 'prompt') || (/<[a-z]+>/i.test(r.text) ? '' : r.text.trim());
        if (!updated) throw new ClaudeError('bad_response');
        return { text: updated, engine: getSettings().model };
      }
      return { text: offlineRefine(text, change, detectLang(text, getSettings().lang)), engine: OFFLINE_ENGINE };
    },

    async suggestQuestions({ lazy, text, type = 'standard', answers = [], offline = false }) {
      const userLang = detectLang(lazy, getSettings().lang);
      if (usesClaude({ offline })) {
        const r = await claude.complete({ system: questionsSystem(userLang), user: questionsUser({ lazy, text, answers }), maxTokens: 800 });
        return { questions: parseQuestions(r.text).slice(0, 3), engine: getSettings().model };
      }
      return { questions: offlineQuestions(type, userLang, answers, { extra: true }).slice(0, 3), engine: OFFLINE_ENGINE };
    },

    async followUp({ lazy, text, type = 'standard', outLang, offline = false }) {
      const { userLang, promptLang } = languages(lazy, type, outLang);
      if (usesClaude({ offline })) {
        const r = await claude.complete({ system: followUpSystem({ promptLang, userLang }), user: followUpUser({ lazy, text }), maxTokens: 1500 });
        const body = tag(r.text, 'prompt');
        if (!body) throw new ClaudeError('bad_response');
        return { title: tag(r.text, 'title') || offlineFollowUp(userLang).title, text: body, engine: getSettings().model };
      }
      const f = offlineFollowUp(detectLang(text, userLang));
      return { title: offlineFollowUp(userLang).title, text: f.text, engine: OFFLINE_ENGINE };
    },
  };
}
