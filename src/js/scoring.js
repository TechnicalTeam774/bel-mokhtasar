// Offline analysis of a request written or spoken to an AI assistant.
// Pure functions only: no DOM, storage or network, so everything here is unit-tested
// in tests/unit/scoring.test.js. Patterns are written in normalized form
// (see normalize): plain alef, ي for ى, ه for ة, Western digits, lower-case Latin.

const AR_MARKS = /[ً-ْٰـ]/g;

export function normalize(text) {
  return String(text ?? '')
    .replace(AR_MARKS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .replace(/[“”«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .toLowerCase()
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(text) {
  return normalize(text)
    .split(/[\s،,؛;.!?؟:()[\]{}"…–—]+/)
    .filter((w) => w && !/^[-/']+$/.test(w));
}

export function wordCount(text) {
  return tokenize(text).length;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Arabic terms may carry a conjunction or article in front (و، ف، ب، ل، ال)
// and a pronoun after (اكتبلي، راجعها), so only the start is anchored.
function arRx(terms) {
  return new RegExp(`(?:^|\\s)(?:[وفبلك]?(?:ال)?)(?:${terms.map(esc).join('|')})`, 'g');
}
function enRx(terms) {
  return new RegExp(`\\b(?:${terms.map(esc).join('|')})`, 'g');
}
// Whole words or phrases only: used for fillers, where substrings would over-count.
function exactRx(terms) {
  return new RegExp(`(?:^|\\s)(${terms.map(esc).join('|')})(?=$|\\s)`, 'g');
}
function hits(rx, text) {
  rx.lastIndex = 0;
  return (text.match(rx) || []).length;
}

const GOAL = [
  arRx(['عايز', 'عاوز', 'محتاج', 'اكتب', 'اعمل', 'راجع', 'قارن', 'لخص', 'اشرح', 'فهمني', 'طلع', 'حول', 'رتب', 'ترجم', 'صحح', 'ابعت', 'رد علي', 'حلل', 'احسب', 'جهز', 'عدل', 'نضف', 'قولي', 'ساعدني', 'ممكن ت', 'اقترح', 'صمم', 'ظبط', 'ضيف', 'شيل', 'وريني', 'اديني', 'ابني', 'حضر', 'اختصر', 'قيم', 'اختار', 'بلغ', 'فكرني', 'قرر']),
  enRx(['write', 'make', 'create', 'draft', 'review', 'compare', 'summari', 'explain', 'check', 'calculate', 'build', 'fix', 'translate', 'reply', 'send', 'list', 'analy', 'help me', 'can you', 'could you', 'please', 'i need', 'i want', 'give me', 'show me', 'prepare', 'design', 'find', 'convert', 'rewrite', 'shorten', 'clean', 'decide', 'recommend', 'suggest', 'ask', 'want', 'need', 'tell', 'remind', 'inform', 'notify', 'topic:', 'final output']),
];
const CONTEXT = [
  arRx(['بخصوص', 'عن ', 'عشان', 'علشان', 'لان', 'بسبب', 'مبلغ', 'ميرشنت', 'عميل', 'بنك', 'تحويل', 'تسويه', 'فرق', 'حساب', 'شهر', 'امبارح', 'النهارده', 'بكره', 'يوم', 'تاريخ', 'فاتوره', 'عموله', 'رصيد', 'شركه', 'مدير', 'زميل', 'فريق', 'مشروع', 'تطبيق', 'موقع', 'شاشه', 'زرار', 'اجتماع', 'مصاريف', 'قرار']),
  enRx(['regarding', 'about', 'because', 'due to', 'amount', 'merchant', 'client', 'customer', 'bank', 'transfer', 'settlement', 'difference', 'account', 'invoice', 'balance', 'yesterday', 'today', 'tomorrow', 'month', 'date', 'team', 'manager', 'colleague', 'project', 'app', 'website', 'screen', 'button', 'meeting', 'expenses', 'decision']),
];
const SOURCE = [
  arRx(['ملف', 'مرفق', 'شيت', 'ستيتمنت', 'جدول', 'صوره', 'سكرين', 'لينك', 'رابط', 'شات', 'داتا', 'بيانات', 'الارقام دي', 'الايميل اللي', 'كود', 'تقرير', 'اكسل', 'pdf', 'csv', 'الرساله اللي', 'النص ده', 'الكلام ده', 'نوتس', 'تسجيل']),
  enRx(['file', 'attached', 'attachment', 'sheet', 'statement', 'table', 'screenshot', 'image', 'link', 'data', 'csv', 'pdf', 'excel', 'email below', 'transcript', 'notes', 'report', 'the text', 'this code', 'below', 'recording']),
];
const FORMAT = [
  arRx(['ايميل', 'رساله', 'جدول', 'نقط', 'نقاط', 'خطوات', 'سطر', 'سطور', 'فقره', 'ملخص', 'شيت', 'اكسل', 'كود', 'قايمه', 'قائمه', 'مثال', 'كلمه', 'كلمات', 'تقرير', 'صفحه', 'خطه', 'بالعربي', 'بالانجليزي', 'رسمي', 'بسيط', 'قصير', 'مختصر', 'طويل', 'واتساب', 'سلاك', 'رد ', 'اختيار واحد', 'مقارنه']),
  enRx(['email', 'message', 'table', 'bullet', 'steps', 'line', 'paragraph', 'summary', 'spreadsheet', 'excel', 'code', 'list', 'example', 'words', 'report', 'page', 'slides', 'plan', 'formal', 'casual', 'short', 'brief', 'concise', 'detailed', 'in arabic', 'in english', 'slack', 'whatsapp', 'one recommendation', 'comparison']),
];
const LENGTH = /\d+\s*(?:سطر|سطور|كلمه|كلمات|نقط|نقاط|نقطه|فقرات|فقره|lines?|words?|bullets?|points?|paragraphs?|sentences?)/;
const LIMITS = [
  arRx(['ممنوع', 'متضيفش', 'متغيرش', 'متذكرش', 'متكتبش', 'متلمسش', 'متستخدمش', 'ماتستخدمش', 'متحطش', 'متبعتش', 'متزودش', 'من غير', 'بدون', 'ماعدا', 'غير مسموح', 'مش عايز', 'التزم', 'لازم', 'بشرط', 'حد اقصي', 'اقل من', 'مايزيدش', 'خليك في']),
  enRx(["don't", 'do not', 'dont', 'without', 'avoid', 'never', 'only', 'except', 'no more than', 'at most', 'must', 'keep it', 'limit', 'exclude', 'no lecture', 'not include']),
];
const FILLER_TERMS = ['يعني', 'اللي هو', 'اللي هي', 'بص', 'طب', 'امم', 'اممم', 'ممم', 'اه', 'ايوه يعني', 'مش عارف', 'كده يعني', 'فاهمني', 'زي ما تقول', 'بقي', 'um', 'umm', 'uh', 'uhh', 'erm', 'you know', 'basically', 'actually', 'kind of', 'sort of', 'i mean', 'so yeah', 'literally'];
const FILLERS = exactRx(FILLER_TERMS);
const VAGUE_TERMS = ['حاجه كده', 'اي حاجه', 'زي ما انت شايف', 'انت عارف', 'حاجات', 'وكده', 'الحاجات دي', 'اي كلام', 'شويه حاجات', 'اللي قلتلك عليه', 'something', 'stuff', 'whatever', 'you know what i mean', 'etc', 'and so on', 'things like that', 'somehow', 'some kind of'];
const VAGUE = new RegExp(`(?:^|\\s)(${VAGUE_TERMS.map(esc).join('|')})(?=$|[\\s،,.!?؟])`, 'g');
const VAGUE_CORRECTION = new RegExp(`(?:^|\\s)(${['مش ده', 'غلط كده', 'مش مظبوط', 'مش عاجبني', 'حاول تاني', 'عيد تاني', 'مش كده', 'not right', 'try again', 'redo', 'no that', 'not what i wanted'].map(esc).join('|')})`, 'g');
const MONTHS = /(?:يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|january|february|march|april|may|june|july|august|september|october|november|december)/g;

const ELEMENTS = ['goal', 'context', 'source', 'format', 'limits'];
export { ELEMENTS };

function anyHit(list, text) {
  return list.reduce((n, rx) => n + hits(rx, text), 0);
}

export function findFillers(text) {
  const norm = normalize(text);
  const counts = new Map();
  FILLERS.lastIndex = 0;
  let m;
  while ((m = FILLERS.exec(norm))) {
    counts.set(m[1], (counts.get(m[1]) || 0) + 1);
    FILLERS.lastIndex = m.index + m[0].length;
  }
  return [...counts.entries()].map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count);
}

export function findVague(text) {
  const norm = normalize(text);
  const found = new Set();
  VAGUE.lastIndex = 0;
  let m;
  while ((m = VAGUE.exec(norm))) {
    found.add(m[1]);
    VAGUE.lastIndex = m.index + m[0].length;
  }
  return [...found];
}

// Facts the reader can act on: amounts, IDs, dates, months and acronyms such as PSP or RRN.
export function findSpecifics(text) {
  const raw = String(text ?? '');
  const norm = normalize(raw);
  const set = new Set();
  for (const m of norm.match(/\b[a-z]{2,5}-?\d{2,}\b/g) || []) set.add(m);
  for (const m of norm.match(/\d+(?:[./]\d+)*/g) || []) set.add(m);
  for (const m of norm.match(MONTHS) || []) set.add(m);
  for (const m of raw.match(/\b[A-Z]{2,6}\b/g) || []) set.add(m.toLowerCase());
  return [...set];
}

const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));

function brevityScore(words) {
  if (words < 5) return 25;
  if (words < 10) return 60;
  if (words <= 90) return 100;
  if (words <= 140) return 80;
  return clamp(80 - (words - 140) / 2, 40);
}

export function detectType(text) {
  const n = normalize(text);
  if (/اشرح|فهمني|يعني ايه|ازاي بي|explain|what does|what is/.test(n)) return 'explain';
  if (/ايميل|email|mail|(?:^|\s)رساله|message/.test(n)) return 'email';
  if (/(?:^|\s)(?:ال)?(?:شيت|اداه|تول|تطبيق|ابلكيشن|موقع|سكريبت|زرار|شاشه)|sheet|tool|\bapp\b|website|script|button|screen/.test(n)) return 'tool';
  if (/فرق|ريكونس|reconc|ستيتمنت|statement|تسويه|settle|\bmid\b|mid-?\d|باتش|batch/.test(n)) return 'diff';
  return 'request';
}

export function analyzeRequest(text) {
  const norm = normalize(text);
  const words = tokenize(text).length;
  const specifics = findSpecifics(text);
  const fillers = findFillers(text);
  const vague = findVague(text);
  const fillerCount = fillers.reduce((n, f) => n + f.count, 0);
  const elements = {
    goal: anyHit(GOAL, norm) > 0,
    context: specifics.length > 0 || (anyHit(CONTEXT, norm) > 0 && words >= 6),
    source: anyHit(SOURCE, norm) > 0,
    format: anyHit(FORMAT, norm) > 0 || LENGTH.test(norm),
    limits: anyHit(LIMITS, norm) > 0,
  };
  const structure = clamp(
    (elements.goal ? 30 : 0) + (elements.context ? 25 : 0) + (elements.format ? 25 : 0)
    + (elements.source ? 10 : 0) + (elements.limits ? 10 : 0),
  );
  const clarity = clamp(100 - vague.length * 15 - fillerCount * 6 - (elements.goal ? 0 : 25) - (words < 5 ? 30 : 0));
  const precision = specifics.length >= 2 ? 100 : specifics.length === 1 ? 75 : elements.context ? 55 : 30;
  const brevity = brevityScore(words);
  const score = words === 0 ? 0 : clamp(structure * 0.35 + clarity * 0.25 + precision * 0.2 + brevity * 0.2);
  const type = detectType(text);

  const tips = [];
  if (!elements.goal) tips.push({ key: 'tip_goal' });
  if (!elements.context) tips.push({ key: 'tip_context' });
  if (!elements.format) tips.push({ key: 'tip_format' });
  if (!elements.source && type === 'diff') tips.push({ key: 'tip_source' });
  if (vague.length) tips.push({ key: 'tip_vague', vars: { list: vague.slice(0, 3).join('، ') } });
  if (fillerCount >= 2) tips.push({ key: 'tip_fillers', vars: { list: fillers.slice(0, 3).map((f) => f.word).join('، ') } });
  if (words > 140) tips.push({ key: 'tip_long' });
  if (words > 0 && words < 5) tips.push({ key: 'tip_short' });
  if (!elements.limits && tips.length === 0) tips.push({ key: 'tip_limits' });

  return { words, elements, specifics, fillers, fillerCount, vague, type, subscores: { structure, clarity, precision, brevity }, score, tips };
}

// Facts may be one list for both languages (numbers, IDs) or one list per language.
export function factsFor(item, lang) {
  const f = item.keyFacts;
  if (!f) return [];
  return Array.isArray(f) ? f : f[lang] || f.en || [];
}

// Numbers must match whole (24 is not inside 12450); words may match inside longer words.
export function contains(normText, term) {
  const t = normalize(term);
  if (/^\d+$/.test(t)) return new RegExp(`(?<!\\d)${t}(?!\\d)`).test(normText);
  return normText.includes(t);
}

export function factsKept(text, facts) {
  const norm = normalize(text);
  const kept = facts.filter((f) => contains(norm, f));
  return { kept: kept.length, total: facts.length, ratio: facts.length ? kept.length / facts.length : 1, missing: facts.filter((f) => !kept.includes(f)) };
}

export function scoreChoice(item, choice) {
  const correct = choice === item.answer;
  return { score: correct ? 100 : 0, correct };
}

export function scoreStructure(item, text, lang = 'ar') {
  const a = analyzeRequest(text);
  const required = item.require || ['goal', 'context', 'format'];
  const present = required.filter((e) => a.elements[e]);
  const facts = factsKept(text, factsFor(item, lang));
  // This drill is about turning one run-on sentence into separate parts.
  const lines = String(text).split(/\n+/).filter((l) => l.trim()).length;
  const laidOut = lines >= 3;
  const score = a.words === 0 ? 0 : clamp((present.length / required.length) * 40 + facts.ratio * 30 + a.subscores.clarity * 0.15 + (laidOut ? 15 : 0));
  const parts = required.map((e) => ({ key: `el_${e}`, ok: a.elements[e] }));
  if (facts.total) parts.push({ key: 'part_facts', ok: facts.kept === facts.total, vars: { kept: facts.kept, total: facts.total } });
  parts.push({ key: 'part_layout', ok: laidOut });
  const tips = a.tips.filter((t) => t.key !== 'tip_limits' || required.includes('limits'));
  if (!laidOut) tips.unshift({ key: 'tip_layout' });
  if (facts.missing.length) tips.unshift({ key: 'tip_missing_facts', vars: { list: facts.missing.join('، ') } });
  return { score, parts, tips, analysis: a };
}

export function scoreCorrection(item, text) {
  const norm = normalize(text);
  const groups = item.must || [];
  const met = groups.filter((alts) => alts.some((alt) => contains(norm, alt)));
  VAGUE_CORRECTION.lastIndex = 0;
  const vague = VAGUE_CORRECTION.test(norm);
  const words = tokenize(text).length;
  const parts = [
    { key: 'part_pinpoint', ok: met.length === groups.length },
    { key: 'part_not_vague', ok: !vague || met.length === groups.length },
    { key: 'part_short', ok: words > 0 && words <= 30 },
  ];
  const score = words === 0 ? 0 : clamp((groups.length ? met.length / groups.length : 1) * 75 + (parts[1].ok ? 15 : 0) + (parts[2].ok ? 10 : 0));
  const tips = [];
  if (met.length < groups.length) tips.push({ key: 'tip_pinpoint' });
  if (vague && met.length < groups.length) tips.push({ key: 'tip_vague_correction' });
  if (words > 30) tips.push({ key: 'tip_long_correction' });
  return { score, parts, tips };
}

export function scoreShorten(item, text, lang = 'ar') {
  const words = tokenize(text).length;
  const max = item.maxWords || 35;
  const facts = factsKept(text, factsFor(item, lang));
  const a = analyzeRequest(text);
  const lengthScore = words === 0 ? 0 : words <= max ? 100 : clamp(100 - (words - max) * 5);
  const score = words === 0 ? 0 : clamp(facts.ratio * 50 + lengthScore * 0.35 + (a.elements.goal || a.elements.format ? 15 : 0));
  const parts = [
    { key: 'part_length', ok: words > 0 && words <= max, vars: { words, max } },
    { key: 'part_facts', ok: facts.kept === facts.total, vars: { kept: facts.kept, total: facts.total } },
  ];
  const tips = [];
  if (words > max) tips.push({ key: 'tip_cut', vars: { extra: words - max } });
  if (facts.missing.length) tips.push({ key: 'tip_missing_facts', vars: { list: facts.missing.join('، ') } });
  return { score, parts, tips, analysis: a };
}

// Spoken requests: the written analysis plus pace and fillers per 100 words.
export function analyzeSpeech(text, seconds) {
  const a = analyzeRequest(text);
  const secs = Math.max(1, Number(seconds) || 1);
  const wpm = Math.round(a.words / (secs / 60));
  const per100 = a.words ? (a.fillerCount / a.words) * 100 : 0;
  const pace = a.words === 0 ? 0 : wpm < 60 ? 55 : wpm < 80 ? 80 : wpm <= 160 ? 100 : wpm <= 200 ? 75 : 50;
  const fillerScore = clamp(100 - Math.max(0, per100 - 2) * 10);
  const fluency = clamp(pace * 0.5 + fillerScore * 0.5);
  const score = a.words === 0 ? 0 : clamp(a.score * 0.6 + fluency * 0.4);
  const parts = [
    { key: 'part_pace', ok: wpm >= 80 && wpm <= 160, vars: { wpm } },
    { key: 'part_fillers', ok: per100 <= 2, vars: { count: a.fillerCount } },
    { key: 'el_goal', ok: a.elements.goal },
    { key: 'el_context', ok: a.elements.context },
    { key: 'el_format', ok: a.elements.format },
  ];
  const tips = [...a.tips];
  if (wpm > 160) tips.unshift({ key: 'tip_slow_down' });
  if (a.words && wpm < 60) tips.unshift({ key: 'tip_speed_up' });
  return { score, parts, tips, analysis: a, wpm, fluency, seconds: secs };
}

// Which skills an exercise type trains; each attempt moves these averages.
export const SKILLS_BY_TYPE = {
  gap: ['structure'],
  structure: ['structure', 'precision'],
  correct: ['precision', 'clarity'],
  shorten: ['brevity', 'precision'],
  speak: ['speaking', 'clarity'],
  coach: ['clarity', 'structure'],
};
