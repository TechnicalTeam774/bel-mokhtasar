// The offline writer: turns a rough request into a structured prompt with no
// network and no API key. It cannot rephrase the person's words the way Claude
// can, so it keeps them as the goal and builds the rest from the prompt type,
// the answers to the clarifying questions and the saved memories.

import { TYPES, PRIORITY, KEYWORDS, OFFLINE, HEADINGS, MEDIA_HEADINGS, FOLLOW_UP } from './types.js';

const TASHKEEL = /[ً-ْٰـ]/g;
const AR_PREFIXES = ['وال', 'بال', 'كال', 'فال', 'لل', 'ال', 'و', 'ب', 'ل', 'ف'];

// Lower case, no diacritics, one spelling for alef/yaa/taa marbuta, Western digits,
// punctuation turned into spaces (dots are kept for names like make.com).
export function normalize(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(TASHKEEL, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[^\p{L}\p{N}.\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(s) {
  return normalize(s)
    .split(' ')
    .map((w) => w.replace(/^\.+|\.+$/g, ''))
    .filter(Boolean);
}

function stems(token) {
  const out = [token];
  for (const p of AR_PREFIXES) if (token.length - p.length >= 2 && token.startsWith(p)) out.push(token.slice(p.length));
  return out;
}

// Where a keyword first appears (as a token index), or -1.
function firstHit(keyword, tokens, padded) {
  const raw = keyword.replace(/^!/, '');
  const prefix = raw.endsWith('*');
  const kw = normalize(raw.replace(/\*$/, ''));
  if (!kw) return -1;
  if (kw.includes(' ')) {
    const at = padded.indexOf(` ${kw} `);
    return at < 0 ? -1 : padded.slice(0, at + 1).trim().split(' ').filter(Boolean).length;
  }
  return tokens.findIndex((t) => stems(t).some((s) => (prefix ? s.startsWith(kw) : s === kw)));
}

// Scores each type by its keywords (2 for a strong word, 1 otherwise); the type
// whose strong word comes first in the request gets a bonus, because people
// usually start with what they want ("an image for a post", "a plan to learn SQL").
// Ties go to the type that comes first in PRIORITY; no match means "standard".
export function detectType(text) {
  const tokens = tokenize(text);
  const padded = ` ${tokens.join(' ')} `;
  const scores = {};
  let first = { type: null, at: Infinity };
  for (const type of PRIORITY) {
    let score = 0;
    for (const k of KEYWORDS[type] || []) {
      const at = firstHit(k, tokens, padded);
      if (at < 0) continue;
      const strong = k.startsWith('!');
      score += strong ? 2 : 1;
      if (strong && at < first.at) first = { type, at };
    }
    scores[type] = score;
  }
  if (first.type) scores[first.type] += 1.5;
  let best = 'standard';
  for (const type of PRIORITY) if (scores[type] > (scores[best] || 0)) best = type;
  return best;
}

export function detectLang(text, fallback = 'ar') {
  const s = String(text ?? '');
  const ar = (s.match(/[؀-ۿ]/g) || []).length;
  const en = (s.match(/[A-Za-z]/g) || []).length;
  if (!ar && !en) return fallback;
  return ar >= en ? 'ar' : 'en';
}

const POLITE = /^(?:لو سمحت|لو سمحتي|من فضلك|please|pls|plz|kindly)[\s,،:.-]*/i;

export function cleanRequest(text) {
  return String(text ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .replace(POLITE, '')
    .trim();
}

export function makeTitle(text, max = 48) {
  const first = cleanRequest(text).split('\n').find(Boolean) || '';
  const words = first.split(' ').slice(0, 7).join(' ');
  if (words.length <= max && words.length === first.length) return words;
  return `${words.slice(0, max).trim()}…`;
}

// Extra questions for "suggest more" once the type's own three are answered.
const EXTRA = {
  ar: [
    { id: 'example', q: 'عندك مثال للنتيجة اللي عايزها؟', label: 'مثال للنتيجة المطلوبة', options: ['أيوه (هكتبه)', 'لا'] },
    { id: 'avoid', q: 'فيه حاجة عايزه يتجنبها؟', label: 'ما يجب تجنّبه', options: ['الحشو والمقدمات', 'المصطلحات الصعبة', 'مفيش'] },
    { id: 'deadline', q: 'محتاج النتيجة إمتى؟', label: 'موعد التسليم', options: ['النهارده', 'خلال أسبوع', 'مفيش ميعاد'] },
  ],
  en: [
    { id: 'example', q: 'Do you have an example of the result you want?', label: 'Example of the result', options: ['Yes (I will write it)', 'No'] },
    { id: 'avoid', q: 'Anything it should avoid?', label: 'What to avoid', options: ['Filler and introductions', 'Jargon', 'Nothing'] },
    { id: 'deadline', q: 'When do you need the result?', label: 'Deadline', options: ['Today', 'Within a week', 'No deadline'] },
  ],
};

const answeredIds = (answers) => new Set((answers || []).map((a) => a.id).filter(Boolean));
const answeredText = (answers) => new Set((answers || []).map((a) => normalize(a.q)));

export function offlineQuestions(type, lang, answers = [], { extra = false } = {}) {
  const l = lang === 'en' ? 'en' : 'ar';
  const own = (OFFLINE[type] || OFFLINE.standard)[l].questions;
  const ids = answeredIds(answers);
  const texts = answeredText(answers);
  const open = (list) => list.filter((x) => !ids.has(x.id) && !texts.has(normalize(x.q))).map((x) => ({ ...x, options: [...x.options] }));
  const left = open(own);
  if (left.length || !extra) return left;
  return open(EXTRA[l]);
}

// The label an answer gets inside the prompt, in the prompt's language when the
// question came from the offline set, otherwise the question text itself.
function labelFor(answer, type, promptLang) {
  if (answer.id) {
    const all = [...(OFFLINE[type] || OFFLINE.standard)[promptLang].questions, ...EXTRA[promptLang]];
    const hit = all.find((x) => x.id === answer.id);
    if (hit) return hit.label;
  }
  return String(answer.label || answer.q || '').replace(/[؟?]\s*$/, '').trim();
}

const bullets = (list) => list.map((x) => `- ${x}`).join('\n');
const numbered = (list) => list.map((x, i) => `${i + 1}. ${x}`).join('\n');

export function buildOffline({ lazy, type = 'auto', mode = 'prompt', promptLang, userLang, answers = [], memories = [] }) {
  const request = cleanRequest(lazy);
  const kind = TYPES.includes(type) ? type : detectType(request);
  const uLang = userLang || detectLang(request);
  const pLang = promptLang === 'en' || promptLang === 'ar' ? promptLang : uLang;
  const base = OFFLINE[kind][pLang];
  const media = kind === 'image' || kind === 'video';
  const H = { ...HEADINGS[pLang], ...(media ? MEDIA_HEADINGS[pLang] : {}) };

  const context = answers
    .filter((a) => a && String(a.a || '').trim())
    .map((a) => `- ${labelFor(a, kind, pLang)}: ${String(a.a).trim()}`);
  if (mode === 'template') {
    const taken = new Set(answers.map((a) => a.id).filter(Boolean));
    for (const x of base.questions) if (!taken.has(x.id)) context.push(`- ${x.label}: {{${x.label}}}`);
    context.push(pLang === 'ar' ? '- التفاصيل: {{التفاصيل}}' : '- Details: {{details}}');
  }

  const parts = [`## ${H.goal}\n${request}`];
  if (context.length) parts.push(`## ${H.context}\n${context.join('\n')}`);
  if (base.role) parts.push(`## ${H.role}\n${base.role}`);
  parts.push(`## ${H.steps}\n${(media ? bullets : numbered)(base.steps)}`);
  parts.push(`## ${H.limits}\n${bullets(base.limits)}`);
  parts.push(`## ${H.format}\n${bullets(base.format)}`);
  const prefs = memories.map((m) => String(m || '').trim()).filter(Boolean);
  if (prefs.length) parts.push(`## ${H.prefs}\n${bullets(prefs)}`);

  return {
    title: makeTitle(request),
    type: kind,
    text: parts.join('\n\n'),
    questions: offlineQuestions(kind, uLang, answers),
  };
}

export function offlineNext(type, lang) {
  const t = (OFFLINE[type] || OFFLINE.standard)[lang === 'en' ? 'en' : 'ar'];
  return [{ kind: 'next', ...t.next }, { kind: 'wild', ...t.wild }];
}

// Without Claude a change request cannot be woven into the text, so it is added
// as an explicit instruction at the end, under its own heading.
export function offlineRefine(text, change, lang) {
  const line = `- ${String(change ?? '').trim()}`;
  const heading = `## ${HEADINGS[lang === 'en' ? 'en' : 'ar'].extra}`;
  const body = String(text ?? '').trimEnd();
  if (body.includes(heading)) return `${body}\n${line}`;
  return `${body}\n\n${heading}\n${line}`;
}

export function offlineFollowUp(lang) {
  return { ...FOLLOW_UP[lang === 'en' ? 'en' : 'ar'] };
}

const VAR = /\{\{\s*([^{}\n]{1,40}?)\s*\}\}/g;

export function templateVars(text) {
  const seen = [];
  for (const m of String(text ?? '').matchAll(VAR)) if (!seen.includes(m[1])) seen.push(m[1]);
  return seen;
}

export function fillTemplate(text, values = {}) {
  return String(text ?? '').replace(VAR, (whole, name) => {
    const v = values[name];
    return typeof v === 'string' && v.trim() ? v.trim() : whole;
  });
}

// Adds answer lines to the context section of an existing prompt (creating the
// section after the goal if needed), so answering questions offline never throws
// away edits the person made by hand.
export function mergeAnswers(text, answers, { type = 'standard', lang = 'ar' } = {}) {
  const pLang = lang === 'en' ? 'en' : 'ar';
  const kind = TYPES.includes(type) ? type : 'standard';
  const lines = answers
    .filter((a) => a && String(a.a || '').trim())
    .map((a) => `- ${labelFor(a, kind, pLang)}: ${String(a.a).trim()}`)
    .filter((l) => !String(text).includes(l));
  if (!lines.length) return String(text);
  const names = [HEADINGS[pLang].context, MEDIA_HEADINGS[pLang].context];
  const blocks = String(text).split(/\n(?=## )/);
  const at = blocks.findIndex((b) => names.some((n) => b.startsWith(`## ${n}\n`) || b.trim() === `## ${n}`));
  if (at >= 0) {
    blocks[at] = `${blocks[at].trimEnd()}\n${lines.join('\n')}`;
  } else {
    const heading = (kind === 'image' || kind === 'video') ? MEDIA_HEADINGS[pLang].context : HEADINGS[pLang].context;
    blocks.splice(Math.min(1, blocks.length), 0, `## ${heading}\n${lines.join('\n')}`);
  }
  return blocks.map((b) => b.trimEnd()).join('\n\n');
}
