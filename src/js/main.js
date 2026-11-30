// The app opens «بالمختصر» inside Claude. On the phone it opens in a Chrome
// Custom Tab, which shares Chrome's Claude sign-in (Google sign-in works there,
// unlike in an embedded WebView). On the web the same button goes to the page.

import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { TOOL_URL } from './config.js';

/* global __APP_VERSION__ */
const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
const native = Capacitor.isNativePlatform();
const $ = (s) => document.querySelector(s);

function say(msg, kind = '') {
  const el = $('#status');
  el.textContent = msg;
  el.dataset.kind = kind;
}

async function openTool() {
  say('');
  if (!native) {
    window.location.href = TOOL_URL;
    return;
  }
  try {
    await Browser.open({ url: TOOL_URL, toolbarColor: '#141312' });
  } catch {
    say('مقدرتش أفتحه. دوس الزرار تاني، أو انسخ اللينك وافتحه في Chrome.', 'error');
  }
}

async function copyLink() {
  let ok = false;
  try {
    await navigator.clipboard.writeText(TOOL_URL);
    ok = true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = TOOL_URL;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
  }
  say(ok ? 'اتنسخ اللينك.' : 'النسخ منفعش. علّم اللينك وانسخه بإيدك.', ok ? 'ok' : 'error');
}

$('#open').addEventListener('click', openTool);
$('#copy').addEventListener('click', copyLink);
$('#link').href = TOOL_URL;
$('#link').textContent = TOOL_URL.replace('https://', '');
$('#version').textContent = `v${VERSION}`;

// The app opens the tool by itself once per launch (after the Custom Tabs
// service has had a moment to connect); after that the button is there.
if (native) setTimeout(openTool, 700);

// Web version only: opens offline and can be added to the home screen.
if (!native && 'serviceWorker' in navigator && window.location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
