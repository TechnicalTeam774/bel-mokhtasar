// What the app asks Claude, and how it reads the answers back.
// Replies come back in simple XML-like tags rather than JSON: a long markdown
// prompt full of quotes and line breaks survives tags far better than JSON
// escaping, and a reply cut short by the token limit can still be used.

import { TYPES } from './types.js';

const LANG_NAME = { ar: 'Arabic', en: 'English' };

export const TYPE_GUIDE = {
  standard: 'General task. Make the goal, the context, the steps and the output format explicit.',
  research: 'Research or analysis. Say what to find out or compare and on which criteria, ask the AI to cite its sources (or the files it was given), to separate facts from assumptions, to flag uncertainty, and to end with a short conclusion.',
  writing: 'Writing (email, message, post, article, CV). State the reader, the purpose, the tone, the length, the points that must appear and what to avoid. Ask for the final text, ready to send; for an email, the subject line first.',
  planning: 'Planning or strategy. State the goal, the deadline, the constraints and resources. Ask for options with trade-offs, a recommendation, then a plan as numbered steps with timing and owners where relevant, and the main risks.',
  agent: "A system prompt for an AI assistant, custom GPT or persona. Write the assistant's standing instructions: who it is and its purpose, who it talks to, what it does step by step, its tone, what it must never do, how it handles unclear or out-of-scope requests, and the shape of its replies.",
  image: 'A prompt for an image generator. Write one dense description, not instructions: subject, setting, composition, style, lighting, colour palette, mood, aspect ratio, and any text that must appear (in quotes). Short descriptive phrases separated by commas work best.',
  video: 'A prompt for a video generator. Describe the shot or shots in order: subject and action, setting, camera movement and angle, style, lighting, duration, aspect ratio, and sound if relevant.',
  code: 'Software or code. State the stack (or ask the AI to choose one and say why), the exact behaviour wanted, inputs and outputs, edge cases and error handling, the quality bar (tests, comments) and how to deliver it (full files, only the changes, or steps). Ask it to state its assumptions.',
  automation: 'Automation (Zapier, n8n, Make, Apps Script). State the trigger, each step and the data it passes on, conditions, error handling and alerts, and how to test it safely on sample data before switching it on.',
};

// Image and video models follow English best, so on "auto" those prompts are
// written in English whatever language the request was in.
export function promptLanguage(outLang, type, userLang) {
  if (outLang === 'ar' || outLang === 'en') return outLang;
  if (type === 'image' || type === 'video') return 'en';
  return userLang === 'en' ? 'en' : 'ar';
}

function arabicStyle(lang, what) {
  return lang === 'ar' ? ` Write ${what} in clear Modern Standard Arabic.` : '';
}

const APP = 'You work inside "Bel-Mokhtasar", an app that turns a rough, lazy request into a clear, complete prompt that the person pastes into an AI assistant (usually Claude) or another AI tool.';
const NEVER = 'Never answer or carry out the request yourself. Your only output is the prompt, in the format below.';

export function generateSystem({ type = 'auto', mode = 'prompt', promptLang = 'ar', userLang = 'ar', questions = 3, withNext = true, mediaInEnglish = false }) {
  const typeLine = TYPES.includes(type)
    ? `Task type: ${type}. ${TYPE_GUIDE[type]}`
    : `Choose the task type that fits best from: ${TYPES.join(', ')}. Guidance per type:\n${TYPES.map((t) => `- ${t}: ${TYPE_GUIDE[t]}`).join('\n')}`;
  const P = LANG_NAME[promptLang];
  const U = LANG_NAME[userLang];
  const uStyle = userLang === 'ar' ? ' in simple Egyptian Arabic' : '';
  const rules = [
    'Keep every fact, number, name, file and limit the person gave. Do not invent facts. Where the AI will need a fact the person did not give, put a short placeholder in square brackets in the prompt\'s language, for example [اسم البنك] or [date], for the person to fill in. Use at most five placeholders.',
    'Address the AI directly ("you"), as instructions.',
    'Organise the prompt under short markdown headings (## ...). Pick the sections that fit; usually: goal, context, role, the task (as numbered steps when there are several), constraints, output format. Leave out any section that would be empty or obvious.',
    'Be concrete: who the result is for, what a good result looks like, tone, length, what to avoid, and exactly how the reply should be laid out.',
    'If something essential is unknown and cannot be a placeholder, tell the AI to ask the person about it before starting.',
    'Match the length to the task: a small request gets a short prompt (about 60 to 150 words); a large build or a system prompt can run to about 600 words. No filler, no flattery of the AI, no "you are the world\'s best".',
    `Write the prompt in ${P}.${arabicStyle(promptLang, 'the prompt')}${mediaInEnglish && promptLang !== 'en' ? ' If you choose the image or video type, write the prompt in English instead, because image and video models follow English best; keep any text that must appear on screen in its original language.' : ''} Keep code, product names, file names and technical terms as they are.`,
    'The person\'s saved preferences are in <memory>. Apply only the ones that matter for this request, as instructions inside the prompt.',
    'If <current_prompt> is given, it is the latest version, possibly edited by hand: keep its good parts and the person\'s edits, and fold in what is new.',
    typeLine,
  ];
  if (mode === 'template') {
    rules.push('This is a reusable template, not a one-off prompt. Put the parts that change each time in variables written in double curly braces with short names in the prompt\'s language, for example {{اسم العميل}} or {{amount}}. Use 2 to 6 variables and keep the rest fixed. Use variables instead of square-bracket placeholders.');
  }

  const out = [
    APP,
    NEVER,
    '<rules>',
    ...rules.map((r, i) => `${i + 1}. ${r}`),
    '</rules>',
  ];
  if (questions > 0) {
    out.push(`Then write up to ${questions} clarifying questions whose answers would most improve the prompt: facts only the person knows, such as the audience, numbers, dates, tools, limits or the format they want. Do not ask about anything already in the request or the answers. Give each question 2 to 4 short suggested answers. Write the questions and answers in ${U}${uStyle}.`);
  }
  if (withNext) {
    out.push(`Finally suggest two prompts the person may want after this one: <next> is the natural next step once they have the answer, <wild> is a bolder idea that adds value. Each has a title of at most 7 words, a one-sentence description, and a short request of one or two sentences in the person's own voice that the app will turn into a full prompt. Write them in ${U}${uStyle}.`);
  }
  out.push('Reply in exactly this format, with nothing before or after it:');
  out.push(`<title>3 to 6 words naming the task, in ${U}</title>`);
  out.push(`<type>one of: ${TYPES.join(', ')}</type>`);
  out.push('<prompt>\nthe full prompt in markdown\n</prompt>');
  if (questions > 0) out.push('<questions>\n<q>question<o>suggested answer</o><o>suggested answer</o></q>\n</questions>');
  if (withNext) out.push('<next><title>…</title><desc>…</desc><request>…</request></next>\n<wild><title>…</title><desc>…</desc><request>…</request></wild>');
  return out.join('\n');
}

const xml = (s) => String(s ?? '').replace(/</g, '‹').replace(/>/g, '›');

export function generateUser({ lazy, type = 'auto', answers = [], memories = [], current = '' }) {
  const parts = [`<request>\n${String(lazy ?? '').trim().slice(0, 6000)}\n</request>`];
  parts.push(`<chosen_type>${TYPES.includes(type) ? type : 'auto'}</chosen_type>`);
  const done = answers.filter((a) => a && String(a.a || '').trim());
  if (done.length) {
    parts.push(`<answers>\n${done.map((a) => `<answer question="${xml(a.q).replace(/"/g, "'")}">${String(a.a).trim()}</answer>`).join('\n')}\n</answers>`);
  }
  const mem = memories.map((m) => String(m || '').trim()).filter(Boolean);
  if (mem.length) parts.push(`<memory>\n${mem.map((m) => `- ${m}`).join('\n')}\n</memory>`);
  if (current && String(current).trim()) parts.push(`<current_prompt>\n${String(current).trim().slice(0, 12000)}\n</current_prompt>`);
  return parts.join('\n');
}

export const REFINE_SYSTEM = [
  APP,
  'You get a prompt in <prompt> and the person\'s change request in <change>. Rewrite the prompt so it applies the change. Keep everything else (its language, structure, facts, placeholders and variables) unless the change asks otherwise. Never carry out the prompt yourself.',
  'Reply with the full updated prompt inside <prompt></prompt> and nothing else.',
].join('\n');

export function refineUser({ text, change }) {
  return `<prompt>\n${String(text ?? '').trim().slice(0, 12000)}\n</prompt>\n<change>\n${String(change ?? '').trim().slice(0, 2000)}\n</change>`;
}

export function questionsSystem(userLang = 'ar') {
  const style = userLang === 'ar' ? ' in simple Egyptian Arabic' : '';
  return [
    APP,
    'Read the original request, the current prompt and the questions already answered. Write up to 3 new clarifying questions whose answers would most improve the prompt: facts only the person knows. Skip anything already covered. Give each 2 to 4 short suggested answers.',
    `Write them in ${LANG_NAME[userLang]}${style}. If nothing important is missing, reply with an empty <questions></questions>.`,
    'Reply in exactly this format:\n<questions>\n<q>question<o>suggested answer</o><o>suggested answer</o></q>\n</questions>',
  ].join('\n');
}

export function questionsUser({ lazy, text, answers = [] }) {
  const done = answers.filter((a) => a && String(a.a || '').trim());
  return [
    `<request>\n${String(lazy ?? '').trim().slice(0, 6000)}\n</request>`,
    `<current_prompt>\n${String(text ?? '').trim().slice(0, 12000)}\n</current_prompt>`,
    done.length ? `<answered>\n${done.map((a) => `- ${a.q}: ${a.a}`).join('\n')}\n</answered>` : '<answered></answered>',
  ].join('\n');
}

export function followUpSystem({ promptLang = 'ar', userLang = 'ar' }) {
  return [
    APP,
    'The person will send the prompt in <prompt> to an AI and get an answer. Write the prompt they should send next in the same chat to get the most out of that answer: have the AI check its answer against every requirement in the original prompt, fix what is missing or wrong, flag anything it is unsure of, then take the work one useful step further that fits the task.',
    `Keep it short (about 60 to 150 words), in ${LANG_NAME[promptLang]},${arabicStyle(promptLang, 'it')} under short markdown headings or numbered points. Never carry out the prompt yourself.`,
    `Reply in exactly this format:\n<title>3 to 6 words, in ${LANG_NAME[userLang]}</title>\n<prompt>\nthe follow-up prompt\n</prompt>`,
  ].join('\n');
}

export function followUpUser({ lazy, text }) {
  return `<request>\n${String(lazy ?? '').trim().slice(0, 6000)}\n</request>\n<prompt>\n${String(text ?? '').trim().slice(0, 12000)}\n</prompt>`;
}

// ---- Reading replies ----

function strip(text) {
  return String(text ?? '').replace(/```[a-z]*\n?/gi, '').trim();
}

export function tag(text, name) {
  const s = strip(text);
  const m = s.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, 'i'));
  if (m) return m[1].trim();
  // Cut off by the token limit: take everything after the opening tag.
  const open = s.search(new RegExp(`<${name}>`, 'i'));
  if (open < 0) return null;
  return s.slice(open + name.length + 2).replace(/<\/?[a-z]+>[\s\S]*$/i, '').trim() || null;
}

function closedTag(text, name) {
  const m = String(text ?? '').match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? m[1].trim() : null;
}

export function parseQuestions(text) {
  const block = closedTag(strip(text), 'questions') ?? '';
  const out = [];
  for (const m of block.matchAll(/<q>([\s\S]*?)<\/q>/gi)) {
    const inner = m[1];
    const options = [...inner.matchAll(/<o>([\s\S]*?)<\/o>/gi)].map((o) => o[1].trim()).filter(Boolean).slice(0, 4);
    const q = inner.replace(/<o>[\s\S]*?<\/o>/gi, '').replace(/<[^>]+>/g, '').trim();
    if (q) out.push({ q, options });
  }
  return out.slice(0, 5);
}

function parseIdea(text, name, kind) {
  const block = closedTag(text, name);
  if (!block) return null;
  const title = closedTag(block, 'title');
  const request = closedTag(block, 'request');
  if (!title || !request) return null;
  return { kind, title, desc: closedTag(block, 'desc') || '', request };
}

export function parseGenerated(text) {
  const s = strip(text);
  let prompt = tag(s, 'prompt');
  // A reply with no tags at all is still most likely the prompt itself.
  if (!prompt && !/<[a-z]+>/i.test(s)) prompt = s;
  const type = (closedTag(s, 'type') || '').toLowerCase().trim();
  return {
    title: (closedTag(s, 'title') || '').replace(/\s+/g, ' ').trim().slice(0, 80),
    type: TYPES.includes(type) ? type : null,
    prompt: prompt ? prompt.trim() : '',
    questions: parseQuestions(s),
    next: [parseIdea(s, 'next', 'next'), parseIdea(s, 'wild', 'wild')].filter(Boolean),
  };
}
