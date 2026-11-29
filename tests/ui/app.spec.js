// End-to-end checks of the built app in a phone-sized Chromium window.
// The Anthropic API and the speech recognizer are replaced with fakes,
// so these tests never touch the network or a microphone.
import fs from 'node:fs';
import { test, expect } from '@playwright/test';

const { version } = JSON.parse(fs.readFileSync('version.json', 'utf8'));

const API = 'https://api.anthropic.com/v1/messages';

async function skipOnboarding(page) {
  await page.goto('/');
  await page.locator('[data-act="skip"]').click();
  await expect(page.locator('.hero')).toBeVisible();
}

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS' };

function json(status, data) {
  return { status, headers: CORS, contentType: 'application/json', body: JSON.stringify(data) };
}

function claudeReply(body) {
  return json(200, { type: 'message', role: 'assistant', content: [{ type: 'text', text: JSON.stringify(body) }], stop_reason: 'end_turn' });
}

test('first run shows onboarding, then an Arabic right-to-left home', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.onboard h1')).toHaveText('اطلب أقل، توصل أسرع');
  await page.locator('[data-act="next"]').click();
  await page.locator('[data-act="next"]').click();
  await page.locator('[data-act="next"]').click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('.hero-title')).toBeVisible();
  await expect(page.locator('#top-back')).toBeHidden();
  await page.reload();
  await expect(page.locator('.hero')).toBeVisible();
});

test('the web version links a valid manifest', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', 'manifest.webmanifest');
  const res = await request.get('/manifest.webmanifest');
  expect(res.ok()).toBeTruthy();
  const m = await res.json();
  expect(m.name).toBe('بالمختصر');
  const icon = await request.get(`/${m.icons[0].src}`);
  expect(icon.ok()).toBeTruthy();
  const sw = await request.get('/sw.js');
  expect(await sw.text()).toContain(JSON.stringify(version));
});

test('nothing is wider than a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await skipOnboarding(page);
  for (const tab of ['home', 'practice', 'progress', 'settings']) {
    await page.locator(`[data-testid="tab-${tab}"]`).click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, tab).toBeLessThanOrEqual(0);
  }
});

test('a "what is missing" session gives feedback, saves progress and asks before leaving', async ({ page }) => {
  await skipOnboarding(page);
  await page.locator('[data-testid="tab-practice"]').click();
  await page.locator('[data-testid="type-gap"]').click();
  await expect(page.locator('.session-top')).toContainText('سؤال 1 من 5');
  await page.locator('.choice').first().click();
  await expect(page.locator('[data-testid="verdict"]')).toBeVisible();
  await page.locator('[data-act="next"]').click();
  await expect(page.locator('.session-top')).toContainText('سؤال 2 من 5');

  await page.locator('#top-back').click();
  await expect(page.locator('.dialog')).toBeVisible();
  await page.locator('.dialog [data-act="cancel"]').click();
  await expect(page.locator('.dialog')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.locator('.dialog [data-act="ok"]').click();
  await expect(page.locator('[data-testid="type-gap"]')).toBeVisible();

  await page.locator('[data-testid="tab-progress"]').click();
  await expect(page.locator('[data-testid="history"] li')).toHaveCount(1);
  await page.locator('[data-testid="tab-home"]').click();
  await expect(page.locator('[data-testid="streak"]')).toHaveText('1');
});

test('structure drill: "insert template" fills the answer box', async ({ page }) => {
  await skipOnboarding(page);
  await page.evaluate(() => window.__bm.ctx.nav.go('player', { type: 'structure', size: 1 }));
  await expect(page.locator('[data-act="check"]')).toBeDisabled();
  await page.locator('[data-act="template"]').click();
  await expect(page.locator('#answer')).toHaveValue(/؟/);
  await expect(page.locator('[data-act="check"]')).toBeEnabled();
});

test('structure drill: a full answer is scored and shows a model answer', async ({ page }) => {
  await skipOnboarding(page);
  await page.evaluate(() => window.__bm.ctx.nav.go('player', { type: 'structure', size: 6 }));
  await page.locator('#answer').fill('إيميل\nلمين؟ فريق التسويات في البنك\nعايز منه إيه؟ يراجعوا الفرق ويأكدوا التسوية\nالحقايق المؤكدة؟ MID-31892، فرق 12,450 جنيه من 24 أغسطس\nطوله قد إيه؟ قصير ورسمي');
  await page.locator('[data-act="check"]').click();
  await expect(page.locator('.ring-num')).toBeVisible();
  await expect(page.locator('.parts li').first()).toBeVisible();
  await page.locator('details.model summary').click();
  await expect(page.locator('.model-text')).toBeVisible();
});

test('shorten drill counts words live and flags going over', async ({ page }) => {
  await skipOnboarding(page);
  await page.evaluate(() => window.__bm.ctx.nav.go('player', { type: 'shorten', size: 1 }));
  await page.locator('#answer').fill('كلمة '.repeat(60));
  await expect(page.locator('#counter')).toHaveClass(/over/);
  await page.locator('#answer').fill('رسالة قصيرة');
  await expect(page.locator('#counter')).not.toHaveClass(/over/);
});

test('speaking drill records with the microphone and rates the pace', async ({ page }) => {
  await page.addInitScript(() => {
    class FakeRecognition {
      start() {
        setTimeout(() => {
          const r = [{ transcript: 'عايز إيميل قصير للبنك عن تسوية متأخرة بمبلغ 45 ألف من يوم 11 نوفمبر' }];
          r.isFinal = true;
          if (this.onresult) this.onresult({ resultIndex: 0, results: [r] });
        }, 150);
      }
      stop() {
        setTimeout(() => this.onend && this.onend(), 10);
      }
    }
    window.SpeechRecognition = FakeRecognition;
    window.webkitSpeechRecognition = FakeRecognition;
  });
  await skipOnboarding(page);
  await page.evaluate(() => window.__bm.ctx.nav.go('player', { type: 'speak', size: 1 }));
  await page.locator('[data-act="mic"]').click();
  await expect(page.locator('#answer')).toHaveValue(/45 ألف/);
  await page.waitForTimeout(3200);
  await page.locator('[data-act="mic"]').click();
  await page.locator('[data-act="check"]').click();
  await expect(page.locator('.parts')).toContainText('كلمة في الدقيقة');
});

test('free practice finds missing parts, copies, and warns when there is no key', async ({ page }) => {
  await skipOnboarding(page);
  await page.locator('[data-act="coach"]').first().click();
  await page.locator('#req').fill('اعمل حاجة كده');
  await page.locator('#analyze').click();
  await expect(page.locator('.elements li.no')).not.toHaveCount(0);
  await expect(page.locator('.tips')).toContainText('بدّل الكلام العام');
  await page.locator('[data-act="copy"]').click();
  await expect(page.locator('#toast')).toHaveText('اتنسخ');
  await page.locator('[data-act="ask-claude"]').click();
  await expect(page.locator('#key-status')).toContainText('مفتاح API');
});

test('with a key, Claude feedback appears; a bad key shows a clear error', async ({ page }) => {
  let mode = 'ok';
  await page.route(API, async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS });
      return;
    }
    const headers = route.request().headers();
    expect(headers['anthropic-version']).toBe('2026-10-21');
    expect(headers['x-api-key']).toBe('sk-ant-test-key');
    const body = route.request().postDataJSON();
    expect(body.temperature).toBeUndefined();
    if (mode === 'bad') {
      await route.fulfill(json(401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }));
      return;
    }
    if (body.max_tokens === 5) {
      await route.fulfill(json(200, { type: 'message', content: [{ type: 'text', text: 'OK' }], stop_reason: 'end_turn' }));
      return;
    }
    await route.fulfill(claudeReply({ score: 64, strengths: ['الهدف واضح'], missing: ['المبلغ'], improved: 'عايز إيميل قصير للبنك عن فرق [المبلغ].', tip: 'اكتب الرقم دايمًا.' }));
  });

  await skipOnboarding(page);
  await page.locator('[data-testid="tab-settings"]').click();
  await page.locator('#api-key').fill('not-a-key');
  await page.locator('[data-act="save-key"]').click();
  await expect(page.locator('#key-status')).toContainText('sk-ant-');
  await page.locator('#api-key').fill('sk-ant-test-key');
  await page.locator('[data-act="save-key"]').click();
  await expect(page.locator('[data-testid="key-saved"]')).toBeVisible();

  await page.locator('[data-testid="tab-home"]').click();
  await page.locator('[data-act="coach"]').first().click();
  await page.locator('#req').fill('عايز إيميل للبنك عن الفرق');
  await page.locator('#analyze').click();
  await page.locator('[data-act="ask-claude"]').click();
  await expect(page.locator('[data-testid="ai-card"]')).toContainText('المبلغ');
  await expect(page.locator('.ai-improved')).toContainText('[المبلغ]');

  mode = 'bad';
  await page.locator('#req').fill('عايز إيميل للبنك عن الفرق 500 جنيه');
  await page.locator('#analyze').click();
  await page.locator('[data-act="ask-claude"]').click();
  await expect(page.locator('.ai-card.error')).toContainText('المفتاح غلط');
});

test('language, theme and daily goal settings apply and persist', async ({ page }) => {
  await skipOnboarding(page);
  await page.locator('[data-testid="tab-settings"]').click();
  await page.locator('[data-set="lang"][data-value="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('[data-testid="tab-home"]')).toContainText('Home');
  await page.locator('[data-set="theme"][data-value="dark"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('[data-set="dailyGoal"][data-value="5"]').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('[data-testid="today"]')).toHaveText('0/5');
});

test('resetting progress asks first and clears history', async ({ page }) => {
  await skipOnboarding(page);
  await page.evaluate(() => window.__bm.ctx.nav.go('player', { type: 'gap', size: 1 }));
  await page.locator('.choice').first().click();
  await page.evaluate(() => window.__bm.ctx.nav.go('settings'));
  await page.locator('[data-act="reset"]').click();
  await page.locator('.dialog [data-act="ok"]').click();
  await page.locator('[data-testid="tab-progress"]').click();
  await expect(page.locator('[data-testid="history"]')).toHaveCount(0);
  await expect(page.locator('.panel.empty')).toBeVisible();
});
