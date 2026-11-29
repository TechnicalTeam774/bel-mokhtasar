// Everything that differs between the Android app and a browser: storage,
// HTTP, sharing, clipboard, the hardware back button and app exit.
// On the phone the Capacitor plugins are used; in a browser (tests, preview)
// the web equivalents, so the same views run in both.

import { Capacitor, CapacitorHttp, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Preferences } from '@capacitor/preferences';
import { Share } from '@capacitor/share';

export const isNative = () => Capacitor.isNativePlatform();

const memory = new Map();

export const storageAdapter = {
  async get(key) {
    if (isNative()) return (await Preferences.get({ key })).value ?? null;
    try {
      return localStorage.getItem(key);
    } catch {
      return memory.has(key) ? memory.get(key) : null;
    }
  },
  async set(key, value) {
    if (isNative()) return Preferences.set({ key, value: String(value) });
    try {
      localStorage.setItem(key, String(value));
    } catch {
      memory.set(key, String(value));
    }
    return undefined;
  },
  async remove(key) {
    if (isNative()) return Preferences.remove({ key });
    try {
      localStorage.removeItem(key);
    } catch {
      memory.delete(key);
    }
    return undefined;
  },
};

function timeoutError() {
  const e = new Error('timeout');
  e.name = 'AbortError';
  return e;
}

// Native HTTP on the phone: the request leaves from Android itself, not from
// the WebView, so the API's browser (CORS) restrictions do not apply.
export const httpTransport = {
  async send({ url, headers, body, timeoutMs = 30000 }) {
    if (isNative()) {
      let res;
      try {
        res = await CapacitorHttp.post({ url, headers, data: body, connectTimeout: timeoutMs, readTimeout: timeoutMs, responseType: 'json' });
      } catch (e) {
        if (/time(d)? ?out/i.test(String(e && e.message))) throw timeoutError();
        throw e;
      }
      let data = res.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          data = null;
        }
      }
      return { status: res.status, data };
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { ...headers, 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      return { status: res.status, data };
    } finally {
      clearTimeout(timer);
    }
  },
};

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

// Opens Android's share sheet so the prompt can go straight to the Claude app.
// Returns 'shared', 'copied', 'cancelled' or 'failed'.
export async function shareText(text, title = '') {
  try {
    if (isNative()) {
      await Share.share({ title, text, dialogTitle: title });
      return 'shared';
    }
    if (navigator.share) {
      await navigator.share({ title, text });
      return 'shared';
    }
  } catch (e) {
    if (/cancel|abort/i.test(String((e && (e.message || e.name)) || ''))) return 'cancelled';
  }
  return (await copyText(text)) ? 'copied' : 'failed';
}

// Status and navigation bar icons: light on the dark theme, dark on the light one.
export function setBarsStyle(theme) {
  if (!isNative()) return;
  const style = theme === 'dark' ? SystemBarsStyle.Dark : theme === 'light' ? SystemBarsStyle.Light : SystemBarsStyle.Default;
  SystemBars.setStyle({ style }).catch(() => {});
}

export function onBackButton(handler) {
  if (isNative()) App.addListener('backButton', handler);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') handler();
  });
}

export function exitApp() {
  if (isNative()) App.exitApp();
}
