import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, tokenize, detectType, detectLang, cleanRequest, makeTitle, buildOffline, offlineQuestions, offlineNext, offlineRefine, offlineFollowUp, templateVars, fillTemplate, mergeAnswers } from '../../src/js/engine/offline.js';
import { TYPES, OFFLINE, KEYWORDS, PRIORITY } from '../../src/js/engine/types.js';

test('normalize unifies Arabic spellings, digits and punctuation', () => {
  assert.equal(normalize('إيميلٌ  للبنكِ، رسالة!'), 'ايميل للبنك رساله');
  assert.equal(normalize('مستوى ٣'), 'مستوي 3');
  assert.equal(normalize('Make.com WORKFLOW'), 'make.com workflow');
  assert.deepEqual(tokenize('app. «كود»'), ['app', 'كود']);
});

test('the type is guessed from the words that name the task', () => {
  const cases = [
    ['عايز منك تعملو ابليكشين علي الموبيل و اعمله علي جيت هب', 'code'],
    ['اكتب إيميل للبنك عن فرق في التسوية', 'writing'],
    ['اعملي خطة أذاكر بيها SQL في شهر', 'planning'],
    ['صورة لبوست LinkedIn عن إنجاز في الشغل', 'image'],
    ['لخصلي التقرير ده', 'research'],
    ['قارنلي بين أداتين', 'research'],
    ['Write a cover letter for a data analyst role', 'writing'],
    ['make a zapier workflow that posts new rows to slack', 'automation'],
    ['عايز بوت يرد على العملاء', 'agent'],
    ['فيديو ريلز 15 ثانية عن المنتج', 'video'],
    ['ظبطلي الـCV على الوظيفة دي', 'writing'],
    ['ازاي اقلل المصاريف', 'standard'],
    ['', 'standard'],
  ];
  for (const [text, type] of cases) assert.equal(detectType(text), type, text);
});

test('keyword data is consistent', () => {
  assert.deepEqual([...PRIORITY].sort(), [...TYPES].sort());
  for (const t of TYPES) assert.ok(Array.isArray(KEYWORDS[t]), t);
});

test('language is guessed from the script, with a fallback', () => {
  assert.equal(detectLang('عايز ايميل للبنك about the gap'), 'ar');
  assert.equal(detectLang('write an email to the bank'), 'en');
  assert.equal(detectLang('12345', 'en'), 'en');
});

test('cleanRequest trims politeness and spaces but keeps lines', () => {
  assert.equal(cleanRequest('  لو سمحت،   اكتب   ايميل\n\n\n\nللبنك  '), 'اكتب ايميل\n\nللبنك');
  assert.equal(cleanRequest('Please, write it'), 'write it');
});

test('makeTitle keeps short requests and cuts long ones', () => {
  assert.equal(makeTitle('اكتب ايميل للبنك'), 'اكتب ايميل للبنك');
  const long = makeTitle('كلمة '.repeat(30));
  assert.ok(long.endsWith('…'));
  assert.ok(long.length <= 49);
});

test('every type has three questions with options, and two ideas, in both languages', () => {
  for (const type of TYPES) {
    for (const lang of ['ar', 'en']) {
      const x = OFFLINE[type][lang];
      assert.equal(x.questions.length, 3, `${type}/${lang}`);
      for (const q of x.questions) {
        assert.ok(q.id && q.q && q.label, `${type}/${lang}`);
        assert.ok(q.options.length >= 2 && q.options.length <= 4, `${type}/${lang}/${q.id}`);
      }
      for (const k of ['next', 'wild']) assert.ok(x[k].title && x[k].desc && x[k].request, `${type}/${lang}/${k}`);
      assert.ok(x.steps.length && x.limits.length && x.format.length, `${type}/${lang}`);
    }
    assert.deepEqual(OFFLINE[type].ar.questions.map((q) => q.id), OFFLINE[type].en.questions.map((q) => q.id), type);
  }
});

test('the offline prompt keeps the request word for word and adds structure', () => {
  const lazy = 'عايز إيميل للبنك عن فرق 12,450 جنيه على MID-31892';
  const o = buildOffline({ lazy, memories: ['رد بالعامية المصرية.'], answers: [{ id: 'tone', q: 'النبرة تكون إزاي؟', a: 'رسمية' }] });
  assert.equal(o.type, 'writing');
  assert.ok(o.text.startsWith(`## الهدف\n${lazy}`));
  assert.match(o.text, /## السياق\n- النبرة: رسمية/);
  assert.match(o.text, /## دورك\nأنت كاتب محترف/);
  assert.match(o.text, /## المطلوب\n1\. /);
  assert.match(o.text, /## تفضيلاتي\n- رد بالعامية المصرية\./);
  assert.deepEqual(o.questions.map((q) => q.id), ['reader', 'length']);
});

test('the offline prompt follows the chosen language and type', () => {
  const o = buildOffline({ lazy: 'write me a plan', type: 'planning' });
  assert.equal(o.type, 'planning');
  assert.match(o.text, /^## Goal\nwrite me a plan/);
  assert.match(o.text, /## Output format/);
  const ar = buildOffline({ lazy: 'write me a plan', type: 'planning', promptLang: 'ar' });
  assert.match(ar.text, /^## الهدف/);
});

test('image prompts use media headings and no role', () => {
  const o = buildOffline({ lazy: 'صورة لوجو بسيط', type: 'image' });
  assert.match(o.text, /^## الموضوع/);
  assert.doesNotMatch(o.text, /## دورك/);
  assert.match(o.text, /## تجنّب/);
});

test('template mode turns the open details into {{variables}}', () => {
  const o = buildOffline({ lazy: 'إيميل متابعة لعميل متأخر في الدفع', mode: 'template', answers: [{ id: 'tone', q: 'x', a: 'حازمة' }] });
  assert.deepEqual(templateVars(o.text), ['القارئ', 'الطول', 'التفاصيل']);
  assert.match(o.text, /- النبرة: حازمة/);
});

test('questions already answered are not asked again; extras come after', () => {
  assert.equal(offlineQuestions('code', 'ar').length, 3);
  const left = offlineQuestions('code', 'ar', [{ id: 'stack', q: '', a: 'JS' }, { q: 'مستوى الاكتمال؟', a: 'إنتاجي' }]);
  assert.deepEqual(left.map((q) => q.id), ['delivery']);
  const all = OFFLINE.code.ar.questions.map((q) => ({ id: q.id, q: q.q, a: 'x' }));
  assert.equal(offlineQuestions('code', 'ar', all).length, 0);
  assert.equal(offlineQuestions('code', 'ar', all, { extra: true }).length, 3);
  assert.equal(offlineQuestions('code', 'en')[0].q, 'Which language or framework?');
});

test('offline answers are merged into an edited prompt without losing the edit', () => {
  const edited = '## الهدف\nطلب\n\n## ملاحظتي\nسطر كتبته بإيدي';
  const merged = mergeAnswers(edited, [{ id: 'stack', q: 'x', a: 'Python' }], { type: 'code', lang: 'ar' });
  assert.match(merged, /## السياق\n- التقنية: Python/);
  assert.match(merged, /سطر كتبته بإيدي/);
  assert.ok(merged.indexOf('## السياق') < merged.indexOf('## ملاحظتي'));
  const again = mergeAnswers(merged, [{ id: 'stack', q: 'x', a: 'Python' }, { id: 'level', q: 'x', a: 'إنتاجي' }], { type: 'code', lang: 'ar' });
  assert.equal(again.match(/- التقنية: Python/g).length, 1);
  assert.match(again, /- التقنية: Python\n- مستوى الاكتمال: إنتاجي/);
});

test('offline changes are added under one heading', () => {
  const once = offlineRefine('## Goal\nx', 'make it shorter', 'en');
  assert.equal(once, '## Goal\nx\n\n## Additional changes\n- make it shorter');
  const twice = offlineRefine(once, 'formal tone', 'en');
  assert.equal(twice.match(/## Additional changes/g).length, 1);
  assert.ok(twice.endsWith('- formal tone'));
});

test('ideas and the follow-up exist offline', () => {
  const ideas = offlineNext('code', 'ar');
  assert.deepEqual(ideas.map((i) => i.kind), ['next', 'wild']);
  assert.match(offlineFollowUp('en').text, /^## The task/);
});

test('templates are filled where a value was given', () => {
  const text = 'Hi {{name}}, you owe {{ amount }}. {{name}}!';
  assert.deepEqual(templateVars(text), ['name', 'amount']);
  assert.equal(fillTemplate(text, { name: 'Sara', amount: '  ' }), 'Hi Sara, you owe {{ amount }}. Sara!');
});
