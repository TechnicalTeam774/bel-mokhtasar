// The app opens «بالمختصر» (a page inside Claude) inside its own screen, using
// the official in-app browser. Sign-in there must be by email: Google refuses
// sign-in inside apps' embedded browsers. A second button opens the same page
// in Chrome instead, where any sign-in works. The web version just links to it.

import { Capacitor } from '@capacitor/core';
import {
  InAppBrowser,
  DefaultWebViewOptions,
  DefaultSystemBrowserOptions,
  ToolbarPosition,
  AndroidViewStyle,
} from '@capacitor/inappbrowser';
import { TOOL_URL } from './config.js';

/* global __APP_VERSION__ */
const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
const native = Capacitor.isNativePlatform();
const $ = (s) => document.querySelector(s);
const SEEN = 'bm.seen';

// The plugin's defaults wipe cookies on every open, which would mean signing in
// to Claude every time. Both are switched off so the sign-in is kept.
const VIEW_OPTIONS = {
  ...DefaultWebViewOptions,
  clearCache: false,
  clearSessionCache: false,
  showURL: false,
  showToolbar: true,
  closeButtonText: 'رجوع',
  toolbarPosition: ToolbarPosition.TOP,
  showNavigationButtons: false,
  android: { ...DefaultWebViewOptions.android, hardwareBack: true, allowZoom: false },
};

// The plugin's default is a half-height sheet; full screen reads better.
const CHROME_OPTIONS = {
  ...DefaultSystemBrowserOptions,
  android: { ...DefaultSystemBrowserOptions.android, viewStyle: AndroidViewStyle.FULL_SCREEN },
};

function say(msg, kind = '') {
  const el = $('#status');
  el.textContent = msg;
  el.dataset.kind = kind;
}

function remember() {
  try {
    localStorage.setItem(SEEN, '1');
  } catch {
    /* storage may be off; the intro just shows again */
  }
}

function seen() {
  try {
    return localStorage.getItem(SEEN) === '1';
  } catch {
    return false;
  }
}

async function openInApp() {
  say('');
  if (!native) {
    window.location.href = TOOL_URL;
    return;
  }
  remember();
  try {
    await InAppBrowser.openInWebView({ url: TOOL_URL, options: VIEW_OPTIONS });
  } catch {
    say('مقدرتش أفتحه جوه التطبيق. جرّب «افتحه في Chrome».', 'error');
  }
}

async function openInChrome() {
  say('');
  remember();
  try {
    await InAppBrowser.openInSystemBrowser({ url: TOOL_URL, options: CHROME_OPTIONS });
  } catch {
    say('مقدرتش أفتح Chrome. انسخ اللينك وافتحه بنفسك.', 'error');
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

document.body.classList.add(native ? 'native' : 'web');
$('#open').addEventListener('click', openInApp);
$('#chrome').addEventListener('click', openInChrome);
$('#copy').addEventListener('click', copyLink);
$('#link').href = TOOL_URL;
$('#link').textContent = TOOL_URL.replace('https://', '');
$('#version').textContent = `v${VERSION}`;

// After the first time (when the sign-in steps above the button have been read),
// the app opens the tool by itself on every launch.
if (native && seen()) setTimeout(openInApp, 500);

// Web version only: opens offline and can be added to the home screen.
if (!native && 'serviceWorker' in navigator && window.location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
