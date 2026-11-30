// The app opens «بالمختصر» (a page inside Claude) in a browser tab that runs inside
// the app: it stays the same app on the recents screen, and closing the tab comes
// back to this screen. The tab is the phone's default browser engine (usually
// Chrome) with that browser's Claude sign-in, so Google sign-in works there.
//
// 3.1.0 tried an embedded WebView instead: Claude's artifact page stayed blank in
// it after signing in, so the page needs a real browser tab.
//
// The web version simply goes to the page.

import { Capacitor } from '@capacitor/core';
import {
  InAppBrowser,
  DefaultSystemBrowserOptions,
  AndroidViewStyle,
  AndroidAnimation,
} from '@capacitor/inappbrowser';
import { TOOL_URL } from './config.js';

/* global __APP_VERSION__ */
const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
const native = Capacitor.isNativePlatform();
const $ = (s) => document.querySelector(s);

// Full screen (the plugin's default is a half-height sheet), the page title in
// the bar instead of the address, the bar hiding while scrolling, and a slide
// like moving to another screen of the app.
const TAB_OPTIONS = {
  ...DefaultSystemBrowserOptions,
  android: {
    ...DefaultSystemBrowserOptions.android,
    viewStyle: AndroidViewStyle.FULL_SCREEN,
    showTitle: true,
    hideToolbarOnScroll: true,
    startAnimation: AndroidAnimation.SLIDE_IN_LEFT,
    exitAnimation: AndroidAnimation.SLIDE_OUT_RIGHT,
  },
};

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
    await InAppBrowser.openInSystemBrowser({ url: TOOL_URL, options: TAB_OPTIONS });
  } catch {
    say('مقدرتش أفتحه. اتأكد إن Chrome متحدّث، أو انسخ اللينك وافتحه بنفسك.', 'error');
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
$('#open').addEventListener('click', openTool);
$('#copy').addEventListener('click', copyLink);
$('#link').href = TOOL_URL;
$('#link').textContent = TOOL_URL.replace('https://', '');
$('#version').textContent = `v${VERSION}`;

// On the phone the tool opens by itself on launch; closing it shows this screen.
if (native) setTimeout(openTool, 400);

// Web version only: opens offline and can be added to the home screen.
if (!native && 'serviceWorker' in navigator && window.location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
