// The launcher in a phone-sized Chromium window. claude.ai is replaced with a
// stub page, so these tests never leave the machine.
import fs from 'node:fs';
import { test, expect } from '@playwright/test';

const { version } = JSON.parse(fs.readFileSync('version.json', 'utf8'));
const TOOL = 'https://claude.ai/artifact/CqusVeVU3CEVRzSfKLqykj';

test('the launcher explains itself and links the tool', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('h1')).toHaveText('بالمختصر');
  await expect(page.locator('#open')).toHaveText('افتح بالمختصر');
  await expect(page.locator('#link')).toHaveAttribute('href', TOOL);
  await expect(page.locator('#version')).toHaveText(`v${version}`);
});

test('the phone-only parts stay hidden on the web', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/web/);
  await expect(page.locator('#steps')).toBeHidden();
  await expect(page.locator('#chrome')).toBeHidden();
});

test('the button opens the tool inside Claude', async ({ page }) => {
  await page.route('https://claude.ai/**', (r) => r.fulfill({ contentType: 'text/html', body: '<title>Claude</title><p>tool</p>' }));
  await page.goto('/');
  await page.locator('#open').click();
  await expect(page).toHaveURL(TOOL);
});

test('the link can be copied', async ({ page }) => {
  await page.goto('/');
  await page.locator('#copy').click();
  await expect(page.locator('#status')).toHaveText('اتنسخ اللينك.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(TOOL);
});

test('nothing is wider than a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('the web version has a manifest and a service worker for this version', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', 'manifest.webmanifest');
  const m = await (await request.get('/manifest.webmanifest')).json();
  expect(m.name).toBe('بالمختصر');
  expect((await request.get(`/${m.icons[0].src}`)).ok()).toBeTruthy();
  expect(await (await request.get('/sw.js')).text()).toContain(JSON.stringify(version));
});
