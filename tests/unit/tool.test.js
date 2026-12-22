// The tool page is one HTML file, so its pick code is cut out of the page and run here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync('tool/index.html', 'utf8');
const between = (a, b) => { const i = html.indexOf(a); const j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, `${a} not found`); return html.slice(i, j); };
const { parsePick, FAMILIES, EFFORTS } = new Function(`
  ${between('const FAMILIES', 'const TIERS')}
  ${between('const closed =', 'function tag(')}
  ${between('function parsePick', 'function setMode')}
  return { parsePick, FAMILIES, EFFORTS };`)();
const pick = (model, effort, browser = 'no') => parsePick(`<pick><model>${model}</model><effort>${effort}</effort><browser>${browser}</browser><why>سبب</why></pick>`);

test('every model keeps every effort level', () => {
  for (const m of FAMILIES) for (const e of EFFORTS) {
    const p = pick(m, e);
    assert.equal(p.model, `Claude ${m}`);
    assert.equal(p.effort, e);
    assert.ok(p.others);
  }
});

test('loose wording is still read', () => {
  assert.equal(pick('claude opus 5.6', 'xhigh').effort, 'Extra high');
  assert.equal(pick('Claude Haiku', 'medium').model, 'Claude Haiku');
  assert.equal(pick('Fable', '').effort, 'Medium');
  assert.equal(pick('Sonnet', 'Low', 'yes').model, 'Claude in Chrome بـ Sonnet');
  assert.equal(pick('something else', 'Low'), null);
});

test('the instructions offer every model and effort', () => {
  const rules = between('const PICK_RULES', 'const DEMO');
  assert.ok(rules.includes(FAMILIES.join('|')));
  assert.ok(rules.includes(EFFORTS.join('|')));
});
