import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateSystem, generateUser, parseGenerated, parseQuestions, tag, promptLanguage, refineUser, questionsSystem, followUpSystem, TYPE_GUIDE } from '../../src/js/engine/prompts.js';
import { TYPES } from '../../src/js/engine/types.js';

test('every type has guidance for Claude', () => {
  for (const t of TYPES) assert.ok(TYPE_GUIDE[t] && TYPE_GUIDE[t].length > 40, t);
});

test('the system prompt states the job, the rules and the reply format', () => {
  const s = generateSystem({ type: 'code', promptLang: 'ar', userLang: 'ar' });
  assert.match(s, /Never answer or carry out the request yourself/);
  assert.match(s, /Task type: code\./);
  assert.match(s, /Write the prompt in Arabic\. Write the prompt in clear Modern Standard Arabic\./);
  assert.match(s, /simple Egyptian Arabic/);
  assert.match(s, /<questions>/);
  assert.match(s, /<next><title>/);
  assert.doesNotMatch(s, /double curly braces/);
});

test('auto type lists the choices; template mode asks for variables; options can be turned off', () => {
  const s = generateSystem({ type: 'auto', mode: 'template', promptLang: 'en', userLang: 'en', questions: 0, withNext: false });
  assert.match(s, /Choose the task type that fits best/);
  for (const t of TYPES) assert.match(s, new RegExp(`- ${t}: `));
  assert.match(s, /double curly braces/);
  assert.doesNotMatch(s, /<questions>/);
  assert.doesNotMatch(s, /<next>/);
  assert.doesNotMatch(s, /Modern Standard Arabic/);
});

test('on auto, image and video prompts may switch to English', () => {
  assert.match(generateSystem({ promptLang: 'ar', mediaInEnglish: true }), /If you choose the image or video type, write the prompt in English/);
  assert.doesNotMatch(generateSystem({ promptLang: 'ar' }), /If you choose the image or video type/);
});

test('promptLanguage follows the setting, then the type, then the request', () => {
  assert.equal(promptLanguage('en', 'writing', 'ar'), 'en');
  assert.equal(promptLanguage('auto', 'image', 'ar'), 'en');
  assert.equal(promptLanguage('auto', 'writing', 'ar'), 'ar');
  assert.equal(promptLanguage('auto', 'writing', 'en'), 'en');
});

test('the user message carries the request, answers, memory and current prompt', () => {
  const u = generateUser({ lazy: ' اكتب ايميل ', type: 'writing', answers: [{ q: 'لمين "المدير"؟ <x>', a: 'المدير' }, { q: 'فاضي', a: ' ' }], memories: ['خليك مختصر'], current: '## الهدف\nكذا' });
  assert.match(u, /<request>\nاكتب ايميل\n<\/request>/);
  assert.match(u, /<chosen_type>writing<\/chosen_type>/);
  assert.match(u, /<answer question="لمين 'المدير'؟ ‹x›">المدير<\/answer>/);
  assert.doesNotMatch(u, /فاضي/);
  assert.match(u, /<memory>\n- خليك مختصر\n<\/memory>/);
  assert.match(u, /<current_prompt>\n## الهدف\nكذا\n<\/current_prompt>/);
  assert.match(generateUser({ lazy: 'x', type: 'nonsense' }), /<chosen_type>auto<\/chosen_type>/);
});

const REPLY = `<title>إيميل فرق التسوية</title>
<type>writing</type>
<prompt>
## الهدف
اكتب إيميلًا إلى [اسم البنك].

## شكل الرد
- سطر الموضوع أولًا.
</prompt>
<questions>
<q>مين هيستلم الإيميل؟<o>فريق التسويات</o><o>مدير الحساب</o></q>
<q>المبلغ كام؟<o>اكتبه</o></q>
</questions>
<next><title>جهّز المتابعة</title><desc>رسالة لو مردوش.</desc><request>اكتبلي متابعة لو البنك مردش خلال يومين.</request></next>
<wild><title>اعمل قالب</title><desc>تستخدمه كل شهر.</desc><request>اعملي قالب للإيميل ده.</request></wild>`;

test('a full reply is read into its parts', () => {
  const r = parseGenerated(REPLY);
  assert.equal(r.title, 'إيميل فرق التسوية');
  assert.equal(r.type, 'writing');
  assert.match(r.prompt, /^## الهدف\nاكتب إيميلًا إلى \[اسم البنك\]\./);
  assert.ok(r.prompt.endsWith('- سطر الموضوع أولًا.'));
  assert.deepEqual(r.questions, [{ q: 'مين هيستلم الإيميل؟', options: ['فريق التسويات', 'مدير الحساب'] }, { q: 'المبلغ كام؟', options: ['اكتبه'] }]);
  assert.deepEqual(r.next.map((n) => n.kind), ['next', 'wild']);
  assert.equal(r.next[0].request, 'اكتبلي متابعة لو البنك مردش خلال يومين.');
});

test('replies in code fences, cut short, or without tags still give a prompt', () => {
  assert.equal(parseGenerated('```xml\n<prompt>\nhello\n</prompt>\n```').prompt, 'hello');
  const cut = parseGenerated('<title>x</title><type>code</type><prompt>\n## Goal\nBuild it\n## Steps\n1. one');
  assert.equal(cut.prompt, '## Goal\nBuild it\n## Steps\n1. one');
  assert.deepEqual(cut.questions, []);
  assert.equal(parseGenerated('## Goal\nJust the prompt').prompt, '## Goal\nJust the prompt');
  assert.equal(parseGenerated('<title>x</title>').prompt, '');
  assert.equal(parseGenerated('<type>poetry</type><prompt>x</prompt>').type, null);
});

test('questions are read from their block only', () => {
  assert.deepEqual(parseQuestions('<questions></questions>'), []);
  assert.deepEqual(parseQuestions('<q>outside</q>'), []);
  assert.equal(parseQuestions(`<questions>${'<q>a<o>1</o><o>2</o><o>3</o><o>4</o><o>5</o></q>'.repeat(7)}</questions>`).length, 5);
  assert.equal(parseQuestions('<questions><q>a<o>1</o><o>2</o><o>3</o><o>4</o><o>5</o></q></questions>')[0].options.length, 4);
  assert.equal(tag('<a> x </a>', 'a'), 'x');
  assert.equal(tag('none', 'a'), null);
});

test('other instructions mention their formats', () => {
  assert.match(refineUser({ text: 'p', change: 'c' }), /<prompt>\np\n<\/prompt>\n<change>\nc\n<\/change>/);
  assert.match(questionsSystem('en'), /in English\./);
  assert.match(questionsSystem('ar'), /simple Egyptian Arabic/);
  assert.match(followUpSystem({ promptLang: 'en', userLang: 'ar' }), /<title>3 to 6 words, in Arabic<\/title>/);
});
