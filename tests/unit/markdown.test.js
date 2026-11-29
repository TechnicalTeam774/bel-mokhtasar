import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown, inline, plainPreview } from '../../src/js/markdown.js';

test('markup in the text is escaped, never run', () => {
  const html = renderMarkdown('<script>alert(1)</script>\n<img src=x onerror=alert(1)>');
  assert.doesNotMatch(html, /<script|<img/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(renderMarkdown('```\n<b>x</b>\n```'), /<b>x<\/b>/);
});

test('headings, lists, numbered steps and paragraphs', () => {
  const html = renderMarkdown('## الهدف\nسطر أول\nسطر تاني\n\n- نقطة\n  - فرعية\n1. خطوة\n2. خطوة **مهمة**');
  assert.match(html, /<h3 dir="auto">الهدف<\/h3>/);
  assert.match(html, /<p dir="auto">سطر أول<br>سطر تاني<\/p>/);
  assert.match(html, /<ul dir="auto"><li>نقطة<\/li><li class="sub">فرعية<\/li><\/ul>/);
  assert.match(html, /<ol dir="auto"><li>خطوة<\/li><li>خطوة <strong>مهمة<\/strong><\/li><\/ol>/);
  assert.match(renderMarkdown('# Title'), /<h3/);
  assert.match(renderMarkdown('### Sub'), /<h4/);
});

test('code, quotes, rules and tables', () => {
  assert.match(renderMarkdown('```js\nconst a = 1;\n```'), /<pre dir="ltr"><code>const a = 1;<\/code><\/pre>/);
  assert.match(inline('run `npm test` now'), /<code dir="ltr">npm test<\/code>/);
  assert.match(renderMarkdown('> one\n> two'), /<blockquote dir="auto">one<br>two<\/blockquote>/);
  assert.match(renderMarkdown('a\n\n---\n\nb'), /<hr>/);
  const table = renderMarkdown('| A | B |\n|---|---|\n| 1 | 2 |\n| 3 |');
  assert.match(table, /<th>A<\/th><th>B<\/th>/);
  assert.match(table, /<td>3<\/td><td><\/td>/);
});

test('placeholders and variables stand out; links are left as text', () => {
  assert.match(inline('اكتب لـ [اسم البنك]'), /<span class="ph">\[اسم البنك\]<\/span>/);
  assert.match(inline('Hi {{name}}'), /<span class="var">\{\{name\}\}<\/span>/);
  assert.doesNotMatch(inline('[docs](https://x.y)'), /class="ph"/);
  assert.match(inline('`[not a placeholder]`'), /<code dir="ltr">\[not a placeholder\]<\/code>/);
});

test('plain previews drop the markdown and cut long text', () => {
  assert.equal(plainPreview('## Goal\n- **one**\n1. two\n```\ncode\n```\n`x`'), 'Goal one two x');
  const p = plainPreview('word '.repeat(80), 20);
  assert.ok(p.endsWith('…'));
  assert.ok(p.length <= 21);
});
