// App entry: loads saved data, applies language and theme, wires the router,
// the tab bar, the hardware back button and the global error handler.

import { createStore } from './store.js';
import { createClaude } from './claude.js';
import { createRouter, TABS } from './router.js';
import { makeT } from './i18n.js';
import { storageAdapter, httpTransport, shareText, copyText, isNative, onBackButton, exitApp } from './platform.js';
import { esc, icon, toast, isDialogOpen } from './ui.js';
import home from './views/home.js';
import practice from './views/practice.js';
import player from './views/player.js';
import coach from './views/coach.js';
import progress from './views/progress.js';
import settings from './views/settings.js';
import onboarding from './views/onboarding.js';

/* global __APP_VERSION__ */
const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
const views = { home, practice, player, coach, progress, settings, onboarding };
const errors = [];

function logError(where, err) {
  const line = `${new Date().toISOString()} ${where}: ${(err && (err.stack || err.message)) || err}`;
  errors.unshift(line.slice(0, 600));
  errors.length = Math.min(errors.length, 20);
  console.error(line);
}

async function boot() {
  const store = createStore(storageAdapter);
  await store.load();

  const ctx = {
    store,
    errors,
    version: VERSION,
    lang: () => store.settings.lang,
    t: makeT(() => store.settings.lang),
    platform: { shareText, copyText, isNative },
    claude: createClaude({
      transport: httpTransport,
      getKey: () => store.getApiKey(),
      getModel: () => store.settings.model,
      getLang: () => store.settings.lang,
    }),
    applyPrefs,
  };

  function applyPrefs() {
    const { lang, theme } = store.settings;
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.dataset.theme = theme;
    document.title = ctx.t('app_name');
    renderTabbar();
  }

  const topTitle = document.getElementById('top-title');
  const backBtn = document.getElementById('top-back');
  const tabbar = document.getElementById('tabbar');
  const viewEl = document.getElementById('view');

  function renderTabbar() {
    const icons = { home: 'home', practice: 'practice', progress: 'progress', settings: 'settings' };
    tabbar.innerHTML = TABS.map((tab) => `<button type="button" class="tab" data-tab="${tab}" data-testid="tab-${tab}">${icon(icons[tab], 22)}<span>${esc(ctx.t(`tab_${tab}`))}</span></button>`).join('');
    markTab();
  }

  function markTab() {
    if (!ctx.nav) return;
    const name = ctx.nav.current().name;
    for (const b of tabbar.querySelectorAll('.tab')) {
      const on = b.dataset.tab === name;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    }
  }

  ctx.nav = createRouter({
    views,
    el: viewEl,
    ctx,
    onChange: ({ name, params, view, depth }) => {
      topTitle.textContent = view.title(ctx, params);
      backBtn.hidden = Boolean(view.root) || view.bare === true || depth < 1;
      document.body.dataset.view = name;
      document.body.classList.toggle('sub', !view.root);
      document.body.classList.toggle('bare', view.bare === true);
      markTab();
      viewEl.focus({ preventScroll: true });
    },
  });

  applyPrefs();

  tabbar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) ctx.nav.go(b.dataset.tab);
  });
  backBtn.addEventListener('click', () => handleBack());

  let lastBack = 0;
  function handleBack() {
    if (isDialogOpen()) {
      document.dispatchEvent(new CustomEvent('bm:back', { cancelable: true }));
      return;
    }
    if (ctx.nav.back()) return;
    const now = Date.now();
    if (now - lastBack < 2000) exitApp();
    else {
      lastBack = now;
      if (isNative()) toast(ctx.t('press_again'));
    }
  }
  onBackButton(handleBack);

  if (store.settings.onboarded) ctx.nav.go('home');
  else ctx.nav.replace('onboarding');

  registerServiceWorker();
  window.__bm = { ctx };
}

// Web version only: lets the site open offline and be added to the home screen.
// After an update, the page reloads once so it runs the new files.
function registerServiceWorker() {
  if (isNative() || !('serviceWorker' in navigator) || window.location.protocol !== 'https:') return;
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) {
      reloaded = true;
      window.location.reload();
    }
  });
  navigator.serviceWorker.register('sw.js').catch((e) => logError('service worker', e));
}

window.addEventListener('error', (e) => logError('error', e.error || e.message));
window.addEventListener('unhandledrejection', (e) => {
  logError('promise', e.reason);
  toast(document.documentElement.lang === 'en' ? 'Something went wrong. Try again.' : 'حصلت مشكلة، جرّب تاني.', { kind: 'error' });
});

boot().catch((e) => {
  logError('boot', e);
  const v = document.getElementById('view');
  if (v) v.innerHTML = '<div class="panel empty"><p>حصلت مشكلة وإحنا بنفتح التطبيق. اقفله وافتحه تاني.</p><p dir="ltr">Something went wrong while starting. Please reopen the app.</p></div>';
});
