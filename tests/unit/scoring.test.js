import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalize, tokenize, wordCount, analyzeRequest, detectType, findFillers, findVague, findSpecifics,
  scoreChoice, scoreCorrection, scoreShorten, analyzeSpeech, factsKept,
} from '../../src/js/scoring.js';

test('normalize unifies Arabic letter forms, digits and thousand separators', () => {
  assert.equal(normalize('أإآ ى ة'), 'ااا ي ه');
  assert.equal(normalize('١٢٣ ٤'), '123 4');
  assert.equal(normalize('12,450 و 3,200,000'), '12450 و 3200000');
  assert.equal(normalize('  Hello   WORLD '), 'hello world');
  assert.equal(normalize('مُحَمَّد'), 'محمد');
  assert.equal(normalize(null), '');
});

test('tokenize keeps IDs together and drops punctuation', () => {
  assert.deepEqual(tokenize('MID-31892، فرق 12,450!'), ['mid-31892', 'فرق', '12450']);
  assert.equal(wordCount(''), 0);
  assert.equal(wordCount('عايز إيميل قصير'), 3);
});

test('a complete Arabic request scores high and finds every element', () => {
  const a = analyzeRequest('عايز إيميل رسمي في 4 سطور لفريق التسويات في البنك عن فرق 12,450 جنيه يوم 24 أغسطس من الملف المرفق، ومتذكرش أسماء عملاء');
  assert.deepEqual(a.elements, { goal: true, context: true, source: true, format: true, limits: true });
  assert.ok(a.score >= 85, `score ${a.score}`);
  assert.equal(a.type, 'email');
});

test('a vague request scores low and gets the right tips', () => {
  const a = analyzeRequest('اعمل حاجة كده');
  assert.ok(a.score < 50, `score ${a.score}`);
  const keys = a.tips.map((t) => t.key);
  assert.ok(keys.includes('tip_context'));
  assert.ok(keys.includes('tip_format'));
  assert.ok(keys.includes('tip_vague'));
  assert.deepEqual(a.vague, ['حاجه كده']);
});

test('English requests are analysed too', () => {
  const a = analyzeRequest('Please write a short email to the bank about the 3,200 EGP difference on 15 November from the attached statement. Do not mention client names.');
  assert.deepEqual(a.elements, { goal: true, context: true, source: true, format: true, limits: true });
  assert.ok(a.score >= 85);
});

test('a request with no goal is told to state one', () => {
  const a = analyzeRequest('عندي ملف الترانزاكشنز بتاع شهر 10 وملف الستيتمنت من البنك');
  assert.equal(a.elements.goal, false);
  assert.equal(a.tips[0].key, 'tip_goal');
});

test('fillers are counted as whole words only', () => {
  const f = findFillers('يعني عايز اللي هو إيميل يعني للبنك، بصراحة مش بص');
  assert.deepEqual(f.find((x) => x.word === 'يعني'), { word: 'يعني', count: 2 });
  assert.ok(f.find((x) => x.word === 'اللي هو'));
  assert.ok(f.find((x) => x.word === 'بص'));
  assert.equal(f.find((x) => x.word === 'بصراحه'), undefined);
  assert.deepEqual(findFillers('um I need uh a summary'), [{ word: 'um', count: 1 }, { word: 'uh', count: 1 }]);
});

test('vague phrases and specifics are detected', () => {
  assert.deepEqual(findVague('ابعتلهم حاجات وكده'), ['حاجات', 'وكده']);
  const s = findSpecifics('MID-31892 فرق 12,450 يوم 24 أغسطس على PSP');
  for (const x of ['mid-31892', '12450', '24', 'اغسطس', 'psp']) assert.ok(s.includes(x), x);
});

test('detectType recognises the five templates', () => {
  assert.equal(detectType('اكتبلي إيميل للبنك'), 'email');
  assert.equal(detectType('الفرق في الستيتمنت 500 جنيه'), 'diff');
  assert.equal(detectType('عايز أعدّل الشيت بتاع الإيفنت'), 'tool');
  assert.equal(detectType('اشرحلي يعني إيه value date'), 'explain');
  assert.equal(detectType('أشتري لابتوب كاش ولا قسط؟'), 'request');
  assert.equal(detectType('the middle of the month'), 'request');
});

test('scoreChoice is all or nothing', () => {
  assert.deepEqual(scoreChoice({ answer: 'goal' }, 'goal'), { score: 100, correct: true });
  assert.deepEqual(scoreChoice({ answer: 'goal' }, 'format'), { score: 0, correct: false });
});

test('scoreCorrection rewards pinpointed fixes and punishes "that is wrong"', () => {
  const item = { must: [['42,500'], ['اجمالي', '45,200', 'total']] };
  const good = scoreCorrection(item, 'الإجمالي غلط: الصح 42,500 مش 45,200.');
  assert.ok(good.score >= 90, `good ${good.score}`);
  const vague = scoreCorrection(item, 'مش ده خالص');
  assert.ok(vague.score <= 25, `vague ${vague.score}`);
  assert.ok(vague.tips.some((t) => t.key === 'tip_vague_correction'));
  assert.equal(scoreCorrection(item, '').score, 0);
});

test('scoreShorten checks length and kept facts', () => {
  const item = { maxWords: 10, keyFacts: ['51070', '288'] };
  const ok = scoreShorten(item, 'رسالة قصيرة لميرشنت 51070 عن تسوية 288 ألف', 'ar');
  assert.ok(ok.score >= 90, `ok ${ok.score}`);
  const long = scoreShorten(item, 'رسالة قصيرة ومحترمة جدًا جدًا للميرشنت بتاعنا العزيز عن التسوية بتاعة الشهر اللي فات وخلاص', 'ar');
  assert.ok(long.score < ok.score);
  assert.ok(long.tips.some((t) => t.key === 'tip_cut'));
  assert.ok(long.tips.some((t) => t.key === 'tip_missing_facts'));
});

test('factsKept compares numbers without separators', () => {
  assert.deepEqual(factsKept('فرق 12450 جنيه', ['12,450', '24']), { kept: 1, total: 2, ratio: 0.5, missing: ['24'] });
});

test('analyzeSpeech rates pace and fillers', () => {
  const text = 'عايز إيميل قصير للبنك عن تسوية متأخرة بمبلغ 45 ألف من يوم 11 نوفمبر';
  const normal = analyzeSpeech(text, 8);
  assert.ok(normal.wpm >= 80 && normal.wpm <= 160, `wpm ${normal.wpm}`);
  assert.ok(normal.parts.find((p) => p.key === 'part_pace').ok);
  const slow = analyzeSpeech(text, 40);
  assert.ok(slow.score < normal.score);
  assert.ok(slow.tips.some((t) => t.key === 'tip_speed_up'));
  const filler = analyzeSpeech('يعني عايز يعني إيميل يعني للبنك يعني اللي هو بص', 5);
  assert.equal(filler.parts.find((p) => p.key === 'part_fillers').ok, false);
  assert.equal(analyzeSpeech('', 10).score, 0);
});
