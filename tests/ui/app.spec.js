// End-to-end checks of the built app in a phone-sized Chromium window.
// The Anthropic API and the speech recognizer are replaced with fakes,
// so these tests never touch the network or a microphone.
import fs from 'node:fs';
import { test, expect } from '@playwright/test';

const { version } = JSON.parse(fs.readFileSync('version.json', 'utf8'));

const API = 'https://api.anthropic.com/v1/messages';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS' };

const json = (status, data) => ({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(data) });
const message = (text) => json(200, { type: 'message', role: 'assistant', content: [{ type: 'text', text }], stop_reason: 'end_turn' });

const CLAUDE_PROMPT = `<title>إيميل فرق التسوية</title>
<type>writing</type>
<prompt>
## الهدف
اكتب إيميلًا رسميًا إلى [اسم البنك] بخصوص فرق في التسوية.

## شكل الرد
- سطر الموضوع أولًا.
</prompt>
<questions>
<q>مين هيستلم الإيميل؟<o>فريق التسويات</o><o>مدير الحساب</o></q>
</questions>
<next><title>جهّز المتابعة</title><desc>رسالة لو مردوش.</desc><request>اكتبلي متابعة لو البنك مردش خلال يومين.</request></next>
<wild><title>اعمل قالب</title><desc>تستخدمه كل شهر.</desc><request>اعملي قالب للإيميل ده.</request></wild>`;

async function start(page) {
  await page.goto('/');
  await page.locator('[data-act="skip"]').click();
  await expect(page.locator('[data-testid="home"]')).toBeVisible();
}

async function makePrompt(page, text) {
  await page.locator('#lazy').fill(text);
  await page.locator('[data-testid="send"]').click();
  await expect(page.locator('[data-testid="prompt-text"]')).toBeVisible();
}

const clipboard = (page) => page.evaluate(() => navigator.clipboard.readText());

// Answers like the Anthropic API: a one-word reply to the key test, CLAUDE_PROMPT otherwise.
async function mockClaude(page, { reply = CLAUDE_PROMPT, status = 200, delay = 0, seen = [] } = {}) {
  await page.route(API, async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const body = req.postDataJSON();
    seen.push({ headers: req.headers(), body });
    if (delay) await new Promise((r) => setTimeout(r, delay));
    if (body.max_tokens === 5) return route.fulfill(message('OK'));
    if (status !== 200) return route.fulfill(json(status, { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }));
    return route.fulfill(message(typeof reply === 'function' ? reply(body) : reply));
  });
  return seen;
}

async function saveKey(page) {
  await page.locator('[data-testid="tab-settings"]').click();
  await page.locator('#api-key').fill('sk-ant-test-key');
  await page.locator('[data-act="save-key"]').click();
  await expect(page.locator('#toast')).toHaveText('المفتاح شغال');
  await page.locator('[data-testid="tab-home"]').click();
}

test('first run shows the intro, then an Arabic right-to-left home', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.onboard h1')).toHaveText('اكتب طلبك زي ما يجي');
  await page.locator('[data-act="next"]').click();
  await page.locator('[data-act="next"]').click();
  await expect(page.locator('[data-act="key"]')).toBeVisible();
  await page.locator('[data-act="next"]').click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('.home-title')).toHaveText('حوّل طلبك المكلفت لبرومبت محترف');
  await expect(page.locator('[data-testid="engine-btn"]')).toContainText('من غير نت');
  await expect(page.locator('#top-back')).toBeHidden();
  await page.reload();
  await expect(page.locator('[data-testid="home"]')).toBeVisible();
});

test('the web version links a valid manifest and a service worker for this version', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', 'manifest.webmanifest');
  const m = await (await request.get('/manifest.webmanifest')).json();
  expect(m.name).toBe('بالمختصر');
  expect((await request.get(`/${m.icons[0].src}`)).ok()).toBeTruthy();
  expect(await (await request.get('/sw.js')).text()).toContain(JSON.stringify(version));
});

test('offline: a rough request becomes a structured prompt with questions and ideas', async ({ page }) => {
  await start(page);
  await makePrompt(page, 'اكتب إيميل للبنك عن فرق في التسوية بمبلغ 12,450 جنيه');
  const text = page.locator('[data-testid="prompt-text"]');
  await expect(text.locator('h3').first()).toHaveText('الهدف');
  await expect(text).toContainText('12,450 جنيه');
  await expect(text).toContainText('أنت كاتب محترف');
  await expect(page.locator('.pp-meta .badge')).toContainText('كتابة');
  await expect(page.locator('#top-title')).toContainText('اكتب إيميل للبنك');
  await expect(page.locator('.qa')).toHaveCount(3);
  await expect(page.locator('.card-foot')).toContainText('اتعمل من غير نت');
  await expect(page.locator('.next-card')).toHaveCount(2);
});

test('answering questions writes a new version; old versions can be restored', async ({ page }) => {
  await start(page);
  await makePrompt(page, 'اكتب إيميل للبنك عن فرق في التسوية');
  await expect(page.locator('[data-testid="apply"]')).toBeDisabled();
  await page.locator('.qa').first().locator('.chip', { hasText: 'مديري' }).click();
  await page.locator('.qa').nth(1).locator('.qa-input').fill('حازمة جدًا');
  await page.locator('[data-testid="apply"]').click();
  await expect(page.locator('[data-testid="prompt-text"]')).toContainText('القارئ: مديري');
  await expect(page.locator('[data-testid="prompt-text"]')).toContainText('النبرة: حازمة جدًا');
  await expect(page.locator('.ver-chip')).toHaveText('نسخة 2');

  await page.locator('[data-ptab="context"]').click();
  await expect(page.locator('.ctx-list')).toContainText('حازمة جدًا');
  await page.locator('[data-ptab="versions"]').click();
  await expect(page.locator('.ver')).toHaveCount(2);
  await page.locator('[data-ver="0"]').click();
  await expect(page.locator('.ver-chip')).toHaveText('نسخة 1');
  await expect(page.locator('[data-testid="prompt-text"]')).not.toContainText('القارئ: مديري');
});

test('copy, change by sentence, edit by hand, and back closes the editor first', async ({ page }) => {
  await start(page);
  await makePrompt(page, 'اعملي خطة أذاكر بيها SQL في شهر');
  await expect(page.locator('.pp-meta .badge')).toContainText('تخطيط');
  await page.locator('[data-testid="copy"]').click();
  await expect(page.locator('#toast')).toHaveText('اتنسخ');
  expect(await clipboard(page)).toContain('## الهدف\nاعملي خطة أذاكر بيها SQL في شهر');
  await expect(page.locator('.card-foot')).toContainText('اتنسخ 1 مرة');

  await page.locator('#refine-text').fill('خليه أقصر');
  await page.locator('[data-testid="refine-send"]').click();
  await expect(page.locator('[data-testid="prompt-text"]')).toContainText('تعديلات إضافية');
  await expect(page.locator('#refine-text')).toHaveValue('');

  await page.locator('[data-act="edit"]').click();
  await page.locator('#prompt-edit').fill('## الهدف\nنسخة كتبتها بإيدي');
  await page.locator('[data-act="save-edit"]').click();
  await expect(page.locator('[data-testid="prompt-text"]')).toHaveText(/نسخة كتبتها بإيدي/);
  await expect(page.locator('.card-foot')).toContainText('تعديل بإيدك');

  await page.locator('[data-act="edit"]').click();
  await expect(page.locator('#prompt-edit')).toBeVisible();
  await page.locator('#top-back').click();
  await expect(page.locator('#prompt-edit')).toHaveCount(0);
  await expect(page.locator('[data-testid="prompt-page"]')).toBeVisible();
  await page.locator('#top-back').click();
  await expect(page.locator('[data-testid="home"]')).toBeVisible();
});

test('changing the type rewrites the prompt as a new version', async ({ page }) => {
  await start(page);
  await makePrompt(page, 'ازاي اقلل المصاريف');
  await expect(page.locator('.pp-meta .badge')).toContainText('عام');
  await page.locator('[data-ptab="settings"]').click();
  await page.locator('#pp-panel [data-act="pick-type"]').click();
  await page.locator('[data-testid="type-sheet"] [data-value="planning"]').click();
  await expect(page.locator('.pp-meta .badge')).toContainText('تخطيط');
  await expect(page.locator('[data-testid="prompt-text"]')).toContainText('أنت مخطط عملي');
  await page.locator('[data-ptab="versions"]').click();
  await expect(page.locator('.ver').first()).toContainText('نوع جديد');
});

test('template mode gives fields to fill and copies the filled text', async ({ page }) => {
  await start(page);
  await page.locator('[data-mode="template"]').click();
  await expect(page.locator('.home-title')).toHaveText('اعمل قالب تستخدمه كل مرة');
  await makePrompt(page, 'إيميل متابعة لعميل متأخر في الدفع');
  await expect(page.locator('.badge-tpl')).toBeVisible();
  await expect(page.locator('[data-testid="fill"] [data-var]')).toHaveCount(4);
  await page.locator('[data-var="القارئ"]').fill('شركة النور');
  await page.locator('[data-act="copy-filled"]').click();
  const copied = await clipboard(page);
  expect(copied).toContain('القارئ: شركة النور');
  expect(copied).toContain('{{النبرة}}');
});

test('memory: instructions are added, switched off, and land in new prompts', async ({ page }) => {
  await start(page);
  await page.locator('[data-testid="tab-memories"]').click();
  await page.locator('#mem-text').fill('الردود تكون بالعامية');
  await page.locator('.mem-add button[type="submit"]').click();
  await page.locator('[data-preset="خليك مختصر وادخل في الموضوع على طول."]').click();
  await expect(page.locator('[data-testid="memory"]')).toHaveCount(2);
  await page.locator('[data-testid="memory"]').nth(1).locator('[data-toggle]').uncheck();

  await page.locator('[data-testid="tab-home"]').click();
  await expect(page.locator('[data-testid="memory-btn"]')).toHaveAttribute('aria-pressed', 'true');
  await makePrompt(page, 'اكتب رسالة للفريق');
  await expect(page.locator('[data-testid="prompt-text"]')).toContainText('الردود تكون بالعامية');
  await expect(page.locator('[data-testid="prompt-text"]')).not.toContainText('خليك مختصر');

  await page.locator('#top-back').click();
  await page.locator('[data-testid="memory-btn"]').click();
  await expect(page.locator('[data-testid="memory-btn"]')).toHaveAttribute('aria-pressed', 'false');
  await makePrompt(page, 'اكتب رسالة تانية');
  await expect(page.locator('[data-testid="prompt-text"]')).not.toContainText('الردود تكون بالعامية');
});

test('ready-made prompts fill the box and select the first blank', async ({ page }) => {
  await start(page);
  await page.locator('[data-cat="finance"]').click();
  await page.locator('[data-disc="recon-gap"]').click();
  await expect(page.locator('#lazy')).toHaveValue(/فرق في التسوية بتاريخ \[التاريخ\]/);
  await expect(page.locator('[data-testid="type-btn"]')).toContainText('كتابة');
  const selected = await page.locator('#lazy').evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd));
  expect(selected).toBe('[التاريخ]');
});

test('library: search, filter, most copied, ideas saved for later, delete', async ({ page }) => {
  await start(page);
  await makePrompt(page, 'اكتب إيميل للبنك');
  await page.locator('[data-save="0"]').click();
  await expect(page.locator('#toast')).toHaveText('اتحفظت في المكتبة');
  await page.locator('#top-back').click();
  await makePrompt(page, 'اكتب كود بايثون يقرأ ملف');
  await page.locator('[data-testid="copy"]').click();

  await page.locator('#top-back').click();
  await page.locator('[data-testid="tab-library"]').click();
  await expect(page.locator('[data-testid="lib-card"]')).toHaveCount(2);
  await expect(page.locator('[data-testid="lib-card"]').first()).toContainText('اكتب كود بايثون');
  await page.locator('#lib-q').fill('ايميل');
  await expect(page.locator('[data-testid="lib-card"]')).toHaveCount(1);
  await page.locator('#lib-q').fill('');
  await page.locator('[data-ftype="code"]').click();
  await expect(page.locator('[data-testid="lib-card"]')).toHaveCount(1);
  await page.locator('[data-ftype="all"]').click();
  await page.locator('[data-sort="copied"]').click();
  await expect(page.locator('[data-testid="lib-card"]').first()).toContainText('اكتب كود بايثون');
  await expect(page.locator('[data-testid="idea"]')).toHaveCount(1);

  await page.locator('[data-testid="lib-card"]').last().click();
  await page.locator('[data-testid="menu"]').click();
  await page.locator('[data-testid="menu-sheet"] [data-value="delete"]').click();
  await page.locator('.dialog [data-act="ok"]').click();
  await expect(page.locator('#toast')).toHaveText('اتمسح');
  await page.locator('[data-testid="tab-library"]').click();
  await expect(page.locator('[data-testid="lib-card"]')).toHaveCount(1);

  await page.locator('[data-idea]').click();
  await expect(page.locator('[data-testid="prompt-text"]')).toBeVisible();
  await page.locator('#top-back').click();
  await expect(page.locator('[data-testid="idea"]')).toHaveCount(0);
});

test('a follow-up prompt opens as a prompt of its own', async ({ page }) => {
  await start(page);
  await makePrompt(page, 'اكتب كود يحسب الضريبة');
  await page.locator('[data-testid="follow-up"]').click();
  await expect(page.locator('#top-title')).toHaveText('راجع الرد وحسّنه');
  await expect(page.locator('[data-testid="prompt-text"]')).toContainText('راجع إجابتك السابقة');
  await expect(page.locator('.lazy-text')).toContainText('برومبت متابعة:');
});

test('with a key Claude writes the prompt, with the right request', async ({ page }) => {
  const seen = await mockClaude(page);
  await start(page);
  await saveKey(page);
  await expect(page.locator('[data-testid="engine-btn"]')).toContainText('Claude Haiku 5.5');
  await makePrompt(page, 'عايز ايميل للبنك عن الفرق');
  await expect(page.locator('[data-testid="prompt-text"]')).toContainText('اكتب إيميلًا رسميًا');
  await expect(page.locator('[data-testid="prompt-text"] .ph')).toHaveText('[اسم البنك]');
  await expect(page.locator('.hint')).toBeVisible();
  await expect(page.locator('#top-title')).toHaveText('إيميل فرق التسوية');
  await expect(page.locator('.card-foot')).toContainText('كتبه Claude Haiku 5.5');
  await expect(page.locator('.qa')).toHaveCount(1);
  await expect(page.locator('.next-card').first()).toContainText('جهّز المتابعة');

  const gen = seen.find((s) => s.body.max_tokens === 4000);
  expect(gen.headers['x-api-key']).toBe('sk-ant-test-key');
  expect(gen.headers['anthropic-version']).toBe('2026-10-21');
  expect(gen.headers['anthropic-dangerous-direct-browser-access']).toBe('true');
  expect(gen.body.model).toBe('claude-haiku-5-5');
  expect(gen.body).not.toHaveProperty('temperature');
  expect(gen.body.messages[0].content).toContain('<request>\nعايز ايميل للبنك عن الفرق\n</request>');
});

test('a Claude error offers a retry and an offline fallback', async ({ page }) => {
  await mockClaude(page, { status: 529 });
  await start(page);
  await saveKey(page);
  await page.locator('#lazy').fill('اكتب خطة شهرية');
  await page.locator('[data-testid="send"]').click();
  await expect(page.locator('[data-testid="error"]')).toContainText('Claude عليه ضغط دلوقتي');
  await page.locator('[data-act="offline"]').click();
  await expect(page.locator('[data-testid="prompt-text"]')).toContainText('أنت مخطط عملي');
  await expect(page.locator('[data-testid="error"]')).toHaveCount(0);
});

test('a prompt being written survives leaving the screen', async ({ page }) => {
  await mockClaude(page, { delay: 1200 });
  await start(page);
  await saveKey(page);
  await page.locator('#lazy').fill('عايز ايميل للبنك');
  await page.locator('[data-testid="send"]').click();
  await expect(page.locator('[data-testid="loader"]')).toBeVisible();
  await page.locator('#top-back').click();
  await page.locator('[data-testid="tab-library"]').click();
  await expect(page.locator('[data-testid="lib-card"]')).toHaveCount(1);
  await expect(page.locator('[data-testid="lib-card"]')).toContainText('إيميل فرق التسوية', { timeout: 5000 });
  await page.locator('[data-testid="lib-card"]').click();
  await expect(page.locator('[data-testid="prompt-text"]')).toContainText('اكتب إيميلًا رسميًا');
});

test('the microphone adds speech to the request', async ({ page }) => {
  await page.addInitScript(() => {
    class FakeRecognition {
      start() {
        setTimeout(() => {
          const r = [{ transcript: 'عايز إيميل للبنك عن تسوية متأخرة' }];
          r.isFinal = true;
          if (this.onresult) this.onresult({ resultIndex: 0, results: [r] });
        }, 100);
      }
      stop() {
        setTimeout(() => this.onend && this.onend(), 10);
      }
    }
    window.SpeechRecognition = FakeRecognition;
    window.webkitSpeechRecognition = FakeRecognition;
  });
  await start(page);
  await page.locator('#lazy').fill('لو سمحت');
  await page.locator('[data-testid="mic"]').click();
  await expect(page.locator('#lazy')).toHaveValue('لو سمحت عايز إيميل للبنك عن تسوية متأخرة');
  await page.locator('[data-testid="mic"]').click();
  await expect(page.locator('[data-testid="mic"]')).toHaveAttribute('aria-pressed', 'false');
});

test('English interface switches direction and words', async ({ page }) => {
  await start(page);
  await page.locator('[data-testid="tab-settings"]').click();
  await page.locator('[data-set="lang"][data-value="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('[data-testid="tab-library"]')).toHaveText('Library');
  await page.locator('[data-testid="tab-home"]').click();
  await expect(page.locator('.home-title')).toHaveText('Turn a rough request into a great prompt');
  await makePrompt(page, 'write an email to my manager asking for a day off');
  await expect(page.locator('[data-testid="prompt-text"] h3').first()).toHaveText('Goal');
  await expect(page.locator('.pp-meta .badge')).toContainText('Writing');
});

test('nothing is wider than a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await start(page);
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await wide(), 'home').toBeLessThanOrEqual(0);
  await makePrompt(page, 'اكتب إيميل طويل جدًا للبنك عن فرق في التسوية على MID-3189244781 بتاريخ 25/11/2026 ومحتاجين رد سريع');
  expect(await wide(), 'prompt').toBeLessThanOrEqual(0);
  await page.locator('[data-ptab="settings"]').click();
  expect(await wide(), 'prompt settings').toBeLessThanOrEqual(0);
  await page.locator('#top-back').click();
  for (const tab of ['library', 'memories', 'settings', 'home']) {
    await page.locator(`[data-testid="tab-${tab}"]`).click();
    expect(await wide(), tab).toBeLessThanOrEqual(0);
  }
});

test('wide screens get a side rail and a two-column prompt page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await start(page);
  const rail = await page.locator('#tabbar').boundingBox();
  expect(rail.width).toBeLessThan(120);
  expect(rail.height).toBeGreaterThan(600);
  await makePrompt(page, 'اكتب إيميل للبنك');
  const panel = await page.locator('#pp-panel').boundingBox();
  const main = await page.locator('#pp-main').boundingBox();
  expect(panel.x).toBeGreaterThan(main.x);
  expect(Math.abs(panel.y - main.y)).toBeLessThan(10);
  await expect(page.locator('#tabbar')).toBeVisible();
});
